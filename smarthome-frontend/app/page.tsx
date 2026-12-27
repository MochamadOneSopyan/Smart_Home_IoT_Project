'use client';

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { ActivityLog } from '@/components/activity-log';
import { LightChart } from '@/components/light-chart';
import { RoomStage } from '@/components/room-stage';
import { Sky } from '@/components/sky';
import { SwitchPlate } from '@/components/switch-plate';
import { formatTime, formatUptime } from '@/lib/format';
import { LAMP_COLORS, brightnessOf, type Command, type Telemetry } from '@/lib/types';
import { EXPORT_URL, IS_DEMO, useSmartHome, type Link } from '@/lib/use-smart-home';

const REPO_URL = 'https://github.com/MochamadOneSopyan/Smart_Home_IoT_Project';
const WOKWI_URL = 'https://wokwi.com/projects/479507966495015937';

type View = 'auto' | 'day' | 'night';

const STATUS: Record<Link, string> = {
  connecting: 'Menghubungkan',
  online: 'ESP32 terhubung',
  offline: 'ESP32 belum terhubung',
  simulation: IS_DEMO ? 'Demo, ESP32 disimulasikan' : 'Mode simulasi'
};

const COMMAND_DONE: Record<Command, string> = {
  auto: 'Lampu sekarang mengikuti sensor cahaya.',
  manual: 'Lampu sekarang kamu atur sendiri.',
  lamp_on: 'Lampu menyala.',
  lamp_off: 'Lampu mati.',
  security_on: 'Keamanan berjaga.',
  security_off: 'Keamanan dimatikan.',
  alarm_on: 'Alarm berbunyi selama 5 detik.',
  alarm_off: 'Alarm dihentikan.',
  white: 'Warna lampu diganti ke putih.',
  red: 'Warna lampu diganti ke merah.',
  green: 'Warna lampu diganti ke hijau.',
  blue: 'Warna lampu diganti ke biru.'
};

const subscribeClock = (notify: () => void) => {
  const timer = setInterval(notify, 30_000);
  return () => clearInterval(timer);
};
const isNightByClock = () => {
  const hour = new Date().getHours();
  return hour < 6 || hour >= 18;
};

function describeHome({ auto, lamp, dark, security, motion }: Telemetry, live: boolean) {
  if (!live) return 'Ruangan mengikuti jam di perangkatmu sampai ESP32 mengirim data.';
  const lampLine = auto
    ? lamp
      ? 'Rumah mulai gelap, jadi lampu menyala sendiri.'
      : 'Rumah cukup terang, jadi lampu dibiarkan mati.'
    : lamp
      ? 'Lampu kamu nyalakan secara manual.'
      : dark
        ? 'Rumah gelap dan lampu kamu matikan.'
        : 'Lampu kamu matikan secara manual.';
  const guardLine = motion ? 'Ada gerakan di dalam.' : security ? 'Tidak ada gerakan.' : 'Keamanan sedang tidak aktif.';
  return `${lampLine} ${guardLine}`;
}

export default function SmartSpace() {
  const home = useSmartHome();
  const { link, telemetry, color, pending } = home;
  const [view, setView] = useState<View>('auto');
  const [toast, setToast] = useState<{ ok: boolean; text: string } | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const intro = useRef<HTMLDivElement>(null);
  const plate = useRef<HTMLElement>(null);
  const toolbar = useRef<HTMLDivElement>(null);
  const clockNight = useSyncExternalStore(subscribeClock, isNightByClock, () => false);

  const live = link === 'online' || link === 'simulation';
  const night = view === 'auto' ? (live ? telemetry.dark : clockNight) : view === 'night';
  const brightness = live ? brightnessOf(telemetry.ldr) : 0.8;
  const lampColor = LAMP_COLORS[color].light;

  const houseState = useMemo(
    () => ({
      night,
      lamp: telemetry.lamp,
      lampColor,
      motion: telemetry.motion,
      alarm: telemetry.alarm,
      brightness
    }),
    [night, telemetry.lamp, telemetry.motion, telemetry.alarm, lampColor, brightness]
  );

  const notify = (ok: boolean, text: string) => {
    setToast({ ok, text });
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 4000);
  };

  useEffect(
    () => () => {
      if (toastTimer.current) clearTimeout(toastTimer.current);
    },
    []
  );

  const command = async (device: string, action: Command) => {
    const result = await home.send(device, action);
    if (!result) return;
    notify(result.success, result.success ? COMMAND_DONE[action] : result.message);
  };

  const explainAuto = () => notify(false, 'Lampu sedang diatur otomatis. Pilih Manual dulu untuk menekan saklar.');

  const toggleLamp = () =>
    telemetry.auto ? explainAuto() : void command('lamp', telemetry.lamp ? 'lamp_off' : 'lamp_on');

  const clearLogs = async () => {
    const result = await home.clearLogs();
    notify(result.success, result.success ? 'Riwayat dihapus.' : result.message);
  };

  return (
    <div className="home" data-time={night ? 'night' : 'day'} data-alarm={telemetry.alarm}>
      <header className="topbar">
        <a className="wordmark" href="#ruangan">
          SmartSpace
        </a>
        <nav aria-label="Halaman">
          <a href="#ruangan">Ruangan</a>
          <a href="#cahaya">Cahaya</a>
          <a href="#riwayat">Riwayat</a>
        </nav>
        <p className="status" data-link={link}>
          {STATUS[link]}
        </p>
      </header>

      <main>
        <section id="ruangan" className="stage">
          <Sky />
          <RoomStage
            state={houseState}
            introRef={intro}
            plateRef={plate}
            toolbarRef={toolbar}
            lampLabel={telemetry.lamp ? 'Lampu menyala' : 'Lampu mati'}
            lightLabel={live ? `Cahaya ${Math.round(brightness * 100)}%` : 'Sensor cahaya'}
            motionLabel={!live ? 'Sensor gerak' : telemetry.motion ? 'Ada gerakan' : 'Tidak ada gerakan'}
            onLampClick={toggleLamp}
          />

          <div ref={intro} className="intro">
            <h1>{night ? 'Malam di kamar tidur' : 'Siang di ruang keluarga'}</h1>
            <p>{describeHome(telemetry, live)}</p>
          </div>

          <SwitchPlate
            ref={plate}
            telemetry={telemetry}
            color={color}
            disabled={pending !== null || !live}
            onCommand={command}
            onBlockedLamp={explainAuto}
          />

          <div ref={toolbar} className="toolbar">
            <div className="segmented" role="group" aria-label="Ruangan yang ditampilkan">
              <button type="button" aria-pressed={view === 'auto'} onClick={() => setView('auto')}>
                {live ? 'Ikuti sensor' : 'Ikuti jam'}
              </button>
              <button type="button" aria-pressed={view === 'day'} onClick={() => setView('day')}>
                Siang
              </button>
              <button type="button" aria-pressed={view === 'night'} onClick={() => setView('night')}>
                Malam
              </button>
            </div>
            {link === 'offline' && (
              <>
                <a className="button" href={WOKWI_URL} target="_blank" rel="noopener noreferrer">
                  Jalankan ESP32 di Wokwi
                </a>
                <button type="button" className="button" onClick={home.startSimulation}>
                  Coba simulasi
                </button>
              </>
            )}
            {link === 'simulation' && (
              <>
                <label className="light-slider">
                  <span>Cahaya di luar</span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={Math.round(brightness * 100)}
                    onChange={(event) => {
                      setView('auto');
                      home.setLight(Number(event.target.value) / 100);
                    }}
                    onPointerUp={home.recordLight}
                    onKeyUp={home.recordLight}
                  />
                </label>
                <button type="button" className="button" onClick={home.triggerMotion}>
                  Buat gerakan
                </button>
                {IS_DEMO ? (
                  <a className="button" href={REPO_URL} target="_blank" rel="noopener noreferrer">
                    Lihat kodenya
                  </a>
                ) : (
                  <button type="button" className="button" onClick={home.stopSimulation}>
                    Keluar simulasi
                  </button>
                )}
              </>
            )}
          </div>
        </section>

        <div className="records">
          <section id="cahaya" className="panel">
            <div className="panel-head">
              <h2>Cahaya di rumah</h2>
            </div>
            <LightChart samples={home.history} />
            <dl className="device">
              <div>
                <dt>Data terakhir</dt>
                <dd>{formatTime(live ? telemetry.lastUpdated : null)}</dd>
              </div>
              <div>
                <dt>Menyala selama</dt>
                <dd>{live ? formatUptime(telemetry.uptime) : 'belum ada'}</dd>
              </div>
              <div>
                <dt>Relay</dt>
                <dd>{live ? (telemetry.relay ? 'Tersambung' : 'Terputus') : 'belum ada'}</dd>
              </div>
              <div>
                <dt>Perangkat</dt>
                <dd>
                  <a href={WOKWI_URL} target="_blank" rel="noopener noreferrer">
                    ESP32 di Wokwi
                  </a>
                </dd>
              </div>
            </dl>
          </section>

          <ActivityLog
            logs={home.logs}
            exportUrl={link === 'simulation' ? null : EXPORT_URL}
            busy={pending !== null}
            onClear={clearLogs}
          />
        </div>
      </main>

      {telemetry.alarm && (
        <div className="alarm-bar" role="alert">
          <strong>Alarm berbunyi</strong>
          <span>{telemetry.motion ? 'Sensor mendeteksi gerakan di dalam rumah.' : 'Buzzer sedang aktif.'}</span>
          <button type="button" disabled={pending !== null} onClick={() => command('alarm', 'alarm_off')}>
            Hentikan alarm
          </button>
        </div>
      )}

      <div className="toast-slot" role="status">
        {toast && (
          <p className="toast" data-ok={toast.ok}>
            {toast.text}
          </p>
        )}
        {!toast && pending && pending !== 'clear' && <p className="toast">Mengirim perintah ke rumah…</p>}
      </div>
    </div>
  );
}
