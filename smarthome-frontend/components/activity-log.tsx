'use client';

import { useRef, useState } from 'react';
import { describeAction, formatDate, formatTime } from '@/lib/format';
import type { ControlLog } from '@/lib/types';

const FIRST_ROWS = 8;
const TONES: Record<string, string> = { Terkonfirmasi: 'ok', Peringatan: 'warn' };

interface ActivityLogProps {
  logs: ControlLog[];
  exportUrl: string | null;
  busy: boolean;
  onClear: () => void;
}

export function ActivityLog({ logs, exportUrl, busy, onClear }: ActivityLogProps) {
  const [expanded, setExpanded] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const rows = expanded ? logs : logs.slice(0, FIRST_ROWS);

  return (
    <section id="riwayat" className="panel">
      <div className="panel-head">
        <h2>Riwayat aktivitas</h2>
        <div className="panel-actions">
          {exportUrl && (
            <a className="button" href={exportUrl}>
              Ekspor CSV
            </a>
          )}
          <button
            type="button"
            className="button"
            disabled={logs.length === 0 || busy}
            onClick={() => dialog.current?.showModal()}
          >
            Hapus riwayat
          </button>
        </div>
      </div>

      {logs.length === 0 ? (
        <p className="empty">Belum ada aktivitas. Tekan salah satu saklar dan catatannya muncul di sini.</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th scope="col">Waktu</th>
              <th scope="col">Aktivitas</th>
              <th scope="col">Dari</th>
              <th scope="col">Hasil</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((log) => (
              <tr key={log.id}>
                <td className="when">
                  {formatTime(log.created_at)} <small>{formatDate(log.created_at)}</small>
                </td>
                <td className="what">{describeAction(log.action)}</td>
                <td className="from">{log.source}</td>
                <td className="result">
                  <span data-tone={TONES[log.response] ?? 'fail'}>{log.response}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {logs.length > FIRST_ROWS && (
        <button type="button" className="button more" onClick={() => setExpanded(!expanded)}>
          {expanded ? 'Tampilkan lebih sedikit' : `Tampilkan semua (${logs.length})`}
        </button>
      )}

      <dialog ref={dialog} aria-labelledby="clear-title">
        <h3 id="clear-title">Hapus seluruh riwayat?</h3>
        <p>Semua catatan aktivitas dihapus permanen dan tidak bisa dikembalikan.</p>
        <div>
          <button type="button" className="button" onClick={() => dialog.current?.close()}>
            Batal
          </button>
          <button
            type="button"
            className="button danger"
            onClick={() => {
              dialog.current?.close();
              onClear();
            }}
          >
            Hapus riwayat
          </button>
        </div>
      </dialog>
    </section>
  );
}
