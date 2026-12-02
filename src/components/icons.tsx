// Simple line icons from the mock-up: rounded strokes, drawn in the current text colour.
// Decoration only, so screen readers skip them; the button or tab next to them carries the words.
import type { SVGProps } from 'react'

type IconProps = SVGProps<SVGSVGElement> & { size?: number; strokeWidth?: number }

function Icon({ size = 24, strokeWidth = 1.8, children, ...rest }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...rest}
    >
      {children}
    </svg>
  )
}

export const BowlIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M4 11h16a8 8 0 0 1-16 0z" />
    <path d="M9 7c0-1.5 1-2 1-3.5M13 7c0-1.5 1-2 1-3.5" />
  </Icon>
)

export const CalendarIcon = (p: IconProps) => (
  <Icon {...p}>
    <rect x="3.5" y="5" width="17" height="15" rx="3" />
    <path d="M3.5 10h17M8 3v4M16 3v4" />
  </Icon>
)

export const BookIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M5 4.5h10a4 4 0 0 1 4 4V20H9a4 4 0 0 1-4-4z" />
    <path d="M9 9h6M9 13h4" />
  </Icon>
)

export const TrolleyIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M3 4h2.5l2.2 10.5h10.6L20.5 7H7" />
    <circle cx="9" cy="19" r="1.4" />
    <circle cx="17" cy="19" r="1.4" />
  </Icon>
)

export const JarIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M7 3.5h10v3H7z" />
    <path d="M6.5 6.5h11a1.5 1.5 0 0 1 1.5 1.5v11a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 19V8a1.5 1.5 0 0 1 1.5-1.5z" />
    <path d="M8.5 12h7" />
  </Icon>
)

export const GearIcon = (p: IconProps) => (
  <Icon size={20} strokeWidth={1.9} {...p}>
    <circle cx="12" cy="12" r="3" />
    <path d="M12 2v3M12 19v3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M2 12h3M19 12h3M4.9 19.1L7 17M17 7l2.1-2.1" />
  </Icon>
)

export const PlayIcon = (p: IconProps) => (
  <Icon size={20} strokeWidth={2} {...p}>
    <path d="M8 5v14l11-7z" />
  </Icon>
)

export const ClockIcon = (p: IconProps) => (
  <Icon size={18} strokeWidth={2} {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7v5l3 2" />
  </Icon>
)

export const DishIcon = (p: IconProps) => (
  <Icon size={48} strokeWidth={1.3} {...p}>
    <path d="M3 12h18a9 6 0 0 1-18 0z" />
    <path d="M8 8c0-1.5 1-2 1-3.5M12 8c0-1.5 1-2 1-3.5M16 8c0-1.5 1-2 1-3.5" />
  </Icon>
)
