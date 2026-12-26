import type { Ref } from 'react';
import { LAMP_COLORS, isLampColor, type Command, type LampColor, type Telemetry } from '@/lib/types';

interface SwitchPlateProps {
  ref: Ref<HTMLElement>;
  telemetry: Telemetry;
  color: LampColor;
  disabled: boolean;
  onCommand: (device: string, action: Command) => void;
  onBlockedLamp: () => void;
}

interface RockerProps {
  label: string;
  detail: string;
  on: boolean;
  disabled: boolean;
  locked?: boolean;
  onToggle: () => void;
}

function Rocker({ label, detail, on, disabled, locked = false, onToggle }: RockerProps) {
  return (
    <div className="gang">
      <button
        type="button"
        role="switch"
        aria-checked={on}
        aria-label={label}
        aria-disabled={locked || undefined}
        className="rocker"
        disabled={disabled}
        onClick={onToggle}
      >
        <span className="rocker-cap">
          <i className="rocker-led" />
        </span>
      </button>
      <strong>{label}</strong>
      <span>{detail}</span>
    </div>
  );
}

/** Panel kendali berbentuk saklar dinding. */
export function SwitchPlate({ ref, telemetry, color, disabled, onCommand, onBlockedLamp }: SwitchPlateProps) {
  const { auto, lamp, security, alarm } = telemetry;

  return (
    <aside ref={ref} className="plate" aria-label="Saklar rumah">
      <div className="gangs">
        <Rocker
          label="Lampu"
          detail={lamp ? 'Menyala' : 'Mati'}
          on={lamp}
          disabled={disabled}
          locked={auto}
          onToggle={() => (auto ? onBlockedLamp() : onCommand('lamp', lamp ? 'lamp_off' : 'lamp_on'))}
        />
        <Rocker
          label="Keamanan"
          detail={security ? 'Berjaga' : 'Tidak aktif'}
          on={security}
          disabled={disabled}
          onToggle={() => onCommand('security', security ? 'security_off' : 'security_on')}
        />
      </div>

      <div className="plate-row">
        <span id="mode-label">Lampu diatur</span>
        <div className="segmented" role="group" aria-labelledby="mode-label">
          <button type="button" aria-pressed={auto} disabled={disabled} onClick={() => onCommand('mode', 'auto')}>
            Otomatis
          </button>
          <button type="button" aria-pressed={!auto} disabled={disabled} onClick={() => onCommand('mode', 'manual')}>
            Manual
          </button>
        </div>
      </div>

      <div className="plate-row">
        <span id="color-label">Warna lampu</span>
        <div className="colors" role="group" aria-labelledby="color-label">
          {Object.entries(LAMP_COLORS).map(([key, { label, light }]) => (
            <button
              key={key}
              type="button"
              aria-label={label}
              aria-pressed={color === key}
              disabled={disabled || auto}
              title={auto ? 'Pilih Manual untuk mengganti warna' : label}
              style={{ '--swatch': light } as React.CSSProperties}
              onClick={() => isLampColor(key) && onCommand('rgb', key)}
            />
          ))}
        </div>
      </div>

      <button
        type="button"
        className="alarm-button"
        data-ringing={alarm}
        disabled={disabled}
        onClick={() => onCommand('alarm', alarm ? 'alarm_off' : 'alarm_on')}
      >
        {alarm ? 'Hentikan alarm' : 'Uji alarm'}
      </button>
    </aside>
  );
}
