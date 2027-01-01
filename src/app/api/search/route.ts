import { NextRequest, NextResponse } from 'next/server'
import { products } from '@/lib/site'

export async function GET(request: NextRequest) {
  const locale = request.nextUrl.searchParams.get('locale') || 'zh'
  const results = await products(['en', 'ja'].includes(locale) ? locale : 'zh')
  return NextResponse.json({ data: results.map(({ id, name, categoryName, image }) => ({ id, name, categoryName, image })) })
}
