import { NextRequest, NextResponse } from 'next/server';
import { writeFile, mkdir } from 'fs/promises';
import path from 'path';
import sharp from 'sharp';

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File;

    if (!file) {
      return NextResponse.json({ error: 'No file uploaded' }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    // Use WebP extension and format
    const filename = `${Date.now()}_${path.parse(file.name).name.replace(/[^a-zA-Z0-9.-]/g, '_')}.webp`;
    const uploadDir = path.join(process.cwd(), 'public', 'uploads');
    
    // Ensure dir exists
    try {
        await mkdir(uploadDir, { recursive: true });
    } catch (e) {
        // ignore exists error
    }

    const filepath = path.join(uploadDir, filename);
    
    // Convert to WebP using sharp
    await sharp(buffer)
      .webp({ quality: 80 }) // 80% quality is a good balance
      .toFile(filepath);

    return NextResponse.json({ url: `/uploads/${filename}` });
  } catch (error) {
    console.error('Local upload error:', error);
    return NextResponse.json({ error: 'Upload failed' }, { status: 500 });
  }
}
