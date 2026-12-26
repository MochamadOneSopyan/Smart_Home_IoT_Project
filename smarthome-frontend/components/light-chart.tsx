'use client';

import { useState, type PointerEvent } from 'react';
import { formatTime } from '@/lib/format';
import { BRIGHT_AT, DARK_AT, brightnessOf, type SensorSample } from '@/lib/types';

const percent = (ldr: number) => Math.round(brightnessOf(ldr) * 100);
const topOf = (ldr: number) => (1 - brightnessOf(ldr)) * 100;

export function LightChart({ samples }: { samples: SensorSample[] }) {
  const [active, setActive] = useState<number | null>(null);

  if (samples.length < 2) {
    return (
      <p className="empty">Belum ada catatan cahaya. Grafik muncul setelah ESP32 mengirim dua pembacaan pertama.</p>
    );
  }

  const last = samples.length - 1;
  const leftOf = (index: number) => (index / last) * 100;
  const line = samples.map((sample, i) => `${leftOf(i).toFixed(2)},${topOf(sample.ldr_raw).toFixed(2)}`).join(' L');
  const shown = Math.min(active ?? last, last);
  const sample = samples[shown];

  const pick = (event: PointerEvent<HTMLDivElement>) => {
    const frame = event.currentTarget.getBoundingClientRect();
    const ratio = (event.clientX - frame.left) / frame.width;
    setActive(Math.round(Math.min(Math.max(ratio, 0), 1) * last));
  };

  return (
    <figure className="chart">
      <figcaption>
        <strong>{percent(sample.ldr_raw)}%</strong>
        <span>
          {active === null ? 'Pembacaan terakhir' : 'Dibaca'} pukul {formatTime(sample.created_at)} ({sample.ldr_raw} ADC)
        </span>
      </figcaption>
      <div
        className="chart-plot"
        role="img"
        aria-label={`Grafik ${samples.length} pembacaan cahaya terakhir. Terbaru ${percent(samples[last].ldr_raw)} persen.`}
        onPointerMove={pick}
        onPointerDown={pick}
        onPointerLeave={() => setActive(null)}
      >
        <div className="chart-dark" style={{ top: `${topOf(DARK_AT)}%` }} />
        <div className="chart-mark" style={{ top: `${topOf(BRIGHT_AT)}%` }}>
          <span className="above">Di atas {percent(BRIGHT_AT)}%, lampu mati</span>
        </div>
        <div className="chart-mark" style={{ top: `${topOf(DARK_AT)}%` }}>
          <span>Di bawah {percent(DARK_AT)}%, lampu menyala</span>
        </div>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none">
          <path className="chart-area" d={`M0,100 L${line} L100,100 Z`} />
          <path className="chart-line" d={`M${line}`} vectorEffect="non-scaling-stroke" />
        </svg>
        <i className="chart-cursor" style={{ left: `${leftOf(shown)}%` }} data-on={active !== null} />
        <i className="chart-dot" style={{ left: `${leftOf(shown)}%`, top: `${topOf(sample.ldr_raw)}%` }} />
      </div>
      <div className="chart-axis">
        <span>{formatTime(samples[0].created_at)}</span>
        <span>{formatTime(samples[last].created_at)}</span>
      </div>
    </figure>
  );
}
