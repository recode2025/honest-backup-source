export default function SectionMark({ children, inverse = false }: { children: string; inverse?: boolean }) {
  return (
    <p className="section-mark" data-inverse={inverse || undefined} lang="en">
      <span aria-hidden><i /><i /><i /></span>{children}
    </p>
  )
}
