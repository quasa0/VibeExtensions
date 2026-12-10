// The panel's icons: 24-unit line drawings at a 2px stroke, the style T3 Code uses (Lucide's
// geometry). Each takes the text colour, so a button's state moves its mark with its label.
import type { ReactNode } from 'react';

function Icon({ children, size = 16 }: { children: ReactNode; size?: number }) {
  return (
    <svg
      className="ico"
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {children}
    </svg>
  );
}

export function SettingsIcon() {
  return <Icon><path d="M20 7h-9M14 17H5" /><circle cx="17" cy="17" r="3" /><circle cx="7" cy="7" r="3" /></Icon>;
}
export function DashboardIcon() {
  return <Icon><rect x="3" y="3" width="18" height="18" rx="3" /><path d="M3 9h18M9 21V9" /></Icon>;
}
export function ModsIcon() {
  return <Icon><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /></Icon>;
}
export function NewChatIcon() {
  return <Icon><path d="M12 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" /><path d="M18.4 2.6a2.1 2.1 0 0 1 3 3L12 15l-4 1 1-4Z" /></Icon>;
}
export function RenameIcon() {
  return <Icon><path d="M17 3a2.8 2.8 0 0 1 4 4L7.5 20.5 2 22l1.5-5.5Z" /><path d="m15 5 4 4" /></Icon>;
}
export function ArchiveIcon() {
  return <Icon><rect x="2" y="3" width="20" height="5" rx="1" /><path d="M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8M10 12h4" /></Icon>;
}
export function UnarchiveIcon() {
  return <Icon><rect x="2" y="3" width="20" height="5" rx="1" /><path d="M4 8v11a2 2 0 0 0 2 2h2M20 8v11a2 2 0 0 1-2 2h-2M12 21v-9m-3 3 3-3 3 3" /></Icon>;
}
export function EditModIcon() {
  return <Icon><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" /><path d="M14 2v6h6M10 13l-2 2 2 2M14 13l2 2-2 2" /></Icon>;
}
export function DeleteIcon() {
  return <Icon><path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M10 11v6M14 11v6" /></Icon>;
}
export function PlusIcon() {
  return <Icon><path d="M12 5v14M5 12h14" /></Icon>;
}
export function SendIcon() {
  return <Icon><path d="M12 19V5m-7 7 7-7 7 7" /></Icon>;
}
export function StopIcon() {
  return <Icon><rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor" stroke="none" /></Icon>;
}
export function MenuIcon() {
  return <Icon><path d="M4 6h16M4 12h16M4 18h16" /></Icon>;
}
export function MoreIcon() {
  return <Icon><circle cx="5" cy="12" r="1.5" fill="currentColor" stroke="none" /><circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none" /><circle cx="19" cy="12" r="1.5" fill="currentColor" stroke="none" /></Icon>;
}
export function CloseIcon() {
  return <Icon><path d="M18 6 6 18M6 6l12 12" /></Icon>;
}
export function BackIcon() {
  return <Icon><path d="m15 18-6-6 6-6" /></Icon>;
}
export function ChevronDownIcon() {
  return <Icon size={14}><path d="m6 9 6 6 6-6" /></Icon>;
}
export function ChevronRightIcon() {
  return <Icon size={14}><path d="m9 6 6 6-6 6" /></Icon>;
}
export function DownloadIcon() {
  return <Icon size={15}><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><path d="m7 10 5 5 5-5M12 15V3" /></Icon>;
}
export function CrosshairIcon() {
  return <Icon><circle cx="12" cy="12" r="8" /><path d="M12 2v4M12 18v4M2 12h4M18 12h4" /></Icon>;
}
export function ImageIcon() {
  return <Icon><rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="9" cy="9" r="2" /><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21" /></Icon>;
}
export function CodeIcon() {
  return <Icon size={14}><path d="m16 18 6-6-6-6M8 6l-6 6 6 6" /></Icon>;
}
export function ZapIcon({ size = 14 }: { size?: number }) {
  return <Icon size={size}><path d="M13 2 3 14h7l-1 8 10-12h-7l1-8Z" /></Icon>;
}

// ---- transcript glyphs: one per tool, in T3 Code's work-log style (16px, 2px stroke) ----
export function CopyIcon() {
  return <Icon size={14}><rect x="9" y="9" width="12" height="12" rx="2" /><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" /></Icon>;
}
export function CheckIcon({ size = 14 }: { size?: number }) {
  return <Icon size={size}><path d="M20 6 9 17l-5-5" /></Icon>;
}
export function ArrowDownIcon() {
  return <Icon><path d="M12 5v14M19 12l-7 7-7-7" /></Icon>;
}
export function SpinnerIcon() {
  return <Icon><path d="M21 12a9 9 0 1 1-6.2-8.56" /></Icon>;
}
export function AlertIcon() {
  return <Icon><circle cx="12" cy="12" r="9" /><path d="M12 8v4M12 16h.01" /></Icon>;
}
export function ClockIcon() {
  return <Icon><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></Icon>;
}
export function PageIcon() {
  return <Icon><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8Z" /><path d="M14 3v5h5M9 13h6M9 17h6" /></Icon>;
}
export function SearchIcon() {
  return <Icon><circle cx="11" cy="11" r="7" /><path d="m21 21-4.3-4.3" /></Icon>;
}
export function PaletteIcon() {
  return <Icon><path d="M12 3a9 9 0 0 0 0 18c1.1 0 2-.9 2-2 0-.5-.2-1-.5-1.3-.3-.4-.5-.8-.5-1.3 0-1.1.9-2 2-2h2.4A3.6 3.6 0 0 0 21 12.8C21 7.5 17 3 12 3Z" /><circle cx="7.5" cy="11" r="1" /><circle cx="10" cy="7" r="1" /><circle cx="15" cy="7" r="1" /></Icon>;
}
export function TerminalIcon() {
  return <Icon><path d="m4 17 6-6-6-6M12 19h8" /></Icon>;
}
export function FlaskIcon() {
  return <Icon><path d="M10 2v7.5L4.5 19a2 2 0 0 0 1.7 3h11.6a2 2 0 0 0 1.7-3L14 9.5V2M8.5 2h7M7 16h10" /></Icon>;
}
export function CameraIcon() {
  return <Icon><path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3Z" /><circle cx="12" cy="13" r="3" /></Icon>;
}
export function PackageIcon() {
  return <Icon><path d="m7.5 4.3 9 5.2M21 8v8a2 2 0 0 1-1 1.7l-7 4a2 2 0 0 1-2 0l-7-4A2 2 0 0 1 3 16V8a2 2 0 0 1 1-1.7l7-4a2 2 0 0 1 2 0l7 4A2 2 0 0 1 21 8Z" /><path d="m3.3 7 8.7 5 8.7-5M12 22V12" /></Icon>;
}
export function SparklesIcon() {
  return <Icon><path d="M9.9 4.4 11 8l3.6 1.1L11 10.2 9.9 14 8.8 10.2 5.2 9.1 8.8 8Z" /><path d="M18 14v4M16 16h4M18 3v3M16.5 4.5h3" /></Icon>;
}
export function WrenchIcon() {
  return <Icon><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.8-3.8a6 6 0 0 1-7.9 7.9l-6.9 6.9a2.1 2.1 0 0 1-3-3l6.9-6.9a6 6 0 0 1 7.9-7.9Z" /></Icon>;
}
export function ListIcon() {
  return <Icon><path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" /></Icon>;
}
export function NetworkIcon() {
  return (
    <Icon>
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3a14 14 0 0 1 3.6 9 14 14 0 0 1-3.6 9 14 14 0 0 1-3.6-9A14 14 0 0 1 12 3Z" />
    </Icon>
  );
}
