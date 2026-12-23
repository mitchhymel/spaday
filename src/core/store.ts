// Small per-device save. Every read has a fallback, because storage can be missing or blocked.
const PRE = 'spaday.';
export const load = <T>(key: string, fallback: T): T => {
  try { const v = localStorage.getItem(PRE + key); return v === null ? fallback : JSON.parse(v); }
  catch { return fallback; }
};
export const save = (key: string, value: unknown) => {
  try { localStorage.setItem(PRE + key, JSON.stringify(value)); } catch { /* play on without saving */ }
};
export const settings = Object.assign({ sound: true, buzz: true, symbols: false }, load<Partial<Record<'sound' | 'buzz' | 'symbols', boolean>>>('settings', {}));
export const setSetting = (key: keyof typeof settings, value: boolean) => { settings[key] = value; save('settings', settings); };
export const calm = matchMedia('(prefers-reduced-motion: reduce)');
