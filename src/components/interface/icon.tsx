import type { ReactNode } from 'react';

const icons = {
  chart: <><path d="M3 3v18h18M6 15l4-4 3 2 5-7"/><circle cx="18" cy="6" r="1"/></>,
  bell: <path d="M18 8a6 6 0 0 0-12 0c0 8-3 8-3 9h18c0-1-3-1-3-9Zm-8 12a2 2 0 0 0 4 0"/>,
  settings: <><path d="M3 6h18M3 12h18M3 18h18"/><path d="M7 4v4m10 2v4m-7 2v4"/></>,
  home: <path d="m3 11 9-8 9 8v9h-6v-6H9v6H3z"/>,
  running: <><circle cx="15" cy="4" r="2"/><path d="m12 9 4 4h4m-9-5-4 4H4m8-3-3 6 4 2-2 4m-2-6-4 5H2"/></>,
  compass: <><circle cx="12" cy="12" r="9"/><path d="m16 8-2.5 5.5L8 16l2.5-5.5z"/></>,
  orbit: <><circle cx="12" cy="12" r="4"/><ellipse cx="12" cy="12" rx="11" ry="5" transform="rotate(-32 12 12)"/></>,
  shield: <path d="M12 22s8-3 8-10V5l-8-3-8 3v7c0 7 8 10 8 10Zm-3-10 2 2 4-4"/>,
  help: <><circle cx="12" cy="12" r="9"/><path d="M9 9a3 3 0 1 1 4.7 2.5c-1 .6-1.7 1-1.7 2.5m0 3h.01"/></>,
  left: <path d="m15 6-6 6 6 6"/>,
  right: <path d="m9 6 6 6-6 6"/>,
  external: <><path d="M7 17 17 7M8 7h9v9"/></>,
  grid: <path d="M3 3h7v7H3zm11 0h7v7h-7zM3 14h7v7H3zm11 0h7v7h-7z"/>,
  list: <path d="M8 5h13M8 12h13M8 19h13M3 5h.01M3 12h.01M3 19h.01"/>,
  search: <><circle cx="10" cy="10" r="6"/><path d="m15 15 5 5"/></>,
  moon: <path d="M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11Z"/>,
  sun: <><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l2 2m10 10 2 2m0-14-2 2M7 17l-2 2"/></>,
  pillars: <path d="M3 21h18M3 3h3v15H3zm5 3h3v12H8zm5-3h3v15h-3zm5 5h3v10h-3z"/>,
  constellation: <><path d="m4 17 5-9 6 4 5-8"/><circle cx="4" cy="17" r="2"/><circle cx="9" cy="8" r="2"/><circle cx="15" cy="12" r="2"/><circle cx="20" cy="4" r="2"/></>,
  hexagram: <path d="M4 3h6m4 0h6M4 7h16M4 11h6m4 0h6M4 15h16M4 19h6m4 0h6M4 23h16"/>,
  elements: <><circle cx="12" cy="4" r="2"/><circle cx="20" cy="10" r="2"/><circle cx="17" cy="19" r="2"/><circle cx="7" cy="19" r="2"/><circle cx="4" cy="10" r="2"/><path d="m12 6 4 11m2-7-9 8M6 10h12M8 17l3-11m8 6-1 5M6 17l-2-5"/></>,
  paw: <><path d="M9 14c2-3 4-3 6 0l3 4c1 2-1 4-3 3l-3-1-3 1c-2 1-4-1-3-3z"/><ellipse cx="4.5" cy="10" rx="1.5" ry="2.5"/><ellipse cx="9" cy="6" rx="1.5" ry="2.5"/><ellipse cx="15" cy="6" rx="1.5" ry="2.5"/><ellipse cx="19.5" cy="10" rx="1.5" ry="2.5"/></>,
  cards: <><rect x="8" y="4" width="12" height="16" rx="2"/><path d="M16 20 6 22 2 7l6-2m6 3 3 4-3 4-3-4z"/></>,
  numbers: <path d="m10 3-3 18M17 3l-3 18M4 9h16M3 15h16"/>,
  palm: <path d="M8 13V6a1.5 1.5 0 0 1 3 0v5-7a1.5 1.5 0 0 1 3 0v7-6a1.5 1.5 0 0 1 3 0v7-3a1.5 1.5 0 0 1 3 0v6a7 7 0 0 1-7 7h-1a6 6 0 0 1-5-3l-4-5a1.6 1.6 0 0 1 2.5-2z"/>,
  portrait: <><path d="M8 3H4a1 1 0 0 0-1 1v4m13-5h4a1 1 0 0 1 1 1v4M3 16v4a1 1 0 0 0 1 1h4m13-5v4a1 1 0 0 1-1 1h-4"/><circle cx="12" cy="11" r="4"/><path d="M8 11h.01m8 0h.01m-6 6c1 .8 3 .8 4 0"/></>,
  blossom: <><path d="M12 10c-7-2-7-8-3-8 2 0 3 2 3 4 0-2 1-4 3-4 4 0 4 6-3 8Zm0 0c7-4 11 2 7 5-2 1-5-1-7-5Zm0 0c-7-4-11 2-7 5 2 1 5-1 7-5Zm0 0v12"/></>,
  coins: <><circle cx="9" cy="9" r="6"/><path d="M15 7a6 6 0 1 1-8 8m2-9 3 3-3 3-3-3z"/></>,
  cart: <path d="M2 3h3l4 13h10l3-9H6m4 13h.01m8 0h.01"/>,
  file: <path d="M5 3h10l4 4v14H5zM15 3v5h4m-11 4h8m-8 4h8"/>,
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
