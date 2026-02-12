import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { cookies } from 'next/headers';
import { verifyToken, getPayloadString } from '@/lib/auth';
import { logOperation } from '@/lib/audit';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const categoryId = searchParams.get('categoryId');
    
    const where: any = {};
    if (categoryId && categoryId !== 'all') {
        const id = parseInt(categoryId);
        if (isNaN(id)) {
            return NextResponse.json({ error: 'Invalid Category ID' }, { status: 400 });
        }
        
        // Find subcategories (Level 2)
        // Note: This only supports one level of nesting as requested
        let ids = [id];
        try {
            if ((prisma as any).category) {
                const subCategories = await (prisma as any).category.findMany({
                    where: { parentId: id },
                    select: { id: true }
                });
                ids = [...ids, ...subCategories.map((c: any) => c.id)];
            }
        } catch (e) {
            console.warn('Failed to fetch subcategories:', e);
        }
        
        where.categoryId = { in: ids };
    }

    // Workaround for hot-reload issue where new relation isn't recognized
    // We fetch categories separately and join manually
    
    // Fetch all categories to join
    // Use any cast to avoid type errors if the running instance is old
    let categories: any[] = [];
    try {
        if ((prisma as any).category) {
            categories = await (prisma as any).category.findMany();
        }
    } catch (e) {
        console.warn('Failed to fetch categories (likely stale client):', e);
    }
    
    const categoryMap = new Map(categories.map((c: any) => [c.id, c]));

    const products = await prisma.product.findMany({
      where,
      orderBy: { order: 'asc' },
    });

    const productsWithCategory = products.map(p => ({
        ...p,
        categoryRel: (p as any).categoryId ? categoryMap.get((p as any).categoryId) || null : null
    }));
    
    return NextResponse.json({
      data: productsWithCategory,
      success: true,
      total: productsWithCategory.length,
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ 
        error: 'Failed to fetch products', 
        details: error instanceof Error ? error.message : String(error),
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

    const user = await verifyToken(token);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    // Editors are allowed to create products

    const body = await request.json();
    const data = { ...body };
    delete data.id;
    const newProduct = await prisma.product.create({
      data: {
        ...data,
        updatedAt: new Date(),
      },
    });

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
    console.error(error);
    return NextResponse.json({ error: 'Failed to create product', success: false }, { status: 500 });
  }
}
