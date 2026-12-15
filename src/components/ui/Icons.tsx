/**
 * أيقونات SVG خفيفة وموحّدة لهوية مِيرَاد — بديل نظيف عن الإيموجي.
 * كلها ترث لون النص (currentColor) وتقبل className للتحجيم والتلوين.
 */
import type { SVGProps } from "react"

type IconProps = SVGProps<SVGSVGElement>

const baseProps = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
}

export function LeafIcon({ className = "h-6 w-6", ...props }: IconProps) {
  return (
    <svg {...baseProps} className={className} {...props}>
      <path d="M20 4c-8.5 0-14 4-14 11a5 5 0 0 0 5 5c7 0 9-6.5 9-16Z" />
      <path d="M4 20c3.5-6 7.5-9 13-11" />
    </svg>
  )
}

export function ClipboardIcon({ className = "h-6 w-6", ...props }: IconProps) {
  return (
    <svg {...baseProps} className={className} {...props}>
      <rect x="5" y="4" width="14" height="17" rx="2" />
      <path d="M9 4h6v3H9z" />
      <path d="M9 11h6M9 15h6" />
    </svg>
  )
}

export function SparklesIcon({ className = "h-6 w-6", ...props }: IconProps) {
  return (
    <svg {...baseProps} className={className} {...props}>
      <path d="M12 3l1.9 4.9L19 10l-5.1 2.1L12 17l-1.9-4.9L5 10l5.1-2.1L12 3Z" />
      <path d="M19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9L19 15Z" />
    </svg>
  )
}

export function TruckIcon({ className = "h-6 w-6", ...props }: IconProps) {
  return (
    <svg {...baseProps} className={className} {...props}>
      <path d="M3 7h11v9H3z" />
      <path d="M14 10h4l3 3v3h-7" />
      <circle cx="7" cy="18" r="1.6" />
      <circle cx="17.5" cy="18" r="1.6" />
    </svg>
  )
}

export function GiftIcon({ className = "h-6 w-6", ...props }: IconProps) {
  return (
    <svg {...baseProps} className={className} {...props}>
      <rect x="3" y="8" width="18" height="4" rx="1" />
      <path d="M5 12v9h14v-9" />
      <path d="M12 8v13" />
      <path d="M12 8C9 8 7 6.5 7 4.5A2.5 2.5 0 0 1 12 4a2.5 2.5 0 0 1 5 .5C17 6.5 15 8 12 8Z" />
    </svg>
  )
}

export function ChatIcon({ className = "h-6 w-6", ...props }: IconProps) {
  return (
    <svg {...baseProps} className={className} {...props}>
      <path d="M4 5h16v11H8l-4 4V5Z" />
      <path d="M9 10h.01M12 10h.01M15 10h.01" />
    </svg>
  )
}

export function CartIcon({ className = "h-6 w-6", ...props }: IconProps) {
  return (
    <svg {...baseProps} className={className} {...props}>
      <path d="M3 3h2l.4 2M7 13h10l3-8H6.4M7 13L5.4 5M7 13l-2 5h12" />
      <circle cx="9" cy="21" r="1" />
      <circle cx="18" cy="21" r="1" />
    </svg>
  )
}

export function FeatherIcon({ className = "h-6 w-6", ...props }: IconProps) {
  return (
    <svg {...baseProps} className={className} {...props}>
      <path d="M20 4c-6 0-11 3-13 9l-3 7 7-3c6-2 9-7 9-13Z" />
      <path d="M6 18 16 8" />
    </svg>
  )
}

export function HeartIcon({ className = "h-6 w-6", ...props }: IconProps) {
  return (
    <svg {...baseProps} className={className} {...props}>
      <path d="M12 20s-7-4.5-7-9.5A4 4 0 0 1 12 7a4 4 0 0 1 7 3.5C19 15.5 12 20 12 20Z" />
    </svg>
  )
}

export function PhoneIcon({ className = "h-4 w-4", ...props }: IconProps) {
  return (
    <svg {...baseProps} className={className} {...props}>
      <path d="M22 16.9v2a2 2 0 0 1-2.2 2 19 19 0 0 1-8.2-2.9 18.6 18.6 0 0 1-5.7-5.7A19 19 0 0 1 3 4.2 2 2 0 0 1 5 2h2a2 2 0 0 1 2 1.7c.1.9.3 1.8.6 2.6a2 2 0 0 1-.5 2.1L8 9.6a15 15 0 0 0 6.4 6.4l1.2-1.1a2 2 0 0 1 2.1-.5c.8.3 1.7.5 2.6.6a2 2 0 0 1 1.7 1.9Z" />
    </svg>
  )
}

export function InstagramIcon({ className = "h-5 w-5", ...props }: IconProps) {
  return (
    <svg {...baseProps} className={className} {...props}>
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <path d="M17.5 6.5h.01" />
    </svg>
  )
}
