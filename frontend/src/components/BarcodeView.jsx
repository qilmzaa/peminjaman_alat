import { useEffect, useRef, useState } from 'react';
import JsBarcode from 'jsbarcode';

export default function BarcodeView({
  value,
  height = 64,
  width = 2,
  displayValue = false,
  fontSize = 14,
  className = '',
}) {
  const canvasRef = useRef(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    if (!value) {
      const context = canvas.getContext('2d');
      if (context) context.clearRect(0, 0, canvas.width, canvas.height);
      setFailed(false);
      return;
    }

    try {
      JsBarcode(canvas, String(value), {
        format: 'CODE128',
        width,
        height,
        displayValue,
        fontSize,
        margin: 0,
        background: '#ffffff',
        lineColor: '#000000',
      });
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }, [value, width, height, displayValue, fontSize]);

  if (!value) {
    return <p className={`text-xs text-slate-400 ${className}`}>Barcode belum tersedia</p>;
  }

  if (failed) {
    return <p className={`text-xs text-rose-500 ${className}`}>Barcode tidak dapat ditampilkan</p>;
  }

  return (
    <canvas
      ref={canvasRef}
      className={className}
      style={{ maxWidth: '100%', height: 'auto' }}
      role="img"
      aria-label={`Barcode ${value}`}
    />
  );
}
