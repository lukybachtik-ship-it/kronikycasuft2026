import { useCallback, useEffect, useRef, useState } from 'react';
import { BrowserQRCodeReader, IScannerControls } from '@zxing/browser';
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
  const controlsRef = useRef<IScannerControls | null>(null);
  const doneRef = useRef(false);
  const [error, setError] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);
  const [attempt, setAttempt] = useState(0);

  const cleanup = useCallback(() => {
    try {
      controlsRef.current?.stop();
    } catch {
      /* ignore */
    }
    controlsRef.current = null;
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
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

    const start = async () => {
      // Wait until the dialog content (and the <video>) is actually in the DOM.
      for (let i = 0; i < 40 && !videoRef.current; i++) {
        await new Promise((r) => requestAnimationFrame(() => r(null)));
      }
      const video = videoRef.current;
      if (!video || cancelled) return;

      if (!navigator.mediaDevices?.getUserMedia) {
        setStarting(false);
        setError('Tento prohlížeč nepodporuje přístup ke kameře. Zkus Chrome nebo Safari a HTTPS.');
        return;
      }

      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' } },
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
      video.setAttribute('playsinline', 'true');
      video.muted = true;
      try {
        await video.play();
      } catch {
        /* autoplay may resolve later, keep going */
      }

      if (cancelled) return;
      setStarting(false);

      try {
        const reader = new BrowserQRCodeReader(undefined, { delayBetweenScanAttempts: 150 });
        const controls = await reader.decodeFromVideoElement(video, (result) => {
          if (!result || doneRef.current || cancelled) return;
          doneRef.current = true;
          onResult(result.getText());
        });
        if (cancelled) {
          controls.stop();
          return;
        }
        controlsRef.current = controls;
      } catch {
        if (!cancelled) setError('Skener se nepodařilo spustit. Zkus to prosím znovu.');
      }
    };

    void start();

    return () => {
      cancelled = true;
      cleanup();
    };
  }, [open, attempt, onResult, cleanup]);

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
          <video
            ref={videoRef}
            className="w-full h-full object-cover"
            muted
            autoPlay
            playsInline
          />
          <div className="pointer-events-none absolute inset-6 border-2 border-primary/70 rounded-md" />
          {(starting || error) && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-background/85 p-4 text-center">
              <p className="text-sm font-body text-foreground">
                {error ?? 'Spouštím kameru…'}
              </p>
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
