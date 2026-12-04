import type { ReactNode } from 'react';

const icons = {
  gift: <><rect x="3" y="8" width="18" height="4" rx="1"/><path d="M5 12v8h14v-8M12 8v12m0-12H8a2.5 2.5 0 1 1 2.1-3.8L12 8Zm0 0h4a2.5 2.5 0 1 0-2.1-3.8L12 8Z"/></>,
  shuffle: <path d="M3 5h2c5 0 8 14 14 14h2m-4-4 4 4-4 4M3 19h2c5 0 8-14 14-14h2m-4-4 4 4-4 4"/>,
  calendar: <><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18M7.5 14h.01m4.49 0h.01m4.49 0h.01M7.5 17.5h.01m4.49 0h.01m4.49 0h.01"/></>,
  wheel: <><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/></>,
  mail: <><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m4 7 8 6 8-6"/></>,
  cake: <path d="M3 21h18M5 21v-7a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v7M5 16c2 0 2 2 4 2s2-2 3-2 2 2 3 2 2-2 4-2M12 12V8m-4 4V8m8 4V8M8 4h.01M12 4h.01M16 4h.01"/>,
  canvas: <><rect x="3" y="3" width="18" height="18" rx="2"/><path d="m8 17 1-4 6-6 3 3-6 6-4 1Zm6-9 3 3"/></>,
  album: <><rect x="3" y="4" width="18" height="16" rx="2"/><path d="m4 17 5-5 4 4 3-3 4 4"/><circle cx="15" cy="9" r="1"/></>,
  music: <><path d="M9 18V5l11-2v13"/><ellipse cx="6" cy="18" rx="3" ry="2"/><ellipse cx="17" cy="16" rx="3" ry="2"/></>,
  video: <><rect x="3" y="4" width="18" height="16" rx="2"/><path d="m10 9 5 3-5 3z"/></>,
  box: <><rect x="3" y="5" width="18" height="15" rx="2"/><path d="M3 10h18m-11 4h4"/></>,
  write: <path d="M12 5H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7M10 14l1-4 7-7 3 3-7 7-4 1Z"/>,
  sent: <path d="m3 11 18-8-6 18-4-8-8-2Zm8 2 6-6"/>,
  payment: <><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18M7 15h4"/></>,
  bag: <><path d="M5 8h14l2 13H3L5 8Zm4 1V6a3 3 0 0 1 6 0v3"/></>,
  book: <path d="M12 21c-3-2-6-3-9-2V4c3-1 6 0 9 2 3-2 6-3 9-2v15c-3-1-6 0-9 2Zm0 0V6"/>,
  heart: <path d="M12 20 4 12a5 5 0 0 1 8-6 5 5 0 0 1 8 6l-8 8Z"/>,
  star: <path d="m12 3 2.7 5.7 6.3.7-4.7 4.4 1.3 6.2-5.6-3.1L6.4 20l1.3-6.2L3 9.4l6.3-.7L12 3Z"/>,
  qr: <path d="M3 3h6v6H3V3Zm12 0h6v6h-6V3ZM3 15h6v6H3v-6Zm12-1v3h3v4m3-7v3m-7 4h1m6 0h.01"/>,
  people: <><circle cx="9" cy="7" r="3"/><path d="M3 21v-3a6 6 0 0 1 12 0v3m2-17a3 3 0 0 1 0 6m1 4a5 5 0 0 1 3 4v3"/></>,
  game: <path d="M8 7h8a5 5 0 0 1 5 4l1 5a2 2 0 0 1-3 2l-3-3H8l-3 3a2 2 0 0 1-3-2l1-5a5 5 0 0 1 5-4Zm0 2v5m-2.5-2.5h5M15.5 11h.01m3 2h.01"/>,
} satisfies Record<string, ReactNode>;

export type InterfaceIconName = keyof typeof icons;

export function InterfaceIcon({ name }: { name: InterfaceIconName }) {
  return <svg className="interfaceIcon" width="24" height="24" viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"
    aria-hidden="true" focusable="false">{icons[name]}</svg>;
}
