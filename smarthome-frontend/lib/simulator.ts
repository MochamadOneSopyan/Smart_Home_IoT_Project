import {
  ADC_MAX,
  BRIGHT_AT,
  DARK_AT,
  initialTelemetry,
  isLampColor,
  type Command,
  type CommandResult,
  type ControlLog,
  type SensorSample,
  type Telemetry
} from './types';

const ALARM_MS = 5000;
const MOTION_MS = 3500;
const MAX_SAMPLES = 24;

export interface SimulatorSnapshot {
  telemetry: Telemetry;
  history: SensorSample[];
  logs: ControlLog[];
}

/** ESP32 tiruan di browser: aturannya meniru firmware, tanpa backend, MQTT, atau MySQL. */
export class Simulator {
  private telemetry: Telemetry = { ...initialTelemetry, ldr: 700, lastUpdated: Date.now() };
  private history: SensorSample[] = [];
  private logs: ControlLog[] = [];
  private nextId = 1;
  private startedAt = Date.now();
  private timers = new Map<'alarm' | 'motion', ReturnType<typeof setTimeout>>();
  private ticker: ReturnType<typeof setInterval>;

  constructor(private onChange: (snapshot: SimulatorSnapshot) => void) {
    const now = Date.now();
    for (let i = MAX_SAMPLES - 1; i > 0; i -= 1) {
      const wave = 1500 + Math.cos(i / 3.4) * -900 + Math.sin(i * 1.7) * 90;
      this.sample(Math.round(wave), now - i * 10_000);
    }
    this.sample(this.telemetry.ldr, now);
    this.ticker = setInterval(() => {
      this.telemetry.uptime = Math.floor((Date.now() - this.startedAt) / 1000);
      if (this.telemetry.uptime % 10 === 0) this.sample(this.telemetry.ldr, Date.now());
      this.emit();
    }, 1000);
    this.emit();
  }

  setLight(brightness: number) {
    const state = this.telemetry;
    state.ldr = Math.round((1 - brightness) * ADC_MAX);
    if (state.ldr >= DARK_AT) state.dark = true;
    else if (state.ldr <= BRIGHT_AT) state.dark = false;
    if (state.auto) this.setLamp(state.dark);
    this.emit();
  }

  recordLight() {
    this.sample(this.telemetry.ldr, Date.now());
    this.emit();
  }

  triggerMotion() {
    const state = this.telemetry;
    if (state.security && !state.motion) {
      this.startAlarm();
      this.log('buzzer', 'Alarm keamanan aktif', 'Simulasi sensor gerak', 'Peringatan');
    }
    state.motion = true;
    this.after('motion', MOTION_MS, () => {
      state.motion = false;
    });
    this.emit();
  }

  send(command: Command): CommandResult {
    const state = this.telemetry;
    if (state.auto && (command === 'lamp_on' || command === 'lamp_off' || isLampColor(command))) {
      return { success: false, message: 'Lampu sedang diatur otomatis. Pilih Manual dulu.' };
    }
    if (command === 'auto' || command === 'manual') {
      state.auto = command === 'auto';
      if (state.auto) this.setLamp(state.dark);
    } else if (command === 'lamp_on' || command === 'lamp_off') {
      this.setLamp(command === 'lamp_on');
    } else if (command === 'security_on' || command === 'security_off') {
      state.security = command === 'security_on';
      if (!state.security) state.alarm = false;
      else if (state.motion) this.startAlarm();
    } else if (command === 'alarm_on') {
      this.startAlarm();
    } else if (command === 'alarm_off') {
      state.alarm = false;
    }
    this.log('simulasi', `Perintah: ${command}`, 'Simulasi', 'Terkonfirmasi');
    this.emit();
    return { success: true, message: '' };
  }

  clearLogs() {
    this.logs = [];
    this.emit();
  }

  dispose() {
    clearInterval(this.ticker);
    this.timers.forEach((timer) => clearTimeout(timer));
  }

  private setLamp(on: boolean) {
    this.telemetry.lamp = on;
    this.telemetry.relay = on;
  }

  private startAlarm() {
    this.telemetry.alarm = true;
    this.after('alarm', ALARM_MS, () => {
      this.telemetry.alarm = false;
    });
  }

  private after(name: 'alarm' | 'motion', delay: number, run: () => void) {
    clearTimeout(this.timers.get(name));
    this.timers.set(
      name,
      setTimeout(() => {
        run();
        this.emit();
      }, delay)
    );
  }

  private sample(ldr: number, at: number) {
    this.history = [
      ...this.history,
      {
        id: this.nextId,
        ldr_raw: ldr,
        lux: (ADC_MAX - ldr) * 0.25,
        pir_status: this.telemetry.motion ? 1 : 0,
        created_at: new Date(at).toISOString()
      }
    ].slice(-MAX_SAMPLES);
    this.nextId += 1;
  }

  private log(device: string, action: string, source: string, response: string) {
    const entry = { id: this.nextId, device, action, source, response, created_at: new Date().toISOString() };
    this.logs = [entry, ...this.logs].slice(0, 100);
    this.nextId += 1;
  }

  private emit() {
    this.telemetry.lastUpdated = Date.now();
    this.onChange({ telemetry: { ...this.telemetry }, history: this.history, logs: this.logs });
  }
}
