import { PrismaClient } from '@prisma/client';
import fs from 'fs';
import path from 'path';

const prisma = new PrismaClient();

type SeedData = {
  config?: Record<string, string | number | boolean | null>;
  navbar?: Array<{ id: string; label: string; href: string; order?: number | string }>;
  products?: Array<{
    id: number | string;
    name: string;
    category?: string;
    status?: string;
    image?: string | null;
    price?: string | number | null;
    description?: string | null;
    updatedAt?: string | number | null;
  }>;
};

const toLocale = (value: string) => ({ en: value, zh: value, ja: value });

async function main() {
  const dbPath = path.join(process.cwd(), 'data', 'db.json');
  
  if (!fs.existsSync(dbPath)) {
    console.log('No data/db.json found, skipping migration.');
    return;
  }

  const data = JSON.parse(fs.readFileSync(dbPath, 'utf-8')) as SeedData;
  
  console.log('Migrating data...');

  // 1. Config
  if (data.config) {
    console.log('Migrating config...');
    for (const [key, value] of Object.entries(data.config)) {
      await prisma.siteSetting.upsert({
        where: { key },
        update: { value: String(value) },
        create: { key, value: String(value) },
      });
    }
  }

  // 2. Navbar
  if (data.navbar && Array.isArray(data.navbar)) {
    console.log('Migrating navbar...');
    for (const item of data.navbar) {
      await prisma.navbarItem.upsert({
        where: { id: item.id },
        update: {
          label: toLocale(String(item.label)),
          href: item.href,
          order: Number(item.order) || 0,
        },
        create: {
          id: item.id,
          label: toLocale(String(item.label)),
          href: item.href,
          order: Number(item.order) || 0,
        },
      });
    }
  }

  // 3. Products
  if (data.products && Array.isArray(data.products)) {
    console.log('Migrating products...');
    for (const product of data.products) {
      const updatedAt = new Date(product.updatedAt || Date.now());
      
      await prisma.product.upsert({
        where: { id: Number(product.id) },
        update: {
          name: toLocale(String(product.name)),
          category: product.category,
          status: product.status,
          image: product.image,
          price: product.price ? Number(String(product.price).replace(/[^0-9.]/g, '')) : null,
          description: toLocale(String(product.description || '')),
          updatedAt: updatedAt,
        },
        create: {
          id: Number(product.id),
          name: toLocale(String(product.name)),
          category: product.category,
          status: product.status,
          image: product.image,
          price: product.price ? Number(String(product.price).replace(/[^0-9.]/g, '')) : null,
          description: toLocale(String(product.description || '')),
          updatedAt: updatedAt,
          createdAt: updatedAt,
        },
      });
    }
  }

  console.log('Migration completed.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
