'use client';

import { useEffect, useRef, useState, type PointerEvent, type RefObject } from 'react';
import type { AnchorPositions, HouseScene, HouseState } from './scene/house-scene';

interface RoomStageProps {
  state: HouseState;
  /** Elemen antarmuka yang tidak boleh tertutup rumah. */
  introRef: RefObject<HTMLElement | null>;
  plateRef: RefObject<HTMLElement | null>;
  toolbarRef: RefObject<HTMLElement | null>;
  lightLabel: string;
  motionLabel: string;
  lampLabel: string;
  onLampClick: () => void;
}

const DRAG_RADIANS_PER_PIXEL = 0.0045;

export function RoomStage({
  state,
  introRef,
  plateRef,
  toolbarRef,
  lightLabel,
  motionLabel,
  lampLabel,
  onLampClick
}: RoomStageProps) {
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<HouseScene | null>(null);
  const latest = useRef(state);
  const lampTag = useRef<HTMLButtonElement>(null);
  const windowTag = useRef<HTMLSpanElement>(null);
  const sensorTag = useRef<HTMLSpanElement>(null);
  const dragStart = useRef<number | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'unsupported'>('loading');

  useEffect(() => {
    latest.current = state;
    scene.current?.setState(state);
  }, [state]);

  useEffect(() => {
    let cancelled = false;
    let cleanup = () => {};

    const place = (positions: AnchorPositions, settled: boolean) => {
      const tags = [
        [lampTag.current, positions.lamp],
        [windowTag.current, positions.window],
        [sensorTag.current, positions.sensor]
      ] as const;
      for (const [tag, at] of tags) {
        if (!tag) continue;
        // Label tidak boleh terpotong tepi layar di HP
        const half = (tag.firstElementChild?.clientWidth ?? 0) / 2 + 8;
        const x = Math.min(Math.max(at.x, half), (stage.current?.clientWidth ?? 0) - half);
        tag.style.transform = `translate(${x.toFixed(1)}px, ${at.y.toFixed(1)}px)`;
        tag.dataset.shown = String(settled);
      }
    };

    void import('./scene/house-scene')
      .then(({ HouseScene }) => {
        const area = stage.current;
        if (cancelled || !area || !canvas.current) return;
        const house = new HouseScene({
          canvas: canvas.current,
          state: latest.current,
          reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
          onAnchors: place
        });
        scene.current = house;

        const fit = () => {
          const intro = introRef.current?.getBoundingClientRect();
          const plate = plateRef.current?.getBoundingClientRect();
          const toolbar = toolbarRef.current?.getBoundingClientRect();
          if (!intro || !plate || !toolbar) return;
          const stacked = window.matchMedia('(max-width: 900px)').matches;
          const top = area.getBoundingClientRect().top;
          // Di HP kanvas berhenti di bilah ruangan supaya tidak menggambar di balik saklar
          area.style.height = stacked ? `${Math.round(toolbar.bottom - top)}px` : '';
          const frame = area.getBoundingClientRect();
          house.resize(frame.width, frame.height, {
            top: Math.max(intro.bottom - frame.top, 0) + (stacked ? 24 : 4),
            right: stacked ? -26 : Math.max(frame.right - plate.left, 0) + 12,
            bottom: Math.max(frame.bottom - toolbar.top, 0) + (stacked ? 14 : 36),
            left: stacked ? -26 : 24
          });
        };
        const observer = new ResizeObserver(fit);
        observer.observe(area);
        for (const { current } of [introRef, toolbarRef]) {
          if (current) observer.observe(current);
        }

        // Hemat baterai: berhenti menggambar saat rumah tidak terlihat
        const visibility = new IntersectionObserver(([entry]) => {
          if (entry.isIntersecting) house.start();
          else house.stop();
        });
        visibility.observe(area);
        fit();
        setStatus('ready');

        cleanup = () => {
          observer.disconnect();
          visibility.disconnect();
          house.dispose();
          scene.current = null;
        };
      })
      .catch(() => {
        if (!cancelled) setStatus('unsupported');
      });

    return () => {
      cancelled = true;
      cleanup();
    };
  }, [introRef, plateRef, toolbarRef]);

  const startDrag = (event: PointerEvent<HTMLCanvasElement>) => {
    dragStart.current = event.clientX;
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const moveDrag = (event: PointerEvent<HTMLCanvasElement>) => {
    if (dragStart.current === null) return;
    scene.current?.setDrag((event.clientX - dragStart.current) * DRAG_RADIANS_PER_PIXEL);
  };
  const endDrag = () => {
    dragStart.current = null;
    scene.current?.setDrag(0);
  };

  return (
    <div ref={stage} className="stage-canvas" data-status={status}>
      <canvas
        ref={canvas}
        aria-hidden="true"
        onPointerDown={startDrag}
        onPointerMove={moveDrag}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
      />
      {status === 'unsupported' && (
        <p className="stage-note">Browser ini tidak bisa menampilkan ruangan 3D. Semua saklar tetap berfungsi.</p>
      )}
      {status === 'ready' && (
        <div className="tags">
          <button ref={lampTag} type="button" className="tag tag-lamp" onClick={onLampClick}>
            <span>{lampLabel}</span>
          </button>
          <span ref={windowTag} className="tag">
            <span>{lightLabel}</span>
          </span>
          <span ref={sensorTag} className="tag" data-alert={state.motion || state.alarm} data-quiet={!state.motion && !state.alarm}>
            <span>{motionLabel}</span>
          </span>
        </div>
      )}
    </div>
  );
}
