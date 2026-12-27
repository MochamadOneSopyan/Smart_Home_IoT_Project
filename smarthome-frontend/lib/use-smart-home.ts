'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Simulator, type SimulatorSnapshot } from './simulator';
import {
  initialTelemetry,
  isLampColor,
  type Command,
  type CommandResult,
  type ControlLog,
  type LampColor,
  type SensorSample,
  type Telemetry
} from './types';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
export const EXPORT_URL = `${API_URL}/logs/export`;

/** Demo publik tidak pernah menghubungi backend atau perangkat sungguhan. */
export const IS_DEMO = process.env.NEXT_PUBLIC_DEMO === '1';

export type Link = 'connecting' | 'online' | 'offline' | 'simulation';

async function getJson<T>(path: string): Promise<T | null> {
  try {
    const response = await fetch(`${API_URL}${path}`, { cache: 'no-store' });
    return response.ok ? ((await response.json()) as T) : null;
  } catch {
    // Backend sedang mati atau dimulai ulang; percobaan berikutnya jalan sendiri.
    return null;
  }
}

/** Satu pintu untuk data rumah: dari backend Express, atau dari simulasi di browser. */
export function useSmartHome() {
  const [link, setLink] = useState<Link>(IS_DEMO ? 'simulation' : 'connecting');
  const [telemetry, setTelemetry] = useState<Telemetry>(initialTelemetry);
  const [history, setHistory] = useState<SensorSample[]>([]);
  const [logs, setLogs] = useState<ControlLog[]>([]);
  const [color, setColor] = useState<LampColor>('white');
  const [pending, setPending] = useState<Command | 'clear' | null>(null);
  const [simulating, setSimulating] = useState(false);
  const simulator = useRef<Simulator | null>(null);
  const busy = useRef(false);

  const refreshStatus = useCallback(async () => {
    const data = await getJson<{ online: boolean; telemetry?: Telemetry }>('/status');
    if (simulator.current) return;
    setLink(data?.online ? 'online' : 'offline');
    if (data?.telemetry) setTelemetry(data.telemetry);
  }, []);

  const refreshRecords = useCallback(async () => {
    const [samples, entries] = await Promise.all([
      getJson<SensorSample[]>('/sensors/history?limit=24'),
      getJson<ControlLog[]>('/logs')
    ]);
    if (simulator.current) return;
    if (samples) setHistory(samples);
    if (entries) setLogs(entries);
  }, []);

  useEffect(() => {
    if (simulating || IS_DEMO) return;
    const first = setTimeout(() => {
      void refreshStatus();
      void refreshRecords();
    }, 0);
    const fast = setInterval(refreshStatus, 2000);
    const slow = setInterval(refreshRecords, 5000);
    return () => {
      clearTimeout(first);
      clearInterval(fast);
      clearInterval(slow);
    };
  }, [simulating, refreshStatus, refreshRecords]);

  const startSimulation = useCallback(() => {
    if (simulator.current) return;
    const show = (snapshot: SimulatorSnapshot) => {
      setTelemetry(snapshot.telemetry);
      setHistory(snapshot.history);
      setLogs(snapshot.logs);
    };
    simulator.current = new Simulator(show);
    setColor('white');
    setSimulating(true);
    setLink('simulation');
  }, []);

  const stopSimulation = useCallback(() => {
    simulator.current?.dispose();
    simulator.current = null;
    setTelemetry(initialTelemetry);
    setHistory([]);
    setLogs([]);
    setColor('white');
    setLink('connecting');
    setSimulating(false);
  }, []);

  useEffect(() => () => simulator.current?.dispose(), []);

  // Buka dengan ?simulasi=1 untuk langsung mencoba tanpa perangkat
  useEffect(() => {
    if (!IS_DEMO && !new URLSearchParams(window.location.search).has('simulasi')) return;
    const timer = setTimeout(startSimulation, 0);
    return () => clearTimeout(timer);
  }, [startSimulation]);

  const send = useCallback(
    async (device: string, action: Command): Promise<CommandResult | null> => {
      if (busy.current) return null;
      busy.current = true;
      setPending(action);
      try {
        let result: CommandResult;
        if (simulator.current) {
          result = simulator.current.send(action);
        } else {
          const response = await fetch(`${API_URL}/control`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ device, action })
          });
          result = (await response.json()) as CommandResult;
          await Promise.all([refreshStatus(), refreshRecords()]);
        }
        if (result.success && isLampColor(action)) setColor(action);
        return result;
      } catch {
        return { success: false, message: 'Server tidak bisa dihubungi. Pastikan backend sudah berjalan.' };
      } finally {
        busy.current = false;
        setPending(null);
      }
    },
    [refreshStatus, refreshRecords]
  );

  const clearLogs = useCallback(async (): Promise<CommandResult> => {
    if (simulator.current) {
      simulator.current.clearLogs();
      return { success: true, message: 'Riwayat dihapus.' };
    }
    setPending('clear');
    try {
      const response = await fetch(`${API_URL}/logs`, { method: 'DELETE' });
      const result = (await response.json()) as CommandResult;
      if (result.success) setLogs([]);
      return result;
    } catch {
      return { success: false, message: 'Server tidak bisa dihubungi. Riwayat belum dihapus.' };
    } finally {
      setPending(null);
    }
  }, []);

  const setLight = useCallback((brightness: number) => simulator.current?.setLight(brightness), []);
  const recordLight = useCallback(() => simulator.current?.recordLight(), []);
  const triggerMotion = useCallback(() => simulator.current?.triggerMotion(), []);

  return {
    link,
    telemetry,
    history,
    logs,
    color,
    pending,
    send,
    clearLogs,
    startSimulation,
    stopSimulation,
    setLight,
    recordLight,
    triggerMotion
  };
}
