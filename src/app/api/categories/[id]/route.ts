import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { logOperation } from '@/lib/audit';
import { verifyToken, getPayloadString } from '@/lib/auth';
import { cookies } from 'next/headers';

// PUT: Update category
export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const categoryId = parseInt(id);
    if (isNaN(categoryId)) {
      return NextResponse.json({ error: 'Invalid ID' }, { status: 400 });
    }

    // Auth check
    const cookieStore = await cookies();
    const token = cookieStore.get('admin_token')?.value;
    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    
    const user = await verifyToken(token);
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await request.json();
    const { name, slug, description, order, parentId } = body;

    // Check uniqueness if slug changed
    if (slug) {
        const existing = await prisma.category.findUnique({ where: { slug } });
        if (existing && existing.id !== categoryId) {
            return NextResponse.json({ error: 'Slug already exists' }, { status: 400 });
        }
    }

    // Prevent circular reference if updating parentId
    if (parentId && parentId === categoryId) {
        return NextResponse.json({ error: 'Cannot set category as its own parent' }, { status: 400 });
    }

    const category = await prisma.category.update({
      where: { id: categoryId },
      data: {
        name,
        slug,
        description,
        order,
        parentId,
      },
    });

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
    console.error('Error updating category:', error);
    return NextResponse.json({ success: false, error: 'Failed to update category' }, { status: 500 });
  }
}

// DELETE: Delete category
export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const categoryId = parseInt(id);
    if (isNaN(categoryId)) {
      return NextResponse.json({ error: 'Invalid ID' }, { status: 400 });
    }

    // Auth check
    const cookieStore = await cookies();
    const token = cookieStore.get('admin_token')?.value;
    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    
    const user = await verifyToken(token);
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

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
