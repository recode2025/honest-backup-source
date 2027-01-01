import type { SVGProps } from 'react'

type IconProps = SVGProps<SVGSVGElement>
export function Arrow({ className, ...props }: IconProps) {
  return <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor"
    strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className} {...props}>
    <path d="M4 12h16m-7-7 7 7-7 7" />
  </svg>
}
export function Chevron(props: IconProps) {
  return <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor"
    strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="m9 5 7 7-7 7" />
  </svg>
}
