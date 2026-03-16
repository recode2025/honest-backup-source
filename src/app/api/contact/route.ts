import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyToken, getPayloadString } from '@/lib/auth';
import { Prisma } from '@prisma/client';
import nodemailer from 'nodemailer';
import { escapeHtml, isValidWebhookUrl } from '@/lib/security';
import { rateLimit } from '@/lib/rate-limit';

// Rate limiter: 3 contact form submissions per minute per IP
const limiter = rateLimit({
  interval: 60 * 1000,
  uniqueTokenPerInterval: 500,
});

export async function POST(request: Request) {
  try {
    // 0. Rate Limiting
    const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
               request.headers.get('x-real-ip') ||
               'unknown';
    const isAllowed = await limiter.check(3, ip); // 3 submissions per minute

    if (!isAllowed) {
      return NextResponse.json(
        { error: 'Too many requests. Please try again later.' },
        { status: 429 }
      );
    }

    const body = await request.json();
    const { name, firstName, lastName, email, company, message, drawingUrl, drawingName, drawingType, captchaInput, captchaToken } = body;

    // 1. Validation
    if ((!name && (!firstName || !lastName)) || !email || !message) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    if (!captchaInput || !captchaToken) {
      return NextResponse.json(
        { error: 'Captcha required' },
        { status: 400 }
      );
    }

    const payload = await verifyToken(captchaToken);
    const captcha = getPayloadString(payload, 'captcha');
    const captchaType = getPayloadString(payload, 'type');
    const normalizedInput = String(captchaInput).trim().toLowerCase();
    if (!payload || !captcha || captchaType !== 'captcha' || captcha !== normalizedInput) {
      return NextResponse.json(
        { error: 'Invalid captcha' },
        { status: 400 }
      );
    }

    // 2. Save to Database
    const finalName = name || `${firstName} ${lastName}`.trim();
    const inquiryData: Record<string, unknown> = {
      name: finalName,
      email,
      company,
      message,
      status: 'unread',
    };
    if (drawingUrl) inquiryData.drawingUrl = drawingUrl;
    if (drawingName) inquiryData.drawingName = drawingName;
    if (drawingType) inquiryData.drawingType = drawingType;

    await prisma.inquiry.create({
      data: inquiryData as Prisma.InquiryCreateInput,
    });

    const emailSetting = await prisma.siteSetting.findUnique({ where: { key: 'email' } });
    const recipient = emailSetting?.value || process.env.CONTACT_RECEIVER_EMAIL || process.env.SMTP_TO;
    const smtpHost = process.env.SMTP_HOST;
    if (smtpHost && recipient) {
      const smtpPort = Number(process.env.SMTP_PORT || '465');
      const smtpSecure = process.env.SMTP_SECURE ? process.env.SMTP_SECURE === 'true' : smtpPort === 465;
      const smtpUser = process.env.SMTP_USER;
      const smtpPass = process.env.SMTP_PASS;
      const transporter = nodemailer.createTransport({
        host: smtpHost,
        port: smtpPort,
        secure: smtpSecure,
        auth: smtpUser ? { user: smtpUser, pass: smtpPass || '' } : undefined,
      });

      const from = process.env.SMTP_FROM || smtpUser || recipient;
      const subject = `新询盘 - ${finalName}`;
      
      // Parse drawingUrl if it's a JSON string of multiple files
      let drawingDetailsText: string[] = [];
      let drawingDetailsHtml: string = '';

      try {
          if (drawingUrl && drawingUrl.startsWith('[')) {
              const files = JSON.parse(drawingUrl);
              if (Array.isArray(files)) {
                  drawingDetailsText = files.map((f: any, i: number) =>
                      `图纸 ${i+1}: ${f.name} (${f.type || 'unknown'}) - ${f.url}`
                  );
                  drawingDetailsHtml = files.map((f: any, i: number) =>
                      `<p><strong>图纸 ${i+1}:</strong> ${escapeHtml(f.name)} (${escapeHtml(f.type || 'unknown')}) <br/><a href="${escapeHtml(f.url)}">${escapeHtml(f.url)}</a></p>`
                  ).join('');
              }
          }
      } catch (e) {
          // If parse fails, treat as single URL
      }

      // Fallback to single file logic if parsing didn't produce results but drawingUrl exists
      if (drawingDetailsText.length === 0 && drawingUrl) {
          drawingDetailsText = [
              `图纸链接: ${drawingUrl}`,
              drawingName ? `图纸名称: ${drawingName}` : '',
              drawingType ? `图纸类型: ${drawingType}` : ''
          ].filter(Boolean);

          drawingDetailsHtml = [
              `<p><strong>图纸链接:</strong> <a href="${escapeHtml(drawingUrl)}">${escapeHtml(drawingUrl)}</a></p>`,
              drawingName ? `<p><strong>图纸名称:</strong> ${escapeHtml(drawingName)}</p>` : '',
              drawingType ? `<p><strong>图纸类型:</strong> ${escapeHtml(drawingType)}</p>` : ''
          ].filter(Boolean).join('');
      }

      const detailLines = [
        `姓名: ${finalName}`,
        `邮箱: ${email}`,
        company ? `公司: ${company}` : undefined,
        `留言: ${message}`,
        ...drawingDetailsText
      ].filter(Boolean) as string[];
      
      const text = detailLines.join('\n');
      const html = [
        `<p><strong>姓名:</strong> ${escapeHtml(finalName)}</p>`,
        `<p><strong>邮箱:</strong> ${escapeHtml(email)}</p>`,
        company ? `<p><strong>公司:</strong> ${escapeHtml(company)}</p>` : '',
        `<p><strong>留言:</strong></p><p>${escapeHtml(String(message)).replace(/\n/g, '<br />')}</p>`,
        drawingDetailsHtml
      ].filter(Boolean).join('');

      await transporter.sendMail({
        from,
        to: recipient,
        subject,
        text,
        html,
      });
    }

    // 3. Webhook Integration
    // "support the webhook function to push the new messages"
    const webhookUrl = process.env.CONTACT_WEBHOOK_URL;

    if (webhookUrl) {
      // Security: Validate webhook URL to prevent SSRF attacks
      if (!isValidWebhookUrl(webhookUrl)) {
        console.error('Invalid webhook URL (possible SSRF attempt):', webhookUrl);
      } else {
        try {
          await fetch(webhookUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              event: 'new_inquiry',
              data: body,
              timestamp: new Date().toISOString(),
            }),
          });
          console.log('Webhook triggered successfully');
        } catch (webhookError) {
          console.error('Webhook failed:', webhookError);
          // We don't fail the request if webhook fails, just log it
        }
      }
    } else {
        console.log('No webhook URL configured (CONTACT_WEBHOOK_URL), skipping webhook push.');
    }

    // 4. Return success
    return NextResponse.json(
      { success: true, message: 'Inquiry received' },
      { status: 200 }
    );
  } catch (error) {
    console.error('Error processing contact form:', error);
    return NextResponse.json(
      { error: 'Internal Server Error' },
      { status: 500 }
    );
  }
}
