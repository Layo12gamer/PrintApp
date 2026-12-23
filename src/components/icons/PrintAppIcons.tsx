import React, { useEffect, useState } from 'react';

export function PrintAppBrandLogo({
  size = 32,
  className = '',
}: {
  size?: number;
  className?: string;
}) {
  return (
    <img
      src="/assets/aistudio/AppIco_8f9019d8.jpeg"
      alt="Print App Logo"
      width={size}
      height={size}
      style={{ width: size, height: size }}
      className={`rounded-lg object-cover shadow-xs ${className}`}
    />
  );
}

export function HeroPrinterIllustration({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 260 200" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="heroBodyGrad" x1="55" y1="68" x2="220" y2="155" gradientUnits="userSpaceOnUse">
          <stop offset="0%" style={{ stopColor: 'color-mix(in srgb, var(--layco-accent) 32%, #242636)' }} />
          <stop offset="100%" stopColor="#14151F" />
        </linearGradient>
        <linearGradient id="heroTopSheet" x1="110" y1="20" x2="180" y2="85" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" style={{ stopColor: 'color-mix(in srgb, var(--layco-accent) 18%, #FFFFFF)' }} />
        </linearGradient>
        <linearGradient id="heroOutSheet" x1="70" y1="115" x2="165" y2="185" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" style={{ stopColor: 'color-mix(in srgb, var(--layco-accent) 12%, #FFFFFF)' }} />
        </linearGradient>
        <linearGradient id="heroAccentGrad" x1="65" y1="130" x2="138" y2="178" gradientUnits="userSpaceOnUse">
          <stop offset="0%" style={{ stopColor: 'var(--layco-accent)' }} />
          <stop offset="100%" style={{ stopColor: 'var(--layco-accent-2)' }} />
        </linearGradient>
      </defs>

      <ellipse cx="140" cy="170" rx="95" ry="16" style={{ fill: 'var(--layco-accent)' }} fillOpacity="0.18" />

      {/* Subtle geometric accents */}
      <circle cx="222" cy="48" r="5" style={{ fill: 'var(--layco-accent)' }} fillOpacity="0.45" />
      <circle cx="42" cy="64" r="3.5" style={{ fill: 'var(--layco-accent-2)' }} fillOpacity="0.5" />
      <path d="M52 110l-7-9M44 118l-8-4" style={{ stroke: 'var(--layco-accent)' }} strokeWidth="2.4" strokeLinecap="round" opacity="0.55" />

      {/* Input paper sheet */}
      <path
        d="M114 26L178 16C181 15.5 184 17.5 184.5 20.5L193 74L122 86L110.5 31C110 28.5 111.5 26.4 114 26Z"
        fill="url(#heroTopSheet)"
        stroke="rgba(148,163,184,0.45)"
        strokeWidth="1.5"
      />
      <path d="M126 40l42-6.5M129 51l34-5.2M132 62l24-3.8" style={{ stroke: 'var(--layco-accent)' }} strokeWidth="2.2" strokeLinecap="round" opacity="0.5" />

      {/* Printer back tray */}
      <path d="M98 72L198 56L215 74L105 92L98 72Z" style={{ fill: 'color-mix(in srgb, var(--layco-accent) 45%, #181822)' }} />

      {/* Printer main chassis */}
      <rect x="64" y="72" width="154" height="72" rx="16" transform="rotate(-5 64 72)" fill="url(#heroBodyGrad)" />
      <path d="M72 86L214 73C218 72.7 221 75.5 221 79.5V90L72 103V86Z" fill="rgba(255,255,255,0.08)" />
      <circle cx="198" cy="87" r="3.4" style={{ fill: 'var(--layco-accent-2)' }} />
      <circle cx="185" cy="88.5" r="2.6" fill="#34D399" />
      <rect x="86" y="96" width="112" height="10" rx="4" transform="rotate(-5 86 96)" fill="#0D0E14" />

      {/* Emerging printed sheet */}
      <path
        d="M92 108L164 102L144 178C143 181 140 183 137 183H56C52.5 183 50 179.5 51.2 176.2L92 108Z"
        fill="url(#heroOutSheet)"
        stroke="rgba(148,163,184,0.45)"
        strokeWidth="1.6"
      />
      <rect x="74" y="122" width="56" height="40" rx="5" transform="skewX(-11)" fill="url(#heroAccentGrad)" opacity="0.95" />
      <path d="M68 156L84 139L96 150L106 142L120 156H68Z" fill="rgba(255,255,255,0.82)" />
      <circle cx="109" cy="133" r="4" fill="#FFFFFF" />
    </svg>
  );
}

export function WidePrinterIllustration({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 260 200" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
      <ellipse cx="130" cy="172" rx="102" ry="15" style={{ fill: 'var(--layco-accent)' }} fillOpacity="0.16" />
      {/* Wide format stand legs */}
      <rect x="56" y="114" width="10" height="52" rx="4" fill="#232534" />
      <rect x="194" y="114" width="10" height="52" rx="4" fill="#232534" />
      <rect x="50" y="158" width="22" height="8" rx="4" fill="#14151E" />
      <rect x="188" y="158" width="22" height="8" rx="4" fill="#14151E" />
      {/* Paper roll bar */}
      <rect x="44" y="42" width="172" height="18" rx="9" fill="#E2E8F0" stroke="rgba(100,116,139,0.4)" strokeWidth="1.2" />
      <rect x="36" y="45" width="14" height="12" rx="4" style={{ fill: 'var(--layco-accent)' }} />
      <rect x="210" y="45" width="14" height="12" rx="4" style={{ fill: 'var(--layco-accent)' }} />
      {/* Chassis */}
      <rect x="30" y="60" width="200" height="58" rx="14" fill="#1A1B27" stroke="rgba(255,255,255,0.12)" strokeWidth="1.2" />
      <rect x="44" y="72" width="136" height="8" rx="4" style={{ fill: 'var(--layco-accent)' }} fillOpacity="0.28" />
      {/* Control panel */}
      <rect x="188" y="70" width="28" height="22" rx="5" fill="#0F1017" />
      <circle cx="196" cy="78" r="2.6" fill="#34D399" />
      <circle cx="206" cy="78" r="2.6" style={{ fill: 'var(--layco-accent-2)' }} />
      {/* Output wide poster */}
      <path d="M68 100H192L204 166H56L68 100Z" fill="#FFFFFF" stroke="rgba(148,163,184,0.45)" strokeWidth="1.5" />
      <rect x="78" y="112" width="50" height="40" rx="5" style={{ fill: 'var(--layco-accent)' }} fillOpacity="0.88" />
      <rect x="136" y="112" width="46" height="10" rx="3" fill="#CBD5E1" />
      <rect x="136" y="128" width="38" height="6" rx="3" fill="#E2E8F0" />
      <rect x="136" y="139" width="44" height="6" rx="3" style={{ fill: 'var(--layco-accent-2)' }} fillOpacity="0.55" />
    </svg>
  );
}

export function PhotoPrinterIllustration({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 260 200" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
      <ellipse cx="132" cy="172" rx="84" ry="15" style={{ fill: 'var(--layco-accent)' }} fillOpacity="0.18" />
      {/* Floating ID / Photo cards */}
      <g transform="rotate(-12 68 58)">
        <rect x="44" y="34" width="60" height="40" rx="7" fill="#FFFFFF" stroke="rgba(148,163,184,0.45)" strokeWidth="1.4" />
        <rect x="52" y="42" width="18" height="24" rx="3" style={{ fill: 'var(--layco-accent)' }} fillOpacity="0.8" />
        <rect x="76" y="44" width="22" height="5" rx="2.5" fill="#CBD5E1" />
        <rect x="76" y="54" width="16" height="4" rx="2" fill="#E2E8F0" />
      </g>
      {/* Compact photo printer */}
      <rect x="76" y="64" width="124" height="72" rx="18" fill="#181924" stroke="rgba(255,255,255,0.14)" strokeWidth="1.2" />
      <rect x="94" y="78" width="88" height="10" rx="5" fill="#0B0C12" />
      <circle cx="176" cy="108" r="4" style={{ fill: 'var(--layco-accent)' }} />
      <circle cx="162" cy="108" r="3" fill="#34D399" />
      {/* Printed glossy photo sheet */}
      <rect x="92" y="106" width="82" height="66" rx="8" fill="#FFFFFF" stroke="rgba(148,163,184,0.5)" strokeWidth="1.5" />
      <rect x="102" y="116" width="62" height="40" rx="5" style={{ fill: 'var(--layco-accent)' }} fillOpacity="0.92" />
      <circle cx="133" cy="132" r="9" fill="rgba(255,255,255,0.88)" />
      <path d="M112 156C116 146 150 146 154 156" fill="rgba(255,255,255,0.85)" />
    </svg>
  );
}

export function CvFolderIllustration({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 260 200" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
      <ellipse cx="132" cy="174" rx="88" ry="14" style={{ fill: 'var(--layco-accent)' }} fillOpacity="0.16" />
      {/* Back sheet */}
      <rect x="74" y="28" width="112" height="140" rx="10" transform="rotate(-7 74 28)" fill="#E2E8F0" stroke="rgba(148,163,184,0.5)" strokeWidth="1.2" />
      {/* Main CV sheet */}
      <rect x="86" y="24" width="116" height="146" rx="10" fill="#FFFFFF" stroke="rgba(148,163,184,0.5)" strokeWidth="1.4" />
      {/* Classic band accent */}
      <rect x="86" y="24" width="116" height="16" rx="6" style={{ fill: 'var(--layco-accent)' }} />
      <rect x="86" y="34" width="14" height="136" style={{ fill: 'var(--layco-accent)' }} fillOpacity="0.9" />
      {/* Content lines */}
      <rect x="114" y="54" width="68" height="9" rx="3" fill="#1E293B" />
      <rect x="114" y="70" width="52" height="5" rx="2.5" fill="#94A3B8" />
      <rect x="114" y="88" width="74" height="5" rx="2.5" fill="#CBD5E1" />
      <rect x="114" y="99" width="64" height="5" rx="2.5" fill="#E2E8F0" />
      <rect x="114" y="118" width="44" height="6" rx="2.5" style={{ fill: 'var(--layco-accent)' }} fillOpacity="0.65" />
      <rect x="114" y="130" width="72" height="5" rx="2.5" fill="#CBD5E1" />
      <rect x="114" y="141" width="58" height="5" rx="2.5" fill="#E2E8F0" />
      {/* Verified seal */}
      <circle cx="192" cy="144" r="18" style={{ fill: 'var(--layco-accent-2)' }} stroke="#FFFFFF" strokeWidth="3" />
      <path d="M184 144.5L189.5 150L200 139" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function LayoutDeskIllustration({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 260 200" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
      <ellipse cx="132" cy="174" rx="96" ry="14" style={{ fill: 'var(--layco-accent)' }} fillOpacity="0.16" />
      {/* Cutting mat / grid */}
      <rect x="40" y="42" width="180" height="118" rx="14" fill="#181924" stroke="rgba(255,255,255,0.12)" strokeWidth="1.2" />
      <path d="M70 42V160M100 42V160M130 42V160M160 42V160M190 42V160M40 72H220M40 102H220M40 132H220" stroke="rgba(255,255,255,0.06)" strokeWidth="1" />
      {/* Imposed 2x2 sheet */}
      <rect x="64" y="58" width="96" height="86" rx="6" fill="#FFFFFF" />
      <rect x="72" y="66" width="36" height="32" rx="4" style={{ fill: 'var(--layco-accent)' }} fillOpacity="0.88" />
      <rect x="114" y="66" width="38" height="32" rx="4" style={{ fill: 'var(--layco-accent-2)' }} fillOpacity="0.5" />
      <rect x="72" y="104" width="36" height="32" rx="4" fill="#E2E8F0" />
      <rect x="114" y="104" width="38" height="32" rx="4" style={{ fill: 'var(--layco-accent)' }} fillOpacity="0.28" />
      {/* Color swatch fan */}
      <rect x="174" y="62" width="28" height="80" rx="6" fill="#FFFFFF" />
      <rect x="179" y="68" width="18" height="14" rx="3" style={{ fill: 'var(--layco-accent)' }} />
      <rect x="179" y="86" width="18" height="14" rx="3" style={{ fill: 'var(--layco-accent-2)' }} />
      <rect x="179" y="104" width="18" height="14" rx="3" fill="#34D399" />
      <rect x="179" y="122" width="18" height="14" rx="3" fill="#334155" />
    </svg>
  );
}

const HUB_ILLUSTRATIONS = [
  { id: 'printer', label: 'Impresora Studio', Component: HeroPrinterIllustration },
  { id: 'wide', label: 'Gran formato', Component: WidePrinterIllustration },
  { id: 'photo', label: 'Foto e identidad', Component: PhotoPrinterIllustration },
  { id: 'cv', label: 'Currículum clásico', Component: CvFolderIllustration },
  { id: 'layout', label: 'Mesa de diseño', Component: LayoutDeskIllustration },
];

export function RotatingHubIllustration({ className = '' }: { className?: string }) {
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;
    const timer = window.setInterval(() => {
      setIdx((prev) => (prev + 1) % HUB_ILLUSTRATIONS.length);
    }, 6500);
    return () => window.clearInterval(timer);
  }, []);

  const current = HUB_ILLUSTRATIONS[idx];
  const ActiveSvg = current.Component;

  return (
    <div className={`flex flex-col items-center gap-2 shrink-0 ${className}`}>
      <button
        type="button"
        onClick={() => setIdx((prev) => (prev + 1) % HUB_ILLUSTRATIONS.length)}
        title="Haz clic para ver otra ilustración"
        className="w-56 sm:w-64 h-44 sm:h-48 flex items-center justify-center cursor-pointer transition-transform duration-300 hover:scale-[1.03] focus:outline-none"
      >
        <div key={current.id} className="w-full h-full flex items-center justify-center layco-reveal">
          <ActiveSvg className="w-full h-full object-contain" />
        </div>
      </button>
      <div className="flex items-center gap-1.5" aria-label="Cambiar ilustración">
        {HUB_ILLUSTRATIONS.map((item, i) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setIdx(i)}
            title={item.label}
            aria-label={item.label}
            className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
              i === idx ? 'w-5 opacity-100' : 'w-1.5 opacity-30 hover:opacity-65'
            }`}
            style={{ backgroundColor: 'var(--layco-accent)' }}
          />
        ))}
      </div>
    </div>
  );
}

export function CreateDocsMiniArt({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 44 36" fill="none" className={className} aria-hidden="true">
      <rect x="4" y="6" width="22" height="26" rx="4" transform="rotate(-6 4 6)" fill="currentColor" fillOpacity="0.14" />
      <rect x="14" y="4" width="24" height="28" rx="4" fill="#FFFFFF" stroke="currentColor" strokeWidth="1.5" strokeOpacity="0.5" />
      <rect x="19" y="10" width="14" height="3" rx="1.5" fill="currentColor" fillOpacity="0.7" />
      <rect x="19" y="16" width="10" height="2.5" rx="1.2" fill="currentColor" fillOpacity="0.35" />
      <rect x="19" y="21" width="12" height="2.5" rx="1.2" fill="currentColor" fillOpacity="0.25" />
    </svg>
  );
}

export function ImportTrayMiniArt({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 44 36" fill="none" className={className} aria-hidden="true">
      <path d="M8 22L12 29H32L36 22" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" strokeOpacity="0.65" />
      <path d="M22 6V20M22 20L16 14M22 20L28 14" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function LaycoCrownBadge({ className = '' }: { className?: string }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full layco-pill-active text-xs font-semibold tracking-tight ${className}`}
    >
      <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="currentColor">
        <path d="M3 18h18v2H3v-2zm0-2l2-9 4.5 4L12 5l2.5 6L19 7l2 9H3z" />
      </svg>
      <span>layCO</span>
    </span>
  );
}
