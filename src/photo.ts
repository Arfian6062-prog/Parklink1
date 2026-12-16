/** Foto kendaraan: gambar demo (SVG) dan pengecilan foto agar muat di localStorage. */
export function demoPhoto(plate: string | null): string {
  const text = (plate ?? '8 8B8B BB').toUpperCase().slice(0, 12).replace(/[&<>"']/g, '');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 200" width="320" height="200"><rect width="320" height="200" fill="#0A1224"/><path d="M0 160H320V200H0Z" fill="#16233F"/><rect x="74" y="42" width="172" height="112" rx="28" fill="#2A3A5E"/><rect x="98" y="54" width="124" height="34" rx="12" fill="#0E1830"/><rect x="86" y="98" width="30" height="13" rx="6" fill="#FF4D5E"/><rect x="204" y="98" width="30" height="13" rx="6" fill="#FF4D5E"/><rect x="92" y="148" width="30" height="26" rx="8" fill="#05080F"/><rect x="198" y="148" width="30" height="26" rx="8" fill="#05080F"/><g${plate ? '' : ' filter="url(#b)"'}><rect x="94" y="112" width="132" height="34" rx="5" fill="#111" stroke="#EAF1FF" stroke-width="2"/><text x="160" y="135" text-anchor="middle" fill="#fff" font-size="17" font-weight="700" font-family="monospace">${text}</text></g><defs><filter id="b"><feGaussianBlur stdDeviation="4"/></filter></defs></svg>`;
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}

export function shrink(source: CanvasImageSource, w: number, h: number): string {
  const width = Math.min(420, w);
  const c = document.createElement('canvas');
  c.width = width; c.height = Math.round(width * h / w);
  c.getContext('2d')!.drawImage(source, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', 0.7);
}
