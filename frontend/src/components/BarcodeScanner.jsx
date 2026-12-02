import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { Camera, CameraOff, Keyboard, Loader2, RefreshCw, ScanLine, ShieldAlert } from 'lucide-react';
import { Html5Qrcode, Html5QrcodeSupportedFormats } from 'html5-qrcode';
import Modal from './Modal';
import { useToast } from '../context/ToastContext';
import { playBeep, primeBeep } from '../utils/beep';

function describeCameraError(error) {
  const message = String(error?.message || error || '');
  if (!window.isSecureContext || message === 'INSECURE') {
    return 'Kamera memerlukan HTTPS atau localhost. Buka aplikasi melalui http://localhost atau https.';
  }
  if (/NotAllowedError|Permission|denied|ditolak/i.test(message)) {
    return 'Izin kamera ditolak. Izinkan akses kamera pada pengaturan browser, lalu coba lagi.';
  }
  if (/NotFoundError|Requested device not found|no camera|tidak ditemukan/i.test(message)) {
    return 'Kamera tidak ditemukan. Pastikan perangkat memiliki kamera yang aktif.';
  }
  if (/NotReadableError|TrackStartError|in use|sedang digunakan/i.test(message)) {
    return 'Kamera sedang digunakan aplikasi lain. Tutup aplikasi tersebut lalu coba lagi.';
  }
  return 'Gagal membuka kamera. Pastikan izin kamera sudah diberikan dan perangkat mendukung kamera.';
}

export default function BarcodeScanner({
  open,
  onClose,
  onScan,
  notice = null,
  title = 'Scan Barcode',
  description = 'Gunakan scanner USB/Bluetooth atau kamera untuk membaca barcode alat.',
}) {
  const toast = useToast();
  const regionId = `barcode-camera-${useId().replace(/:/g, '')}`;
  const inputRef = useRef(null);
  const scannerRef = useRef(null);
  const lastScanRef = useRef(0);
  const submitRef = useRef(() => {});

  const [mode, setMode] = useState('usb');
  const [input, setInput] = useState('');
  const [cameraState, setCameraState] = useState('idle');
  const [cameraError, setCameraError] = useState('');
  const [facingMode, setFacingMode] = useState('environment');
  const [retryKey, setRetryKey] = useState(0);

  // Deteksi ketikan scanner: scanner mengetik sangat rapat (<80ms antar karakter),
  // sedangkan manusia mengetik lebih jauh. Dipakai untuk auto-kirim tanpa Enter.
  const lastKeyRef = useRef(0);
  const burstRef = useRef(false);
  const idleTimerRef = useRef(null);

  const clearIdleTimer = () => {
    if (idleTimerRef.current) {
      window.clearTimeout(idleTimerRef.current);
      idleTimerRef.current = null;
    }
  };

  const resetBurst = () => {
    lastKeyRef.current = 0;
    burstRef.current = false;
    clearIdleTimer();
  };

  const submitScan = useCallback(
    (raw) => {
      const value = String(raw || '').trim();
      if (!value) return;

      const now = Date.now();
      if (now - lastScanRef.current < 1000) return;
      lastScanRef.current = now;

      playBeep();
      toast.success(`Barcode terbaca: ${value}`);
      setInput('');
      resetBurst();
      onScan?.(value);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [onScan, toast]
  );

  const handleInputChange = (event) => {
    const value = event.target.value;
    const now = Date.now();

    if (value.length > input.length) {
      const gap = now - lastKeyRef.current;
      if (lastKeyRef.current === 0) {
        burstRef.current = true; // awal rangkaian karakter
      } else if (gap > 80) {
        burstRef.current = false; // ada jeda → ketikan manual, jangan auto-kirim
      }
      lastKeyRef.current = now;
    }

    setInput(value);

    // Sebagian scanner tidak mengirim suffix Enter. Kirim otomatis setelah jeda
    // singkat, asal karakternya memang datang seperti ketikan scanner.
    clearIdleTimer();
    if (value.length >= 4 && burstRef.current) {
      idleTimerRef.current = window.setTimeout(() => submitRef.current(value), 500);
    }
  };

  useEffect(() => {
    submitRef.current = submitScan;
  }, [submitScan]);

  useEffect(() => {
    if (!open) return undefined;
    primeBeep();
    setInput('');
    setMode('usb');
    setCameraError('');
    setCameraState('idle');
    resetBurst();
    const timer = window.setTimeout(() => inputRef.current?.focus(), 160);
    return () => {
      window.clearTimeout(timer);
      clearIdleTimer();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    if (!open || mode !== 'usb') return undefined;

    // Pengaman: scanner USB mengetik seperti keyboard. Bila fokus sempat pindah
    // keluar dari kolom input, alihkan ketikan ke kolom scan agar tidak hilang.
    const handleKey = (event) => {
      const target = event.target;
      const tag = target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable) return;
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.key.length !== 1) return;
      if (event.key === ' ' && tag === 'BUTTON') return;
      event.preventDefault();
      inputRef.current?.focus();
      setInput((current) => current + event.key);
    };

    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [open, mode]);

  useEffect(() => {
    if (!open || mode !== 'camera') return undefined;

    let cancelled = false;
    let scanner = null;

    setCameraError('');
    setCameraState('starting');

    const timer = window.setTimeout(async () => {
      try {
        if (!window.isSecureContext) throw new Error('INSECURE');
        scanner = new Html5Qrcode(regionId);
        scannerRef.current = scanner;

        await scanner.start(
          { facingMode },
          {
            fps: 10,
            qrbox: { width: 260, height: 150 },
            aspectRatio: 1.7,
            formatsToSupport: [Html5QrcodeSupportedFormats.CODE_128],
            // Paksa ZXing bawaan. BarcodeDetector native di desktop umumnya hanya
            // mendukung QR dan mengabaikan formatsToSupport, sehingga CODE128 tidak
            // pernah terbaca bila dilewatkan ke sana.
            experimentalFeatures: { useBarCodeDetectorIfSupported: false },
          },
          (decodedText) => {
            if (cancelled) return;
            cancelled = true;
            scannerRef.current = null;
            scanner
              .stop()
              .catch(() => {})
              .finally(() => {
                try {
                  scanner.clear();
                } catch {
                  // ignore
                }
                setCameraState('idle');
              });
            submitRef.current(decodedText);
          },
          () => {
            // Frame tanpa barcode: abaikan.
          }
        );

        if (!cancelled) setCameraState('running');
      } catch (error) {
        if (cancelled) return;
        scannerRef.current = null;
        setCameraState('error');
        setCameraError(describeCameraError(error));
      }
    }, 150);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      const active = scannerRef.current;
      scannerRef.current = null;
      if (active) {
        active
          .stop()
          .catch(() => {})
          .finally(() => {
            try {
              active.clear();
            } catch {
              // ignore
            }
          });
      }
    };
  }, [open, mode, facingMode, regionId, retryKey]);

  const handleUsbKeyDown = (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      submitScan(input);
    }
  };

  const switchCamera = () => {
    setCameraState('starting');
    setFacingMode((current) => (current === 'environment' ? 'user' : 'environment'));
  };

  const retryCamera = () => {
    setRetryKey((current) => current + 1);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      description={description}
      size="lg"
      footer={
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs leading-relaxed text-slate-500">
            Arahkan scanner ke barcode. Hasil scan langsung diproses otomatis.
          </p>
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Tutup
          </button>
        </div>
      }
    >
      <div className="space-y-5">
        <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => setMode('usb')}
            className={`inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold transition ${
              mode === 'usb' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            <Keyboard size={16} />
            Scanner USB
          </button>
          <button
            type="button"
            onClick={() => setMode('camera')}
            className={`inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold transition ${
              mode === 'camera' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            <Camera size={16} />
            Kamera
          </button>
        </div>

        {/* Hasil scan tetap terlihat di dalam modal supaya pengguna tahu
            barcode terbaca atau tidak, bukan hanya toast sesaat. */}
        {notice ? (
          <div
            className={`flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm ${
              notice.type === 'error'
                ? 'border-rose-200 bg-rose-50 text-rose-700'
                : notice.type === 'success'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                  : 'border-amber-200 bg-amber-50 text-amber-800'
            }`}
            role="status"
          >
            <ScanLine size={17} className="mt-0.5 shrink-0" />
            <p className="leading-relaxed">{notice.text}</p>
          </div>
        ) : null}

        {mode === 'usb' ? (
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3">
              <span className="inline-flex items-center gap-2 text-sm font-semibold text-emerald-700">
                <span className="relative flex h-2.5 w-2.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500" />
                </span>
                Siap memindai
              </span>
              <span className="text-xs text-emerald-700">Scanner aktif seperti keyboard</span>
            </div>

            <div>
              <label htmlFor="barcode-scan-input" className="label">
                Hasil scan barcode
              </label>
              <div className="relative">
                <ScanLine size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  ref={inputRef}
                  id="barcode-scan-input"
                  type="text"
                  className="input pl-10 font-mono"
                  placeholder="Klik di sini, lalu pindai barcode..."
                  value={input}
                  onChange={handleInputChange}
                  onKeyDown={handleUsbKeyDown}
                  autoComplete="off"
                  spellCheck={false}
                />
              </div>

              {/* Indikator langsung: memperlihatkan apakah ketikan scanner benar-benar
                  masuk ke kolom ini, sehingga kegagalan terlihat sejak awal. */}
              <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                {input.length > 0 ? (
                  <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                    Ketikan diterima ({input.length} karakter)
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-slate-500">
                    <span className="h-1.5 w-1.5 rounded-full bg-slate-400" />
                    Menunggu scan...
                  </span>
                )}
                {burstRef.current && input.length >= 4 ? (
                  <span className="text-slate-400">Mengirim otomatis setelah berhenti...</span>
                ) : null}
              </div>

              <p className="help-text">
                Scanner USB/Bluetooth akan mengetik kode lalu menekan Enter. Jika scanner tidak mengirim Enter, kode
                tetap terkirim otomatis setelah berhenti diketik. Anda juga dapat mengetik manual lalu menekan Enter.
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="relative overflow-hidden rounded-xl border border-slate-200 bg-slate-900">
              <div id={regionId} className="min-h-[220px] w-full [&_video]:w-full" />
              {cameraState === 'starting' ? (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-slate-900/80 text-sm text-white">
                  <Loader2 size={22} className="animate-spin" />
                  Menyiapkan kamera...
                </div>
              ) : null}
              {cameraState === 'error' ? (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-slate-900/90 p-4 text-center text-sm text-white">
                  <ShieldAlert size={24} className="text-amber-400" />
                  <p className="max-w-sm leading-relaxed">{cameraError}</p>
                </div>
              ) : null}
              {cameraState === 'running' ? (
                <div className="absolute inset-x-0 bottom-0 flex items-center justify-center gap-2 bg-slate-900/75 px-3 py-2 text-xs font-semibold text-emerald-300">
                  <span className="relative flex h-2 w-2">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
                  </span>
                  Kamera aktif — arahkan ke barcode
                </div>
              ) : null}
            </div>

            {cameraError ? (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                {cameraError}
              </div>
            ) : (
              <p className="text-xs leading-relaxed text-slate-500">
                Kamera hanya membaca format <span className="font-semibold">CODE 128</span>. Arahkan kamera ke barcode
                hingga terbaca. Kamera memerlukan HTTPS atau localhost.
              </p>
            )}

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={switchCamera}
                disabled={cameraState === 'starting'}
              >
                <RefreshCw size={14} />
                {facingMode === 'environment' ? 'Gunakan Kamera Depan' : 'Gunakan Kamera Belakang'}
              </button>
              {cameraState === 'error' ? (
                <button type="button" className="btn btn-primary btn-sm" onClick={retryCamera}>
                  <RefreshCw size={14} />
                  Coba Lagi
                </button>
              ) : null}
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setMode('usb')}>
                <CameraOff size={14} />
                Matikan Kamera
              </button>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}
