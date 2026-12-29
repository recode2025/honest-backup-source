import { productFields, contentInput } from '@/lib/content-policy';
import { requestFailure } from '@/lib/request-policy';
import { managerRole, readManager } from '@/lib/session';
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { cookies } from 'next/headers';
import { getPayloadString } from '@/lib/auth';
import { logOperation } from '@/lib/audit';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const categoryId = searchParams.get('categoryId');

    const filter = categoryId && categoryId !== 'all' ? Number(categoryId) : null;
    if (filter !== null && !Number.isSafeInteger(filter)) {
      return NextResponse.json({ error: 'Invalid Category ID' }, { status: 400 });
    }
    const products = await prisma.product.findMany({
      where: {
        status: await managerRole() ? undefined : 'active',
        ...(filter !== null && { OR: [{ categoryId: filter }, { categoryRel: { parentId: filter } }] }),
      },
      include: { categoryRel: true },
      orderBy: [{ order: 'asc' }, { id: 'asc' }],
    });
    return NextResponse.json({
      data: products,
      success: true,
      total: products.length,
    });
  } catch {
    return NextResponse.json({
        error: 'Failed to fetch products',
        success: false
    }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get('admin_token')?.value;

    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const user = await readManager(token);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    // Editors are allowed to create products

    const data = await contentInput(request, productFields);
    const newProduct = await prisma.product.create({ data });

    await logOperation({
      action: '创建产品',
      status: 200,
      details: { id: newProduct.id, name: newProduct.name },
      operator: getPayloadString(user, 'username') || 'system',
      method: 'POST',
      path: '/api/products'
    });

    return NextResponse.json({
      data: newProduct,
      success: true,
    });
  } catch (error) {
    return requestFailure(error);
  }
}
