import { siteInfo } from '@/lib/site'
import LoginForm from './LoginForm'
export default async function LoginPage() {
  const { logo, company } = await siteInfo('zh')
  return <LoginForm logo={logo} company={company} />
}
