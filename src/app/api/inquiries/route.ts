import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { cookies } from 'next/headers';
import { verifyToken } from '@/lib/auth';
import { sendEmail } from '@/lib/email';

export async function GET() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get('admin_token')?.value;
    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    
    const user = await verifyToken(token);
    if (!user || user.role !== 'admin') {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const inquiries = await prisma.inquiry.findMany({
      orderBy: { createdAt: 'desc' },
    });
    return NextResponse.json({
      data: inquiries,
      success: true,
      total: inquiries.length,
    });
  } catch (error) {
    console.error('Error fetching inquiries:', error);
    return NextResponse.json({ error: 'Failed to fetch inquiries', success: false }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { name, email, message, company, wechat, drawingUrl, drawingName, drawingType } = body;
    
    if (!name || (!email && !wechat) || !message) {
        return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const newInquiry = await prisma.inquiry.create({
      data: {
        name,
        email: email || '',
        message,
        company,
        wechat,
        drawingUrl,
        drawingName,
        drawingType,
        status: 'unread'
      },
    });

    // Helper to escape HTML to prevent XSS in email clients
    const escapeHtml = (str: string | null | undefined) => {
        if (!str) return '';
        return String(str)
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#039;");
    };

    // Send email notification
    await sendEmail({
        subject: `[新询盘] ${name} ${company ? `- ${company}` : ''}`,
        html: `
            <h2>收到新的询盘消息</h2>
            <p><strong>姓名:</strong> ${escapeHtml(name)}</p>
            <p><strong>邮箱:</strong> ${escapeHtml(email) || '未提供'}</p>
            <p><strong>公司:</strong> ${escapeHtml(company) || '未提供'}</p>
            <p><strong>微信:</strong> ${escapeHtml(wechat) || '未提供'}</p>
            <p><strong>留言内容:</strong></p>
            <div style="background: #f5f5f5; padding: 10px; border-radius: 4px;">
                ${escapeHtml(message).replace(/\n/g, '<br/>')}
            </div>
            ${drawingUrl ? `<p><strong>图纸附件:</strong> <a href="${drawingUrl}" target="_blank">${escapeHtml(drawingName) || '下载附件'}</a></p>` : ''}
            <hr/>
            <p><small>来自 Honest Website 的自动通知</small></p>
        `
    });

    return NextResponse.json({
      data: newInquiry,
      success: true,
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'Failed to create inquiry', success: false }, { status: 500 });
  }
}
