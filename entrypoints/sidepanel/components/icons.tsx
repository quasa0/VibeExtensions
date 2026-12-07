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
  return <Icon><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><path d="M17.5 14v7M14 17.5h7" /></Icon>;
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
