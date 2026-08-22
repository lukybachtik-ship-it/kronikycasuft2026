import { useCallback, useEffect, useRef, useState } from 'react';
import { BrowserQRCodeReader } from '@zxing/browser';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';

interface QrScanDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Called with the raw decoded text of the QR code. */
  onResult: (text: string) => void;
}

export function QrScanDialog({ open, onOpenChange, onResult }: QrScanDialogProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const doneRef = useRef(false);
  const onResultRef = useRef(onResult);
  onResultRef.current = onResult;

  const [error, setError] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);
  const [attempt, setAttempt] = useState(0);

  const cleanup = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
  }, []);

  useEffect(() => {
    if (!open) {
      cleanup();
      doneRef.current = false;
      setError(null);
      setStarting(false);
      return;
    }

    let cancelled = false;
    doneRef.current = false;
    setError(null);
    setStarting(true);

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d', { willReadFrequently: true } as CanvasRenderingContext2DSettings);
    const zxingReader = new BrowserQRCodeReader();

    // Native detector when available (Chrome on Android) — much faster/robust.
    type Detector = { detect: (src: CanvasImageSource) => Promise<{ rawValue: string }[]> };
    const DetectorCtor = (window as unknown as { BarcodeDetector?: new (o: { formats: string[] }) => Detector })
      .BarcodeDetector;
    let nativeDetector: Detector | null = null;
    if (DetectorCtor) {
      try {
        nativeDetector = new DetectorCtor({ formats: ['qr_code'] });
      } catch {
        nativeDetector = null;
      }
    }

    const succeed = (text: string) => {
      if (doneRef.current || cancelled || !text) return;
      doneRef.current = true;
      cleanup();
      onResultRef.current(text);
    };

    const scanLoop = async () => {
      if (cancelled || doneRef.current) return;
      const video = videoRef.current;
      if (video && ctx && video.videoWidth > 0 && video.videoHeight > 0) {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

        if (nativeDetector) {
          try {
            const codes = await nativeDetector.detect(canvas);
            if (codes?.length) {
              succeed(codes[0].rawValue);
              return;
            }
          } catch {
            nativeDetector = null;
          }
        }

        if (!nativeDetector) {
          try {
            const result = zxingReader.decodeFromCanvas(canvas);
            if (result) {
              succeed(result.getText());
              return;
            }
          } catch {
            /* no QR in this frame */
          }
        }
      }
      if (!cancelled && !doneRef.current) {
        rafRef.current = requestAnimationFrame(() => {
          void scanLoop();
        });
      }
    };

    const start = async () => {
      for (let i = 0; i < 60 && !videoRef.current; i++) {
        await new Promise((r) => requestAnimationFrame(() => r(null)));
      }
      const video = videoRef.current;
      if (!video || cancelled) return;

      if (!navigator.mediaDevices?.getUserMedia) {
        setStarting(false);
        setError('Tento prohlížeč nepodporuje přístup ke kameře. Zkus Chrome nebo Safari přes HTTPS.');
        return;
      }

      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 1280 } },
          audio: false,
        });
      } catch {
        try {
          stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
        } catch {
          if (!cancelled) {
            setStarting(false);
            setError('Nepodařilo se spustit kameru. Povol přístup ke kameře v prohlížeči a zkus to znovu.');
          }
          return;
        }
      }

      if (cancelled) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }

      streamRef.current = stream;
      video.srcObject = stream;
      video.muted = true;
      video.setAttribute('playsinline', 'true');
      try {
        await video.play();
      } catch {
        /* ignore autoplay rejection */
      }

      if (cancelled) return;
      setStarting(false);
      void scanLoop();
    };

    void start();

    return () => {
      cancelled = true;
      cleanup();
    };
  }, [open, attempt, cleanup]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle className="font-heading">Naskenuj QR kód</DialogTitle>
          <DialogDescription className="font-body">
            Zamiř kameru na QR kód soupeře — po načtení se připojíš automaticky.
          </DialogDescription>
        </DialogHeader>

        <div className="relative overflow-hidden rounded-lg border border-border bg-background/50 aspect-square">
          <video ref={videoRef} className="w-full h-full object-cover" muted autoPlay playsInline />
          <div className="pointer-events-none absolute inset-6 border-2 border-primary/70 rounded-md" />
          {(starting || error) && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-background/85 p-4 text-center">
              <p className="text-sm font-body text-foreground">{error ?? 'Spouštím kameru…'}</p>
              {error && (
                <Button variant="secondary" size="sm" onClick={() => setAttempt((a) => a + 1)}>
                  Zkusit znovu
                </Button>
              )}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
