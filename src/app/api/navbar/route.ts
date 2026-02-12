import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { cookies } from 'next/headers';
import { verifyToken, getPayloadString } from '@/lib/auth';
import { logOperation } from '@/lib/audit';

export async function GET() {
  try {
    const navbar = await prisma.navbarItem.findMany({
      orderBy: { order: 'asc' },
    });
    return NextResponse.json(navbar);
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'Failed to fetch navbar' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get('admin_token')?.value;
    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    
    const user = await verifyToken(token);
    const authRole = getPayloadString(user, 'role');
    if (!user || authRole !== 'admin') {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await request.json();
    if (!Array.isArray(body)) {
      return NextResponse.json({ error: 'Invalid data format' }, { status: 400 });
    }

    const operations = [
      prisma.navbarItem.deleteMany(),
      ...body.map((item: { label: string; href: string; icon: string; order: number }) => prisma.navbarItem.create({
        data: {
          label: item.label,
          href: item.href,
          icon: item.icon,
          order: Number(item.order) || 0,
        }
      }))
    ];

    await prisma.$transaction(operations);
    
    await logOperation({
        action: '更新导航菜单',
        status: 200,
        details: { count: body.length },
        operator: getPayloadString(user, 'username') || 'system',
        method: 'POST',
        path: '/api/navbar'
    });
    
    const updatedNavbar = await prisma.navbarItem.findMany({
      orderBy: { order: 'asc' },
    });

    return NextResponse.json(updatedNavbar);
  } catch (error) {
    console.error('Navbar update error:', error);
    return NextResponse.json({ error: 'Failed to update navbar' }, { status: 500 });
  }
}
