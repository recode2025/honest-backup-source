import Image from "next/image"
import { cn } from "@/lib/utils"

export function Brand({ title, logo, className }: { title?: string; logo?: string; className?: string }) {
  return (
    <span className={cn("inline-flex min-w-0 items-center gap-2.5 font-bold tracking-tight", className)}>
      {logo ? (
        <Image src={logo} width={40} height={40} alt={title ? "" : "HONEST"} className="h-10 w-auto max-w-32 object-contain" unoptimized />
      ) : (
        <svg viewBox="0 0 44 36" className="h-8 w-auto shrink-0 text-primary" fill="currentColor" aria-hidden>
          <path d="M10.4 1H21l-4 13h14L41 1h3L33.5 35H23l4-13H13L3 35H0z" />
          <path d="M30.4 1H38L27.9 11H27zM13.6 35H6l10.1-10H17z" />
        </svg>
      )}
      {title ? <span className="truncate text-xl">{title}</span> : !logo && (
        <span className="text-[1.55rem] leading-none font-black tracking-[-0.035em] [font-family:Arial,sans-serif]">HONEST</span>
      )}
    </span>
  )
}
