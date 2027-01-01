import { NextResponse } from 'next/server'
import { currentUser } from '@/lib/auth'
import { logOperation } from '@/lib/audit'

export async function POST() {
  const user = await currentUser()
  if (user) await logOperation({ action: '退出后台', status: 200, operator: user.username, method: 'POST', path: '/api/auth/logout' })
  const response = NextResponse.json({ success: true })
  response.cookies.delete('admin_token')
  return response
}
