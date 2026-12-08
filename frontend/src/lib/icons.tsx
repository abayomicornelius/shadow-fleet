const s = { display: "inline-block", verticalAlign: "middle" } as const;

function I({ children, size = 16, ...props }: { children: React.ReactNode; size?: number; className?: string; style?: React.CSSProperties }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ ...s, ...props.style }} className={props.className}>
      {children}
    </svg>
  );
}

export function IconShip({ size }: { size?: number }) {
  return <I size={size}><path d="M2 20l1.5-4h17L22 20" /><path d="M4 16V8a2 2 0 012-2h3l2-3 2 3h3a2 2 0 012 2v8" /><line x1="12" y1="6" x2="12" y2="13" /></I>;
}

export function IconCrosshair({ size }: { size?: number }) {
  return <I size={size}><circle cx="12" cy="12" r="8" /><line x1="12" y1="2" x2="12" y2="6" /><line x1="12" y1="18" x2="12" y2="22" /><line x1="2" y1="12" x2="6" y2="12" /><line x1="18" y1="12" x2="22" y2="12" /></I>;
}

export function IconRadar({ size }: { size?: number }) {
  return <I size={size}><circle cx="12" cy="12" r="10" /><path d="M12 2a10 10 0 010 20" opacity="0.3" /><line x1="12" y1="12" x2="12" y2="2" /><circle cx="12" cy="12" r="3" /></I>;
}

export function IconShield({ size }: { size?: number }) {
  return <I size={size}><path d="M12 2l8 4v6c0 5.25-3.5 9.74-8 11-4.5-1.26-8-5.75-8-11V6l8-4z" /></I>;
}

export function IconBolt({ size }: { size?: number }) {
  return <I size={size}><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" /></I>;
}

export function IconExplosion({ size }: { size?: number }) {
  return <I size={size}><polygon points="12 2 15 9 22 9 16.5 14 18.5 21 12 17 5.5 21 7.5 14 2 9 9 9" /></I>;
}

export function IconTarget({ size }: { size?: number }) {
  return <I size={size}><circle cx="12" cy="12" r="10" /><circle cx="12" cy="12" r="6" /><circle cx="12" cy="12" r="2" fill="currentColor" /></I>;
}

export function IconTrophy({ size }: { size?: number }) {
  return <I size={size}><path d="M6 9V3h12v6a6 6 0 01-12 0z" /><path d="M6 5H3v2a3 3 0 003 3" /><path d="M18 5h3v2a3 3 0 01-3 3" /><line x1="12" y1="15" x2="12" y2="19" /><path d="M8 19h8" /></I>;
}

export function IconSkull({ size }: { size?: number }) {
  return <I size={size}><circle cx="12" cy="10" r="8" /><circle cx="9" cy="9" r="1.5" fill="currentColor" /><circle cx="15" cy="9" r="1.5" fill="currentColor" /><path d="M9 18v-3h2v2h2v-2h2v3" /></I>;
}

export function IconAnchor({ size }: { size?: number }) {
  return <I size={size}><circle cx="12" cy="5" r="3" /><line x1="12" y1="8" x2="12" y2="22" /><path d="M5 12H2a10 10 0 0020 0h-3" /></I>;
}

export function IconCompass({ size }: { size?: number }) {
  return <I size={size}><circle cx="12" cy="12" r="10" /><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88" fill="currentColor" /></I>;
}

export function IconWave({ size }: { size?: number }) {
  return <I size={size}><path d="M2 12c2-3 4-3 6 0s4 3 6 0 4-3 6 0" /><path d="M2 18c2-3 4-3 6 0s4 3 6 0 4-3 6 0" opacity="0.4" /></I>;
}

export function IconLock({ size }: { size?: number }) {
  return <I size={size}><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V7a4 4 0 018 0v4" /></I>;
}

export function IconEye({ size }: { size?: number }) {
  return <I size={size}><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></I>;
}

export function IconDrone({ size }: { size?: number }) {
  return <I size={size}><rect x="4" y="10" width="16" height="4" rx="1" /><line x1="8" y1="10" x2="6" y2="6" /><line x1="16" y1="10" x2="18" y2="6" /><circle cx="6" cy="6" r="2" /><circle cx="18" cy="6" r="2" /><line x1="12" y1="14" x2="12" y2="20" /></I>;
}

export function IconBomb({ size }: { size?: number }) {
  return <I size={size}><circle cx="11" cy="14" r="7" /><path d="M14 7l3-3" /><path d="M16 3l2 2" /><line x1="11" y1="10" x2="11" y2="14" /><line x1="9" y1="12" x2="13" y2="12" /></I>;
}

export function IconPlane({ size }: { size?: number }) {
  return <I size={size}><path d="M22 2L11 13" /><path d="M22 2l-7 20-4-9-9-4z" /></I>;
}

export function IconFire({ size }: { size?: number }) {
  return <I size={size}><path d="M12 22c-4-2-7-6-7-10 0-3 2-6 4-7 0 3 1.5 5 3 5s3-2 3-5c2 1 4 4 4 7 0 4-3 8-7 10z" /></I>;
}

export function IconGift({ size }: { size?: number }) {
  return <I size={size}><rect x="3" y="10" width="18" height="12" rx="1" /><rect x="3" y="6" width="18" height="4" rx="1" /><line x1="12" y1="6" x2="12" y2="22" /><path d="M12 6a4 4 0 00-4-4c-2 0-3 2-1 4" /><path d="M12 6a4 4 0 014-4c2 0 3 2 1 4" /></I>;
}

export function IconChevronRight({ size }: { size?: number }) {
  return <I size={size}><polyline points="9 18 15 12 9 6" /></I>;
}

export function IconArrowUp({ size }: { size?: number }) {
  return <I size={size}><line x1="12" y1="19" x2="12" y2="5" /><polyline points="5 12 12 5 19 12" /></I>;
}

export function IconSettings({ size }: { size?: number }) {
  return <I size={size}><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 01-2.83 2.83l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z" /></I>;
}

export function IconBook({ size }: { size?: number }) {
  return <I size={size}><path d="M2 4h6a4 4 0 014 4v14a3 3 0 00-3-3H2z" /><path d="M22 4h-6a4 4 0 00-4 4v14a3 3 0 013-3h7z" /></I>;
}

export function IconChain({ size }: { size?: number }) {
  return <I size={size}><path d="M10 13a5 5 0 007.54.54l3-3a5 5 0 00-7.07-7.07l-1.72 1.71" /><path d="M14 11a5 5 0 00-7.54-.54l-3 3a5 5 0 007.07 7.07l1.71-1.71" /></I>;
}

export function IconRepair({ size }: { size?: number }) {
  return <I size={size}><path d="M14.7 6.3a1 1 0 000 1.4l1.6 1.6a1 1 0 001.4 0l3.77-3.77a6 6 0 01-7.94 7.94L6.73 20.2a2 2 0 01-2.83 0l-.1-.1a2 2 0 010-2.83l6.73-6.73A6 6 0 013.07 2.53l3.77 3.77z" /></I>;
}

export function IconClock({ size }: { size?: number }) {
  return <I size={size}><circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" /></I>;
}

export function IconSignal({ size }: { size?: number }) {
  return <I size={size}><path d="M2 20h.01" /><path d="M7 20v-4" /><path d="M12 20v-8" /><path d="M17 20V8" /><path d="M22 20V4" /></I>;
}
