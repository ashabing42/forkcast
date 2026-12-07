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
    <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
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

export const BackIcon = (p: IconProps) => (
  <Icon size={22} strokeWidth={2} {...p}>
    <path d="M15 5l-7 7 7 7" />
  </Icon>
)

export const SwapIcon = (p: IconProps) => (
  <Icon size={20} strokeWidth={1.9} {...p}>
    <path d="M7 4L3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7" />
  </Icon>
)

export const PlusIcon = (p: IconProps) => (
  <Icon size={20} strokeWidth={2} {...p}>
    <path d="M12 5v14M5 12h14" />
  </Icon>
)

export const MinusIcon = (p: IconProps) => (
  <Icon size={20} strokeWidth={2} {...p}>
    <path d="M5 12h14" />
  </Icon>
)

/** Marks one of our sample recipes: a little label. */
export const SampleIcon = (p: IconProps) => (
  <Icon size={14} strokeWidth={2} {...p}>
    <path d="M3 12V5a2 2 0 0 1 2-2h7l9 9-9 9-9-9z" />
    <circle cx="8" cy="8" r="1.5" />
  </Icon>
)

export const SearchIcon = (p: IconProps) => (
  <Icon size={18} strokeWidth={2} {...p}>
    <circle cx="11" cy="11" r="7" />
    <path d="M20 20l-4-4" />
  </Icon>
)

/** The little Premium star. */
export const StarIcon = (p: IconProps) => (
  <Icon size={16} strokeWidth={2} {...p}>
    <path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z" />
  </Icon>
)

export const LinkIcon = (p: IconProps) => (
  <Icon size={20} strokeWidth={1.9} {...p}>
    <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1" />
    <path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" />
  </Icon>
)

export const LinesIcon = (p: IconProps) => (
  <Icon size={22} strokeWidth={1.8} {...p}>
    <path d="M5 4h14M5 9h14M5 14h10M5 19h7" />
  </Icon>
)

export const ChatIcon = (p: IconProps) => (
  <Icon size={22} strokeWidth={1.8} {...p}>
    <path d="M4 5h16v11H9l-5 4z" />
    <path d="M8 10h8" />
  </Icon>
)

export const MicIcon = (p: IconProps) => (
  <Icon size={22} strokeWidth={1.8} {...p}>
    <rect x="9" y="3" width="6" height="11" rx="3" />
    <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
  </Icon>
)

export const TickIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </Icon>
)

export const CrossIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M6 6l12 12M18 6L6 18" />
  </Icon>
)

export const ForwardIcon = (p: IconProps) => (
  <Icon size={22} strokeWidth={2} {...p}>
    <path d="M9 5l7 7-7 7" />
  </Icon>
)

/** Three dots: more things you can do with a meal (swap, move, skip). */
export const MoreIcon = (p: IconProps) => (
  <Icon size={22} strokeWidth={2.6} {...p}>
    <path d="M5 12h.01M12 12h.01M19 12h.01" />
  </Icon>
)
