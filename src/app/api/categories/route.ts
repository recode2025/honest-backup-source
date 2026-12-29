import { categoryFields, contentInput } from '@/lib/content-policy';
import { requestFailure, RequestError } from '@/lib/request-policy';
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { logOperation } from '@/lib/audit';
import { getPayloadString } from '@/lib/auth';
import { readManager } from '@/lib/session';
import { cookies } from 'next/headers';

// GET: List categories
export async function GET() {
  try {
    const categories = await prisma.category.findMany({
      orderBy: { order: 'asc' },
      include: {
        _count: {
          select: {
            products: true,
            children: true
          }
        }
      }
    });
    return NextResponse.json({ success: true, data: categories });
  } catch (error) {
    console.error('Error fetching categories:', error);
    return NextResponse.json({ success: false, error: 'Failed to fetch categories' }, { status: 500 });
  }
}

// POST: Create category
export async function POST(request: NextRequest) {
  try {
    // Auth check
    const cookieStore = await cookies();
    const token = cookieStore.get('admin_token')?.value;
    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const user = await readManager(token);
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    if (user.role !== 'admin') return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

    const { name, slug, description, order, parentId } = await contentInput(request, categoryFields);

    // Validate
    if (!name || !slug) {
      return NextResponse.json({ error: 'Name and slug are required' }, { status: 400 });
    }

    // Check slug uniqueness
    const existing = await prisma.category.findUnique({ where: { slug } });
    if (existing) {
      return NextResponse.json({ error: 'Slug already exists' }, { status: 400 });
    }

    const category = await prisma.$transaction(async tx => {
      if (parentId) {
        const parent = await tx.category.findUnique({ where: { id: parentId }, select: { parentId: true } });
        if (parent?.parentId !== null) throw new RequestError(400, '请选择有效的一级分类');
      }
      return tx.category.create({ data: { name, slug, description, order, parentId } });
    }, { isolationLevel: 'Serializable' });

    await logOperation({
      action: '创建分类',
      status: 200,
      details: { id: category.id, name: JSON.stringify(name) },
      operator: getPayloadString(user, 'username') || 'system',
      method: 'POST',
      path: '/api/categories',
    });

    return NextResponse.json({ success: true, data: category });
  } catch (error) {
    return requestFailure(error);
  }
}
