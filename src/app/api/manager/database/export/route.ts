import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { verifyToken } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import bcrypt from 'bcryptjs';
import { spawn } from 'child_process';
import { logOperation } from '@/lib/audit';

export async function POST(request: NextRequest) {
  try {
    // 1. Authenticate User
    const cookieStore = await cookies();
    const token = cookieStore.get('admin_token')?.value;

    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const payload = await verifyToken(token);
    if (!payload || !payload.username) {
      return NextResponse.json({ error: 'Invalid token' }, { status: 401 });
    }

    const username = payload.username as string;

    // 2. Verify Password
    const { password } = await request.json();
    if (!password) {
      return NextResponse.json({ error: 'Password required' }, { status: 400 });
    }

    const user = await prisma.user.findUnique({ where: { username } });
    if (!user || !bcrypt.compareSync(password, user.password)) {
      await logOperation({
        action: '数据库导出失败',
        status: 403,
        details: { reason: 'Invalid password' },
        operator: username,
        method: 'POST',
        path: '/api/manager/database/export'
      });
      return NextResponse.json({ error: '密码错误' }, { status: 403 });
    }

    // 3. Prepare pg_dump
    const dbUrl = process.env.DATABASE_URL;
    if (!dbUrl) {
      return NextResponse.json({ error: 'Database configuration missing' }, { status: 500 });
    }

    // Log the start of export
    await logOperation({
      action: '数据库导出',
      status: 200,
      details: { format: 'sql' },
      operator: username,
      method: 'POST',
      path: '/api/manager/database/export'
    });

    // Spawn pg_dump process
    // We use the connection string directly which works with modern pg_dump
    // or we can parse it if needed. Standard pg_dump supports connection string as the dbname argument.
    const pgDump = spawn('pg_dump', [dbUrl]);

    // Create a ReadableStream from stdout
    const stream = new ReadableStream({
      start(controller) {
        pgDump.stdout.on('data', (chunk) => {
          controller.enqueue(chunk);
        });
        
        pgDump.stdout.on('end', () => {
          controller.close();
        });

        pgDump.stderr.on('data', (data) => {
          console.error(`pg_dump stderr: ${data}`);
        });

        pgDump.on('error', (err) => {
          controller.error(err);
        });
      }
    });

    // Return the stream as a response
    return new NextResponse(stream, {
      headers: {
        'Content-Type': 'application/octet-stream',
        'Content-Disposition': `attachment; filename="honest_website_backup_${new Date().toISOString().split('T')[0]}.sql"`,
      },
    });

  } catch (error) {
    console.error('Export error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
