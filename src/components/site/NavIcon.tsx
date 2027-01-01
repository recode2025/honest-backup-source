import { defaultIcon } from '@/lib/nav-icons'
import {
  House, Box, Factory, Building2, Newspaper, Send, Globe, FileText, CircleHelp,
  Layers3, Cog, Mail, Phone, Link as Chain, Wrench, PanelsTopLeft, type LucideIcon,
} from 'lucide-react'

export const navIcons: Record<string, { label: string; component: LucideIcon }> = {
  HomeOutlined: { label: '首页', component: House },
  ProductOutlined: { label: '产品', component: Box },
  SettingOutlined: { label: '制造', component: Cog },
  BuildOutlined: { label: '工厂', component: Factory },
  BankOutlined: { label: '企业', component: Building2 },
  ReadOutlined: { label: '新闻', component: Newspaper },
  SendOutlined: { label: '联系', component: Send },
  GlobalOutlined: { label: '网站', component: Globe },
  FileTextOutlined: { label: '文档', component: FileText },
  QuestionCircleOutlined: { label: '帮助', component: CircleHelp },
  AppstoreOutlined: { label: '分类', component: Layers3 },
  MailOutlined: { label: '邮件', component: Mail },
  PhoneOutlined: { label: '电话', component: Phone },
  ToolOutlined: { label: '工具', component: Wrench },
  DesktopOutlined: { label: '页面', component: PanelsTopLeft },
  LinkOutlined: { label: '链接', component: Chain },
}
export function NavIcon({ name, href }: { name?: string | null; href: string }) {
  const Icon = (name && navIcons[name]?.component) || navIcons[defaultIcon[href]]?.component || Chain
  return <Icon className="nav-symbol" size={18} strokeWidth={1.7} aria-hidden="true" />
}
