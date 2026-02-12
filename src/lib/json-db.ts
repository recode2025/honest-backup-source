
import fs from 'fs';
import path from 'path';

const DB_FILE = path.join(process.cwd(), 'data', 'db.json');

export interface SiteConfig {
  title: string;
  description: string;
  logo?: string;
  contactEmail?: string;
  contactPhone?: string;
  address?: string;
}

export interface MenuItem {
  id: string;
  label: string;
  href: string;
  order: number;
}

export interface Product {
  id: number;
  name: string;
  category: string;
  status: 'active' | 'draft';
  image: string;
  price?: string;
  description?: string;
  updatedAt: number;
}

interface Database {
  config: SiteConfig;
  navbar: MenuItem[];
  products: Product[];
}

const DEFAULT_DB: Database = {
  config: {
    title: 'Precision Components',
    description: 'High-quality precision manufacturing',
    contactEmail: 'contact@precision-components.com',
  },
  navbar: [
    { id: '1', label: 'Home', href: '/', order: 1 },
    { id: '2', label: 'About', href: '/about', order: 2 },
    { id: '3', label: 'Products', href: '/products', order: 3 },
    { id: '4', label: 'News', href: '/news', order: 4 },
    { id: '5', label: 'Contact', href: '/contact', order: 5 },
  ],
  products: [
    {
      id: 1,
      name: 'Eco-Friendly Box',
      category: 'Packaging',
      status: 'active',
      image: 'https://tailwindui.com/img/ecommerce-images/category-page-04-image-card-01.jpg',
      price: '$99.00',
      description: 'High-quality eco-friendly packaging solution.',
      updatedAt: Date.now(),
    },
    {
      id: 2,
      name: 'Precision Gear',
      category: 'Machinery',
      status: 'active',
      image: 'https://tailwindui.com/img/ecommerce-images/category-page-04-image-card-02.jpg',
      price: '$599.00',
      description: 'High-precision gear for industrial machinery.',
      updatedAt: Date.now(),
    },
    {
      id: 3,
      name: 'Solar Panel Mount',
      category: 'Energy',
      status: 'draft',
      image: 'https://tailwindui.com/img/ecommerce-images/category-page-04-image-card-03.jpg',
      price: '$299.00',
      description: 'Durable mounting system for solar panels.',
      updatedAt: Date.now(),
    },
  ],
};

// Ensure data directory exists
if (!fs.existsSync(path.dirname(DB_FILE))) {
  fs.mkdirSync(path.dirname(DB_FILE), { recursive: true });
}

export class JsonDb {
  private read(): Database {
    if (!fs.existsSync(DB_FILE)) {
      this.write(DEFAULT_DB);
      return DEFAULT_DB;
    }
    try {
      const data = fs.readFileSync(DB_FILE, 'utf-8');
      return JSON.parse(data);
    } catch (error) {
      console.error('Error reading DB file:', error);
      return DEFAULT_DB;
    }
  }

  private write(data: Database): void {
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), 'utf-8');
  }

  // Config
  getConfig(): SiteConfig {
    return this.read().config;
  }

  updateConfig(config: Partial<SiteConfig>): SiteConfig {
    const db = this.read();
    db.config = { ...db.config, ...config };
    this.write(db);
    return db.config;
  }

  // Navbar
  getNavbar(): MenuItem[] {
    return this.read().navbar.sort((a, b) => a.order - b.order);
  }

  updateNavbar(items: MenuItem[]): MenuItem[] {
    const db = this.read();
    db.navbar = items;
    this.write(db);
    return db.navbar;
  }

  // Products
  getProducts(): Product[] {
    return this.read().products;
  }

  getProduct(id: number): Product | undefined {
    return this.read().products.find((p) => p.id === id);
  }

  createProduct(product: Omit<Product, 'id' | 'updatedAt'>): Product {
    const db = this.read();
    const newProduct: Product = {
      ...product,
      id: Date.now(), // Simple ID generation
      updatedAt: Date.now(),
    };
    db.products.push(newProduct);
    this.write(db);
    return newProduct;
  }

  updateProduct(id: number, updates: Partial<Product>): Product | null {
    const db = this.read();
    const index = db.products.findIndex((p) => p.id === id);
    if (index === -1) return null;

    const updatedProduct = {
      ...db.products[index],
      ...updates,
      updatedAt: Date.now(),
    };
    db.products[index] = updatedProduct;
    this.write(db);
    return updatedProduct;
  }

  deleteProduct(id: number): boolean {
    const db = this.read();
    const initialLength = db.products.length;
    db.products = db.products.filter((p) => p.id !== id);
    if (db.products.length !== initialLength) {
      this.write(db);
      return true;
    }
    return false;
  }
}

export const db = new JsonDb();
