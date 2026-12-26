export const formatTime = (value: string | number | null) =>
  value ? new Date(value).toLocaleTimeString('id-ID', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' }) : 'belum ada';

export const formatDate = (value: string) =>
  new Date(value).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });

export const formatUptime = (seconds: number) => {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  if (hours > 0) return `${hours} jam ${minutes} menit`;
  if (minutes > 0) return `${minutes} menit ${seconds % 60} detik`;
  return `${seconds} detik`;
};

const ACTIONS: Record<string, string> = {
  auto: 'Lampu diatur otomatis',
  manual: 'Lampu diatur manual',
  lamp_on: 'Nyalakan lampu',
  lamp_off: 'Matikan lampu',
  security_on: 'Aktifkan keamanan',
  security_off: 'Matikan keamanan',
  alarm_on: 'Uji alarm',
  alarm_off: 'Hentikan alarm',
  red: 'Ganti warna ke merah',
  green: 'Ganti warna ke hijau',
  blue: 'Ganti warna ke biru',
  white: 'Ganti warna ke putih'
};

/** "Perintah: lamp_on" dari database menjadi kalimat yang mudah dibaca. */
export const describeAction = (action: string) => ACTIONS[action.replace(/^Perintah:\s*/, '')] ?? action;
