import React from 'react';

export function PrintAppBrandLogo({
  size = 32,
  className = '',
}: {
  size?: number;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="Print App layCO"
    >
      <defs>
        <linearGradient id="laycoBrandGrad" x1="0" y1="0" x2="40" y2="40" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#6D28D9" />
          <stop offset="100%" stopColor="#8B5CF6" />
        </linearGradient>
      </defs>
      <rect width="40" height="40" rx="11" fill="url(#laycoBrandGrad)" />
      {/* Top paper feed */}
      <rect x="13" y="7" width="14" height="8" rx="1.8" fill="#EDE9FE" />
      {/* Printer body */}
      <rect x="7" y="13.5" width="26" height="12.5" rx="3.2" fill="#FFFFFF" />
      <circle cx="28.5" cy="17.5" r="1.4" fill="#6D28D9" />
      {/* Printed page emerging */}
      <rect x="12" y="21" width="16" height="11.5" rx="1.8" fill="#F5F3FF" stroke="#6D28D9" strokeWidth="1.5" />
      <path d="M15.5 25.5h9M15.5 28.5h6" stroke="#7C3AED" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  );
}

export function HeroPrinterIllustration({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 260 200"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="heroBodyGrad" x1="55" y1="68" x2="220" y2="155" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#3B3363" />
          <stop offset="100%" stopColor="#1E1B3A" />
        </linearGradient>
        <linearGradient id="heroTopSheet" x1="110" y1="20" x2="180" y2="85" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#DDD6FE" />
        </linearGradient>
        <linearGradient id="heroOutSheet" x1="70" y1="115" x2="165" y2="185" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F5F3FF" />
          <stop offset="100%" stopColor="#EDE9FE" />
        </linearGradient>
        <linearGradient id="heroAccentGrad" x1="65" y1="130" x2="138" y2="178" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#6D28D9" />
          <stop offset="100%" stopColor="#8B5CF6" />
        </linearGradient>
      </defs>

      {/* Soft lavender glow */}
      <ellipse cx="140" cy="168" rx="95" ry="18" fill="#C4B5FD" fillOpacity="0.35" />

      {/* Sparkles */}
      <path d="M38 66l2.8-6.2L47 57l-6.2-2.8L38 48l-2.8 6.2L29 57l6.2 2.8L38 66z" fill="#8B5CF6" fillOpacity="0.65" />
      <path d="M226 42l2.2-4.8L233 35l-4.8-2.2L226 28l-2.2 4.8L219 35l4.8 2.2L226 42z" fill="#7C3AED" fillOpacity="0.7" />
      <circle cx="225" cy="112" r="3.5" fill="#A78BFA" fillOpacity="0.7" />
      <path d="M52 110l-7-9M44 118l-8-4" stroke="#7C3AED" strokeWidth="2.4" strokeLinecap="round" opacity="0.65" />

      {/* Input paper sheet */}
      <path
        d="M114 26L178 16C181 15.5 184 17.5 184.5 20.5L193 74L122 86L110.5 31C110 28.5 111.5 26.4 114 26Z"
        fill="url(#heroTopSheet)"
        stroke="#C4B5FD"
        strokeWidth="1.5"
      />
      <path d="M126 40l42-6.5M129 51l34-5.2M132 62l24-3.8" stroke="#A78BFA" strokeWidth="2.2" strokeLinecap="round" opacity="0.65" />

      {/* Printer back tray */}
      <path d="M98 72L198 56L215 74L105 92L98 72Z" fill="#4C1D95" />

      {/* Printer main chassis */}
      <rect x="64" y="72" width="154" height="72" rx="16" transform="rotate(-5 64 72)" fill="url(#heroBodyGrad)" />
      {/* Top glossy band */}
      <path d="M72 86L214 73C218 72.7 221 75.5 221 79.5V90L72 103V86Z" fill="#433875" opacity="0.85" />
      {/* Control LEDs */}
      <circle cx="198" cy="87" r="3.4" fill="#A78BFA" />
      <circle cx="185" cy="88.5" r="2.6" fill="#34D399" />
      <rect x="86" y="96" width="112" height="10" rx="4" transform="rotate(-5 86 96)" fill="#17142C" />

      {/* Emerging printed sheet */}
      <path
        d="M92 108L164 102L144 178C143 181 140 183 137 183H56C52.5 183 50 179.5 51.2 176.2L92 108Z"
        fill="url(#heroOutSheet)"
        stroke="#C4B5FD"
        strokeWidth="1.8"
      />
      {/* Mountain / photo artwork on printed sheet */}
      <rect x="74" y="122" width="56" height="40" rx="5" transform="skewX(-11)" fill="url(#heroAccentGrad)" opacity="0.92" />
      <path d="M68 156L84 139L96 150L106 142L120 156H68Z" fill="#DDD6FE" />
      <circle cx="109" cy="133" r="4" fill="#FFFFFF" />
    </svg>
  );
}

export function LaycoCrownBadge({ className = '' }: { className?: string }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EDE9FE] dark:bg-violet-950/70 text-[#5B21B6] dark:text-violet-200 border border-[#DDD6FE] dark:border-violet-800/70 text-xs font-semibold tracking-tight ${className}`}
    >
      <svg className="w-3.5 h-3.5 text-[#6D28D9] dark:text-violet-300" viewBox="0 0 24 24" fill="currentColor">
        <path d="M3 18h18v2H3v-2zm0-2l2-9 4.5 4L12 5l2.5 6L19 7l2 9H3z" />
      </svg>
      <span>layCO</span>
    </span>
  );
}
