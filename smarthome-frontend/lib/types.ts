export interface Telemetry {
  ldr: number;
  dark: boolean;
  motion: boolean;
  auto: boolean;
  lamp: boolean;
  relay: boolean;
  security: boolean;
  alarm: boolean;
  uptime: number;
  lastUpdated: number | null;
}

export interface SensorSample {
  id: number;
  ldr_raw: number;
  lux: number;
  pir_status: number;
  created_at: string;
}

export interface ControlLog {
  id: number;
  device: string;
  action: string;
  source: string;
  response: string;
  created_at: string;
}

export interface CommandResult {
  success: boolean;
  message: string;
}

export type LampColor = 'white' | 'red' | 'green' | 'blue';

export type Command =
  | 'auto'
  | 'manual'
  | 'lamp_on'
  | 'lamp_off'
  | 'security_on'
  | 'security_off'
  | 'alarm_on'
  | 'alarm_off'
  | LampColor;

/** Ambang histeresis yang sama dengan firmware ESP32 (SmartHome_IoT/src/main.cpp). */
export const ADC_MAX = 4095;
export const DARK_AT = 2500;
export const BRIGHT_AT = 1800;

export const LAMP_COLORS: Record<LampColor, { label: string; light: string }> = {
  white: { label: 'Putih', light: '#ffd9a0' },
  red: { label: 'Merah', light: '#ff4a3d' },
  green: { label: 'Hijau', light: '#3ff08a' },
  blue: { label: 'Biru', light: '#4a7dff' }
};

export const isLampColor = (value: string): value is LampColor => value in LAMP_COLORS;

/** ADC tinggi berarti gelap, jadi dibalik supaya 100% = paling terang. */
export const brightnessOf = (ldr: number) => Math.min(Math.max(1 - ldr / ADC_MAX, 0), 1);

export const initialTelemetry: Telemetry = {
  ldr: 0,
  dark: false,
  motion: false,
  auto: true,
  lamp: false,
  relay: false,
  security: true,
  alarm: false,
  uptime: 0,
  lastUpdated: null
};
