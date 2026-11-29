function Icon({ children, className = "h-5 w-5", ...props }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
      {...props}
    >
      {children}
    </svg>
  );
}

export function ArrowUpRight({ className, ...props }) {
  return (
    <Icon className={className} {...props}>
      <path d="M7 17 17 7" />
      <path d="M7 7h10v10" />
    </Icon>
  );
}

export function ArrowDownLeft({ className, ...props }) {
  return (
    <Icon className={className} {...props}>
      <path d="M17 7 7 17" />
      <path d="M17 17H7V7" />
    </Icon>
  );
}

export function ArrowRight({ className, ...props }) {
  return (
    <Icon className={className} {...props}>
      <path d="M5 12h14" />
      <path d="m13 6 6 6-6 6" />
    </Icon>
  );
}

export function Copy({ className, ...props }) {
  return (
    <Icon className={className} {...props}>
      <rect x="9" y="9" width="11" height="11" rx="2" />
      <path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1" />
    </Icon>
  );
}

export function Check({ className, ...props }) {
  return (
    <Icon className={className} {...props}>
      <path d="m5 12 4.5 4.5L19 7" />
    </Icon>
  );
}

export function Plus({ className, ...props }) {
  return (
    <Icon className={className} {...props}>
      <path d="M12 5v14" />
      <path d="M5 12h14" />
    </Icon>
  );
}

export function Minus({ className, ...props }) {
  return (
    <Icon className={className} {...props}>
      <path d="M5 12h14" />
    </Icon>
  );
}

export function Refresh({ className, ...props }) {
  return (
    <Icon className={className} {...props}>
      <path d="M20 11a8 8 0 0 0-14.5-4.5L4 8" />
      <path d="M4 4v4h4" />
      <path d="M4 13a8 8 0 0 0 14.5 4.5L20 16" />
      <path d="M20 20v-4h-4" />
    </Icon>
  );
}

export function LinkIcon({ className, ...props }) {
  return (
    <Icon className={className} {...props}>
      <path d="M10 13a5 5 0 0 0 7.1 0l2.4-2.4a5 5 0 0 0-7.1-7.1L11 4.9" />
      <path d="M14 11a5 5 0 0 0-7.1 0l-2.4 2.4a5 5 0 0 0 7.1 7.1L13 19.1" />
    </Icon>
  );
}

export function Wallet({ className, ...props }) {
  return (
    <Icon className={className} {...props}>
      <path d="M20 8V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h14a1 1 0 0 0 1-1v-2" />
      <path d="M21 8H16a3 3 0 0 0 0 6h5V8Z" />
      <path d="M16.5 11h.01" />
    </Icon>
  );
}

export function Shield({ className, ...props }) {
  return (
    <Icon className={className} {...props}>
      <path d="M12 3 5 6v6c0 4.4 2.9 7.6 7 9 4.1-1.4 7-4.6 7-9V6l-7-3Z" />
      <path d="m9 12 2 2 4-4" />
    </Icon>
  );
}

export function Sparkles({ className, ...props }) {
  return (
    <Icon className={className} {...props}>
      <path d="m12 3 1.4 4.1L17.5 8.5l-4.1 1.4L12 14l-1.4-4.1L6.5 8.5l4.1-1.4L12 3Z" />
      <path d="m18.5 14 .8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8.8-2.2Z" />
    </Icon>
  );
}

export function Close({ className, ...props }) {
  return (
    <Icon className={className} {...props}>
      <path d="M6 6l12 12" />
      <path d="M18 6 6 18" />
    </Icon>
  );
}

export function ChevronDown({ className, ...props }) {
  return (
    <Icon className={className} {...props}>
      <path d="m6 9 6 6 6-6" />
    </Icon>
  );
}

export function ExternalLink({ className, ...props }) {
  return (
    <Icon className={className} {...props}>
      <path d="M14 3h7v7" />
      <path d="M21 3 10 14" />
      <path d="M19 14v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h5" />
    </Icon>
  );
}

export function Bank({ className, ...props }) {
  return (
    <Icon className={className} {...props}>
      <path d="m3 9 9-5 9 5" />
      <path d="M5 10v8" />
      <path d="M9.5 10v8" />
      <path d="M14.5 10v8" />
      <path d="M19 10v8" />
      <path d="M3 21h18" />
      <path d="M3 18h18" />
    </Icon>
  );
}

export function Phone({ className, ...props }) {
  return (
    <Icon className={className} {...props}>
      <rect x="6" y="2" width="12" height="20" rx="3" />
      <path d="M11 18h2" />
    </Icon>
  );
}

export function Clock({ className, ...props }) {
  return (
    <Icon className={className} {...props}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </Icon>
  );
}

export function Activity({ className, ...props }) {
  return (
    <Icon className={className} {...props}>
      <path d="M3 12h4l2.5-7 5 14 2.5-7h4" />
    </Icon>
  );
}

export function Lock({ className, ...props }) {
  return (
    <Icon className={className} {...props}>
      <rect x="4" y="10" width="16" height="11" rx="2" />
      <path d="M8 10V7a4 4 0 0 1 8 0v3" />
      <path d="M12 15v2" />
    </Icon>
  );
}

export function Eye({ className, ...props }) {
  return (
    <Icon className={className} {...props}>
      <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" />
      <circle cx="12" cy="12" r="3" />
    </Icon>
  );
}

export function EyeOff({ className, ...props }) {
  return (
    <Icon className={className} {...props}>
      <path d="m3 3 18 18" />
      <path d="M10.6 5.7A9.6 9.6 0 0 1 12 5.5c6 0 9.5 6.5 9.5 6.5a17 17 0 0 1-3 3.9" />
      <path d="M6.1 6.1A17 17 0 0 0 2.5 12S6 18.5 12 18.5a9.8 9.8 0 0 0 4-1" />
      <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
    </Icon>
  );
}

export function Download({ className, ...props }) {
  return (
    <Icon className={className} {...props}>
      <path d="M12 3v12" />
      <path d="m7 10 5 5 5-5" />
      <path d="M5 21h14" />
    </Icon>
  );
}

export function Send({ className, ...props }) {
  return (
    <Icon className={className} {...props}>
      <path d="m22 2-7 20-4-9-9-4 20-7Z" />
      <path d="M22 2 11 13" />
    </Icon>
  );
}

export function Store({ className, ...props }) {
  return (
    <Icon className={className} {...props}>
      <path d="M4 10v10h16V10" />
      <path d="M3 10 5 4h14l2 6" />
      <path d="M3 10a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0" />
      <path d="M9 20v-5h6v5" />
    </Icon>
  );
}

export function CreditCard({ className, ...props }) {
  return (
    <Icon className={className} {...props}>
      <rect x="2.5" y="5" width="19" height="14" rx="3" />
      <path d="M2.5 10h19" />
      <path d="M6 15h4" />
    </Icon>
  );
}

export function Coins({ className, ...props }) {
  return (
    <Icon className={className} {...props}>
      <ellipse cx="9" cy="7" rx="5.5" ry="2.8" />
      <path d="M3.5 7v4c0 1.5 2.5 2.8 5.5 2.8s5.5-1.3 5.5-2.8V7" />
      <path d="M9 14v3c0 1.5 2.5 2.8 5.5 2.8s5.5-1.3 5.5-2.8v-4c0-1.5-2.5-2.8-5.5-2.8" />
      <ellipse cx="14.5" cy="13" rx="5.5" ry="2.8" />
    </Icon>
  );
}

export function QrCode({ className, ...props }) {
  return (
    <Icon className={className} {...props}>
      <rect x="3" y="3" width="6" height="6" rx="1" />
      <rect x="15" y="3" width="6" height="6" rx="1" />
      <rect x="3" y="15" width="6" height="6" rx="1" />
      <path d="M15 15h2v2h-2z" />
      <path d="M19 15h2v2h-2z" />
      <path d="M15 19h2v2h-2z" />
      <path d="M19 19h2v2h-2z" />
    </Icon>
  );
}

export function Calendar({ className, ...props }) {
  return (
    <Icon className={className} {...props}>
      <rect x="3" y="5" width="18" height="16" rx="3" />
      <path d="M8 3v4M16 3v4M3 10h18" />
      <path d="M8 14h.01M12 14h.01M16 14h.01M8 17h.01M12 17h.01" />
    </Icon>
  );
}

export function Users({ className, ...props }) {
  return (
    <Icon className={className} {...props}>
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </Icon>
  );
}

export function BarChart({ className, ...props }) {
  return (
    <Icon className={className} {...props}>
      <path d="M4 20V10" />
      <path d="M10 20V4" />
      <path d="M16 20v-6" />
      <path d="M22 20H2" />
    </Icon>
  );
}

export function Settings({ className, ...props }) {
  return (
    <Icon className={className} {...props}>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.7 1.7 0 0 0 .34 1.88l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06A1.7 1.7 0 0 0 15 19.4a1.7 1.7 0 0 0-1 .6 1.7 1.7 0 0 0-.4 1.1V21a2 2 0 1 1-4 0v-.09A1.7 1.7 0 0 0 8.6 19.4a1.7 1.7 0 0 0-1.88.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.7 1.7 0 0 0 4.6 15a1.7 1.7 0 0 0-.6-1 1.7 1.7 0 0 0-1.1-.4H3a2 2 0 1 1 0-4h.09A1.7 1.7 0 0 0 4.6 8.6a1.7 1.7 0 0 0-.34-1.88l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.7 1.7 0 0 0 9 4.6a1.7 1.7 0 0 0 1-.6 1.7 1.7 0 0 0 .4-1.1V3a2 2 0 1 1 4 0v.09A1.7 1.7 0 0 0 15.4 4.6a1.7 1.7 0 0 0 1.88-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.7 1.7 0 0 0 19.4 9c.1.38.32.72.6 1 .3.27.68.4 1.1.4H21a2 2 0 1 1 0 4h-.09a1.7 1.7 0 0 0-1.51.6Z" />
    </Icon>
  );
}

export function LogOut({ className, ...props }) {
  return (
    <Icon className={className} {...props}>
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <path d="m16 17 5-5-5-5" />
      <path d="M21 12H9" />
    </Icon>
  );
}

export function TrendingUp({ className, ...props }) {
  return (
    <Icon className={className} {...props}>
      <path d="m3 17 6-6 4 4 8-8" />
      <path d="M14 7h7v7" />
    </Icon>
  );
}

export function Receipt({ className, ...props }) {
  return (
    <Icon className={className} {...props}>
      <path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z" />
      <path d="M8 7h8" />
      <path d="M8 11h8" />
      <path d="M8 15h5" />
    </Icon>
  );
}

export function Search({ className, ...props }) {
  return (
    <Icon className={className} {...props}>
      <circle cx="11" cy="11" r="7" />
      <path d="m21 21-4.3-4.3" />
    </Icon>
  );
}

export function Fox({ className, ...props }) {
  return (
    <Icon className={className} {...props}>
      <path d="m4 4 5 3h6l5-3-2 6 2 3-4 6H8l-4-6 2-3-2-6Z" />
      <path d="M9 12h.01M15 12h.01" />
      <path d="M10 16h4" />
    </Icon>
  );
}
