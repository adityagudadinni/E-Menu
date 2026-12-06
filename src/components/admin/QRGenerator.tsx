import React, { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { Download, ExternalLink, Trash2 } from 'lucide-react';
import type { TableConfig } from '../../lib/types';

interface QRGeneratorProps {
  table: TableConfig;
  restaurantName: string;
  onRemoveTable: (tableId: string) => void;
}

export const QRGenerator: React.FC<QRGeneratorProps> = ({
  table,
  restaurantName,
  onRemoveTable,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');

  const tableUrl = `${window.location.origin}/table/${table.id}`;

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(tableUrl, {
      width: 240,
      margin: 2,
      color: { dark: '#1c1917', light: '#ffffff' },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {});

    if (canvasRef.current) {
      QRCode.toCanvas(canvasRef.current, tableUrl, {
        width: 180,
        margin: 1,
        color: { dark: '#1c1917', light: '#ffffff' },
      }).catch(() => {});
    }
    return () => {
      active = false;
    };
  }, [tableUrl]);

  const handleDownloadPng = () => {
    if (!qrDataUrl) return;
    const link = document.createElement('a');
    link.href = qrDataUrl;
    link.download = `NoWave-${table.name.replace(/\s+/g, '-')}-QR.png`;
    link.click();
  };

  return (
    <div className="rounded-3xl bg-white border border-stone-200 p-5 shadow-xs flex flex-col justify-between">
      <div>
        <div className="flex items-start justify-between">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-widest text-amber-600">
              No Wave. Just Tilt.
            </span>
            <h3 className="text-lg font-extrabold text-stone-900">
              {table.name}
            </h3>
            <p className="text-xs text-stone-500">
              {table.zone} • {table.seats} Seats
            </p>
          </div>
          <span className="rounded-xl bg-stone-100 px-2.5 py-1 text-[10px] font-bold text-stone-700">
            Dynamic OTP
          </span>
        </div>

        <div className="my-4 flex flex-col items-center justify-center rounded-2xl bg-stone-50 p-4 border border-stone-200/80">
          <canvas ref={canvasRef} className="rounded-xl" />
          <p className="mt-2 text-[11px] font-semibold text-stone-700">
            {restaurantName}
          </p>
          <p className="text-[10px] text-stone-400 font-mono truncate max-w-full">
            /table/{table.id}
          </p>
        </div>
      </div>

      <div className="no-print flex flex-wrap items-center gap-2 pt-2 border-t border-stone-100">
        <button
          type="button"
          onClick={handleDownloadPng}
          className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-stone-900 px-3 py-2 text-xs font-bold text-white hover:bg-stone-800"
        >
          <Download className="w-3.5 h-3.5" />
          PNG
        </button>
        <a
          href={`/table/${table.id}`}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center justify-center gap-1 rounded-xl border border-stone-200 px-3 py-2 text-xs font-bold text-stone-700 hover:bg-stone-50"
        >
          <ExternalLink className="w-3.5 h-3.5" />
          Open
        </a>
        <button
          type="button"
          onClick={() => onRemoveTable(table.id)}
          title="Remove Table"
          className="rounded-xl border border-stone-200 p-2 text-stone-400 hover:bg-rose-50 hover:text-rose-600"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
