import {
  House, Box, Factory, Boxes, Building2, CircleHelp, Cog, Cpu, FileText, Globe,
  Headphones, Info, Layers, Mail, MapPin, MessageSquare, Newspaper, Package, Phone,
  Settings, ShieldCheck, Users, Wrench, Briefcase, LayoutGrid, Link2, type LucideIcon,
} from 'lucide-react'

export const navIcons: Record<string, LucideIcon> = {
  House, Box, Factory, Boxes, Building2, CircleHelp, Cog, Cpu, FileText, Globe,
  Headphones, Info, Layers, Mail, MapPin, MessageSquare, Newspaper, Package, Phone,
  Settings, ShieldCheck, Users, Wrench, Briefcase, LayoutGrid, Link2,
}

// Keep displaying icons saved by earlier versions of the navigation editor.
const legacy: Record<string, LucideIcon> = {
  Home: House, Shop: Factory, Appstore: LayoutGrid, Product: Package, Read: Newspaper,
  CustomerService: Headphones, User: Users, Team: Users, Global: Globe, Setting: Settings,
  Environment: MapPin, InfoCircle: Info, Contacts: Phone, Message: MessageSquare,
  Solution: FileText, Tool: Wrench, Profile: FileText, File: FileText, Desktop: Cpu,
}

const routes = new Map([
  ["", "House"], ["products", "Box"], ["about", "Building2"],
  ["news", "Newspaper"], ["contact", "Mail"],
])

export function resolveNavIcon(href: string, icon?: string | null): string {
  const name = icon?.trim().replace(/(Outlined|Filled|TwoTone)$/, "")
  if (name && Object.hasOwn(navIcons, name)) return name
  if (name && Object.hasOwn(legacy, name)) {
    return Object.keys(navIcons).find(key => navIcons[key] === legacy[name]) || "Link2"
  }
  if (/^mailto:/i.test(href)) return "Mail"
  if (/^tel:/i.test(href)) return "Phone"
  if (/^https?:/i.test(href)) return "Globe"
  if (!href.startsWith("/")) return "Link2"
  const path = href.split(/[?#]/)[0].replace(/^\/(zh|en|ja)(?=\/|$)/, "")
  return routes.get(path.split("/")[1] || "") || "Link2"
}

export default function DynamicIcon({ icon, className }: { icon: string; className?: string }) {
  const Icon = navIcons[resolveNavIcon("", icon)]
  return <Icon aria-hidden className={className} />
}
