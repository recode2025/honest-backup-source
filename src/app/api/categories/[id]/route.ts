import { categoryFields, contentInput, checkParents } from '@/lib/content-policy';
import { requestFailure } from '@/lib/request-policy';
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { logOperation } from '@/lib/audit';
import { getPayloadString } from '@/lib/auth';
import { readManager } from '@/lib/session';
import { cookies } from 'next/headers';

// PUT: Update category
export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const categoryId = Number(id);
    if (!Number.isSafeInteger(categoryId) || categoryId <= 0 || categoryId > 2147483647) {
      return NextResponse.json({ error: 'Invalid ID' }, { status: 400 });
    }

    // Auth check
    const cookieStore = await cookies();
    const token = cookieStore.get('admin_token')?.value;
    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const user = await readManager(token);
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    if (user.role !== 'admin') return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

    const { name, slug, description, order, parentId } = await contentInput(request, categoryFields.partial());

    // Check uniqueness if slug changed
    if (slug) {
        const existing = await prisma.category.findUnique({ where: { slug } });
        if (existing && existing.id !== categoryId) {
            return NextResponse.json({ error: 'Slug already exists' }, { status: 400 });
        }
    }

    const category = await prisma.$transaction(async tx => {
      if (parentId !== undefined) {
        const all = await tx.category.findMany({ select: { id: true, parentId: true } });
        checkParents(all, [{ id: categoryId, parentId }]);
      }
      return tx.category.update({ where: { id: categoryId }, data: { name, slug, description, order, parentId } });
    }, { isolationLevel: 'Serializable' });

    await logOperation({
      action: '更新分类',
      status: 200,
      details: { id: category.id, name: JSON.stringify(name) },
      operator: getPayloadString(user, 'username') || 'system',
      method: 'PUT',
      path: `/api/categories/${id}`,
    });

    return NextResponse.json({ success: true, data: category });
  } catch (error) {
    return requestFailure(error);
  }
}

// DELETE: Delete category
export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const categoryId = Number(id);
    if (!Number.isSafeInteger(categoryId) || categoryId <= 0 || categoryId > 2147483647) {
      return NextResponse.json({ error: 'Invalid ID' }, { status: 400 });
    }

    // Auth check
    const cookieStore = await cookies();
    const token = cookieStore.get('admin_token')?.value;
    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const user = await readManager(token);
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    if (user.role !== 'admin') return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

    // Check if products exist in this category
    const productsCount = await prisma.product.count({
        where: { categoryId: categoryId }
    });

    if (productsCount > 0) {
        return NextResponse.json({ error: 'Cannot delete category with products. Please move products first.' }, { status: 400 });
    }

    // Check if subcategories exist
    const childrenCount = await prisma.category.count({
        where: { parentId: categoryId }
    });

    if (childrenCount > 0) {
        return NextResponse.json({ error: 'Cannot delete category with subcategories. Please delete subcategories first.' }, { status: 400 });
    }

    await prisma.category.delete({
      where: { id: categoryId },
    });

    await logOperation({
      action: '删除分类',
      status: 200,
      details: { id: categoryId },
      operator: getPayloadString(user, 'username') || 'system',
      method: 'DELETE',
      path: `/api/categories/${id}`,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting category:', error);
    return NextResponse.json({ success: false, error: 'Failed to delete category' }, { status: 500 });
  }
}
