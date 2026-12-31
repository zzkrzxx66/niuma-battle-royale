import * as bridge from './bridge.js';

const reduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
export const preferences = { music: .65, effects: .85, muted: false, shake: !reduced, flash: !reduced, numbers: true, large: false };
try {
  const saved = JSON.parse(localStorage.getItem('niuma_preferences'));
  for (const key of Object.keys(preferences)) {
    if (typeof saved?.[key] === typeof preferences[key]) preferences[key] = saved[key];
  }
} catch {}
function applySize() {
  if (typeof document !== 'undefined') document.documentElement.classList.toggle('large-type', preferences.large);
}
applySize();
export function setPreference(key, value) {
  preferences[key] = value;
  try { localStorage.setItem('niuma_preferences', JSON.stringify(preferences)); } catch {}
  applySize();
  bridge.emit('settings');
  bridge.notify();
}
