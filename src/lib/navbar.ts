import { prisma } from '@/lib/prisma';

export async function getNavbarLinks() {
  if (!process.env.DATABASE_URL) return [];
  try {
    const navbar = await prisma.navbarItem.findMany({
      orderBy: { order: 'asc' },
    });
    return navbar;
  } catch (error) {
    console.error('Failed to fetch navbar links:', error);
    return [];
  }
}
