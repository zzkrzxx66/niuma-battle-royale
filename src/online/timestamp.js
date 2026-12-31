export function touchLocalSave() {
  try {
    const previous = Date.parse(localStorage.getItem('niuma_local_updated_at')) || 0;
    localStorage.setItem('niuma_local_updated_at', new Date(Math.max(Date.now(), previous + 1)).toISOString());
  } catch {}
}
