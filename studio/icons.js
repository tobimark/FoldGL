const paths = {
  book: '<path d="M12 6C8.5 3.8 5 4 2 4.3v14c3-.5 7-.3 10 1.7 3-2 7-2.2 10-1.7v-14C19 4 15.5 3.8 12 6v14"/>',
  code: '<path d="m6.5 6-5 6 5 6M17.5 6l5 6-5 6M14 3l-4 18"/>',
  share:
    '<path d="M12 15V2.5m-4.5 4.6L12 2.5l4.5 4.6M5 10H4a1 1 0 0 0-1 1v8a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-8a1 1 0 0 0-1-1h-1"/>',
  left: '<path d="m14.5 5.5-6.5 6.5 6.5 6.5"/>',
  right: '<path d="m9.5 5.5 6.5 6.5-6.5 6.5"/>',
  reset: '<path d="M3 4v6h6M3 10a9 9 0 1 1 2.6 8.5"/>',
  pause: '<path fill="currentColor" stroke="none" d="M6 4h4v16H6zm8 0h4v16h-4z"/>',
  play: '<path fill="currentColor" stroke="none" d="M6 4a1 1 0 0 1 1.5-.85l13 8a1 1 0 0 1 0 1.7l-13 8A1 1 0 0 1 6 20z"/>',
  tune: '<path d="M3 7h3m5 0h10M3 17h10m5 0h3"/><circle cx="8.5" cy="7" r="2.5"/><circle cx="15.5" cy="17" r="2.5"/>',
  camera:
    '<path d="m7 6 1.8-3h6.4L17 6h3a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2z"/><circle cx="12" cy="13" r="4"/>',
  full: '<path d="M3 9V4a1 1 0 0 1 1-1h5m6 0h5a1 1 0 0 1 1 1v5M3 15v5a1 1 0 0 0 1 1h5m6 0h5a1 1 0 0 0 1-1v-5"/>',
  shrink: '<path d="M3 9h6V3m6 0v6h6M3 15h6v6m6 0v-6h6"/>',
  orbit:
    '<ellipse cx="12" cy="12" rx="11" ry="4.3" transform="rotate(-27 12 12)"/><circle cx="12" cy="12" r="7.5"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
  copy: '<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 5V4a1 1 0 0 0-1-1H5a2 2 0 0 0-2 2v10a1 1 0 0 0 1 1h1"/>',
  down: '<path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/>',
  link: '<path d="m10 14 4-4M7 10l-3 3a5 5 0 1 0 7 7l3-3M10 7l3-3a5 5 0 1 1 7 7l-3 3"/>',
  star: '<path d="M10 4q0 9 8 9-8 0-8 8 0-8-8-8 8 0 8-9zM18 2v6m-3-3h6"/>'
}
export const icon = (name) =>
  '<i aria-hidden="true"><svg viewBox="0 0 24 24">' + paths[name] + '</svg></i>'
export function init() {
  for (const el of document.querySelectorAll('i[data-icon]')) el.outerHTML = icon(el.dataset.icon)
}
