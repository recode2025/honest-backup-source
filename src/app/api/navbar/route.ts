import { limitedBody, requestFailure } from '@/lib/request-policy';
import { NextResponse } from 'next/server';
import type { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { cookies } from 'next/headers';
import { getPayloadString } from '@/lib/auth';
import { readManager } from '@/lib/session';
import { logOperation } from '@/lib/audit';
import { destinationKey } from '@/lib/navigation';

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

    const user = await readManager(token);
    if (!user || getPayloadString(user, 'role') !== 'admin') {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body: unknown = await limitedBody(request, 128 * 1024).json().catch(() => null);
    if (!Array.isArray(body) || body.length > 100) {
      return NextResponse.json({ error: '请提交有效的导航列表。' }, { status: 400 });
    }

    const destinations = new Map<string, number>();
    const entries: Prisma.NavbarItemCreateManyInput[] = [];
    for (const [index, item] of body.entries()) {
      const href = typeof item?.href === 'string' ? item.href.trim() : '';
      const key = destinationKey(href);
      if (!key || href.length > 2048) {
        return NextResponse.json({ error: `第 ${index + 1} 项链接无效。请填写站内路径或完整的网址。` }, { status: 400 });
      }
      const previous = destinations.get(key);
      if (previous !== undefined) {
        return NextResponse.json({
          error: `第 ${previous} 项与第 ${index + 1} 项的链接重复，请修改路径或编辑已有菜单项。`,
        }, { status: 409 });
      }
      destinations.set(key, index + 1);

      const label = item.label;
      const validName = typeof label === 'string' ? label.length <= 100 && label.trim() :
        label && typeof label === 'object' && !Array.isArray(label) &&
        Object.values(label).every(text => typeof text === 'string' && text.length <= 100) &&
        ['zh', 'en', 'ja'].some(lang => typeof label[lang] === 'string' && label[lang].trim());
      if (!validName) return NextResponse.json({ error: `请为第 ${index + 1} 项填写菜单名称。` }, { status: 400 });

      entries.push({
        label, href,
        icon: typeof item.icon === 'string' && /^[a-z0-9-]{1,64}$/i.test(item.icon.trim()) ? item.icon.trim() : null,
        order: Number.isSafeInteger(item.order) ? item.order : index + 1,
      });
    }

    // An explicitly empty list restores the site's translated defaults.
    const updatedNavbar = await prisma.$transaction(async tx => {
      await tx.navbarItem.deleteMany();
      if (entries.length) await tx.navbarItem.createMany({ data: entries });
      return tx.navbarItem.findMany({ orderBy: { order: 'asc' } });
    });

    await logOperation({
        action: entries.length ? '更新导航菜单' : '恢复默认导航',
        status: 200,
        details: { count: body.length },
        operator: getPayloadString(user, 'username') || 'system',
        method: 'POST',
        path: '/api/navbar'
    });

    return NextResponse.json(updatedNavbar);
  } catch (error) {
    return requestFailure(error);
  }
}
