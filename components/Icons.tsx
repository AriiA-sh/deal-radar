type IconProps = { className?: string };

const base = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  viewBox: "0 0 24 24",
};

export function RadarIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 5a7 7 0 0 1 7 7" />
      <path d="M12 2a10 10 0 0 1 10 10" />
      <path d="M5 12a7 7 0 0 1 7-7" opacity="0.6" />
      <path d="M2 12a10 10 0 0 1 10-10" opacity="0.35" />
      <circle cx="12" cy="12" r="9" opacity="0.35" />
    </svg>
  );
}

export function TodayIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3.5 2" />
    </svg>
  );
}

export function CustomersIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <circle cx="9" cy="8" r="3.5" />
      <path d="M2.5 20a6.5 6.5 0 0 1 13 0" />
      <path d="M16 5.5a3.5 3.5 0 0 1 0 6.6" />
      <path d="M17.5 14.4a6.5 6.5 0 0 1 4 5.6" />
    </svg>
  );
}

export function PropertiesIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M3 11 12 4l9 7" />
      <path d="M5 9.5V20h14V9.5" />
      <path d="M9.5 20v-6h5v6" />
    </svg>
  );
}

export function SettingsIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.7 1.7 0 0 0 .34 1.87l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.7 1.7 0 0 0-1.87-.34 1.7 1.7 0 0 0-1.03 1.56V21a2 2 0 1 1-4 0v-.09a1.7 1.7 0 0 0-1.11-1.56 1.7 1.7 0 0 0-1.87.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.7 1.7 0 0 0 .34-1.87 1.7 1.7 0 0 0-1.56-1.03H3a2 2 0 1 1 0-4h.09A1.7 1.7 0 0 0 4.65 9a1.7 1.7 0 0 0-.34-1.87l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.7 1.7 0 0 0 1.87.34h.08A1.7 1.7 0 0 0 10.12 3V2.9a2 2 0 1 1 4 0V3a1.7 1.7 0 0 0 1.03 1.51 1.7 1.7 0 0 0 1.87-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.7 1.7 0 0 0-.34 1.87v.08a1.7 1.7 0 0 0 1.56 1.03H21a2 2 0 1 1 0 4h-.09a1.7 1.7 0 0 0-1.51 1.06Z" />
    </svg>
  );
}

export function LogoutIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <path d="m16 17 5-5-5-5" />
      <path d="M21 12H9" />
    </svg>
  );
}

export function PlusIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M12 5v14" />
      <path d="M5 12h14" />
    </svg>
  );
}

export function ArrowBackIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M19 12H5" />
      <path d="m11 18-6-6 6-6" />
    </svg>
  );
}

export function ChevronLeftIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="m14 6-6 6 6 6" />
    </svg>
  );
}

export function CopyIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <rect x="9" y="9" width="12" height="12" rx="2" />
      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
    </svg>
  );
}

export function FlameIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M12 21c4.2 0 7-2.7 7-6.5 0-2.4-1.3-4.1-2.7-5.6-1-1-1.8-2.1-2.2-3.7-1.8 1.3-3 2.8-3.5 4.6-.7-.5-1.2-1.2-1.5-1.9C7.6 9.9 5 12.2 5 14.7 5 18.3 7.8 21 12 21Z" />
      <path
        d="M12 20.6c-1.5 0-2.6-1.1-2.6-2.5 0-1.4.9-2.3 2.2-3.8 1.1 1.4 2.4 2.3 2.4 3.7 0 1.4-.9 2.6-2 2.6Z"
        fill="currentColor"
        fillOpacity="0.22"
        stroke="none"
      />
    </svg>
  );
}

export function SnowflakeIcon({ className }: IconProps) {
  const arm = (
    <>
      <path d="M12 3.2v17.6" />
      <path d="M9.5 5.4 12 7.9l2.5-2.5" />
      <path d="M9.5 18.6 12 16.1l2.5 2.5" />
    </>
  );
  return (
    <svg {...base} className={className}>
      <g>{arm}</g>
      <g transform="rotate(60 12 12)">{arm}</g>
      <g transform="rotate(120 12 12)">{arm}</g>
    </svg>
  );
}

export function AlertIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M12 3 2.5 19h19L12 3Z" />
      <path d="M12 10v4" />
      <path d="M12 17.5v.01" />
    </svg>
  );
}

export function ClockIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <circle cx="12" cy="12.4" r="8.2" />
      <path d="M12 7.9v4.5l3.1 1.9" />
      <path d="M7.4 2.9 5.2 4.9" />
      <path d="M16.6 2.9 18.8 4.9" />
    </svg>
  );
}

export function ChatIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M20.6 11.4c0 4.2-3.9 7.6-8.6 7.6-1 0-2-.2-2.9-.5L4.2 20l1.3-4.1a7.3 7.3 0 0 1-1.7-4.5c0-4.2 3.8-7.6 8.2-7.6s8.6 3.4 8.6 7.6Z" />
      <path d="M12 7.6v4.7" />
      <circle cx="12" cy="15" r="0.85" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function HomeIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M3.2 11.2 12 4.1l8.8 7.1" />
      <path d="M5.6 9.6v9.7a1 1 0 0 0 1 1h10.8a1 1 0 0 0 1-1V9.6" />
      <path
        d="M9.9 20.3v-5.1h4.2v5.1"
        fill="currentColor"
        fillOpacity="0.22"
      />
    </svg>
  );
}

export function ArrowRightIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M4.5 12h14.5" />
      <path d="m13.2 6.2 5.8 5.8-5.8 5.8" />
    </svg>
  );
}

export function SparkleIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3Z" />
      <path d="M19 3v4" opacity="0.6" />
      <path d="M21 5h-4" opacity="0.6" />
    </svg>
  );
}

export function CheckIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="m4 12.5 5 5L20 6.5" />
    </svg>
  );
}