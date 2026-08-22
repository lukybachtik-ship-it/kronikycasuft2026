import { useEffect, useRef, useState } from 'react';
import { BrowserQRCodeReader, IScannerControls } from '@zxing/browser';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';

interface QrScanDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Called with the raw decoded text of the QR code. */
  onResult: (text: string) => void;
}

export function QrScanDialog({ open, onOpenChange, onResult }: QrScanDialogProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const controlsRef = useRef<IScannerControls | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setError(null);

    const reader = new BrowserQRCodeReader(undefined, { delayBetweenScanAttempts: 150 });

    (async () => {
      try {
        const controls = await reader.decodeFromConstraints(
          { video: { facingMode: 'environment' } },
          videoRef.current!,
          (result) => {
            if (!result || cancelled) return;
            cancelled = true;
            onResult(result.getText());
          },
        );
        if (cancelled) {
          controls.stop();
          return;
        }
        controlsRef.current = controls;
      } catch (e) {
        setError('Nepodařilo se spustit kameru. Povol přístup ke kameře v prohlížeči.');
      }
    })();

    return () => {
      cancelled = true;
      controlsRef.current?.stop();
      controlsRef.current = null;
    };
  }, [open, onResult]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle className="font-heading">Naskenuj QR kód</DialogTitle>
          <DialogDescription className="font-body">
            Zamiř kameru na QR kód soupeře — po načtení se připojíš automaticky.
          </DialogDescription>
        </DialogHeader>

        {error ? (
          <p className="text-sm text-destructive font-body">{error}</p>
        ) : (
          <div className="relative overflow-hidden rounded-lg border border-border bg-background/50 aspect-square">
            <video ref={videoRef} className="w-full h-full object-cover" muted playsInline />
            <div className="pointer-events-none absolute inset-6 border-2 border-primary/70 rounded-md" />
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
