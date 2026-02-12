import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyToken, getPayloadString } from '@/lib/auth';
import { Prisma } from '@prisma/client';
import nodemailer from 'nodemailer';

export async function POST(request: Request) {
  try {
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
      const detailLines = [
        `姓名: ${finalName}`,
        `邮箱: ${email}`,
        company ? `公司: ${company}` : undefined,
        `留言: ${message}`,
        drawingUrl ? `图纸链接: ${drawingUrl}` : undefined,
        drawingName ? `图纸名称: ${drawingName}` : undefined,
        drawingType ? `图纸类型: ${drawingType}` : undefined,
      ].filter(Boolean) as string[];
      const text = detailLines.join('\n');
      const html = [
        `<p><strong>姓名:</strong> ${finalName}</p>`,
        `<p><strong>邮箱:</strong> ${email}</p>`,
        company ? `<p><strong>公司:</strong> ${company}</p>` : '',
        `<p><strong>留言:</strong></p><p>${String(message).replace(/\n/g, '<br />')}</p>`,
        drawingUrl ? `<p><strong>图纸链接:</strong> <a href="${drawingUrl}">${drawingUrl}</a></p>` : '',
        drawingName ? `<p><strong>图纸名称:</strong> ${drawingName}</p>` : '',
        drawingType ? `<p><strong>图纸类型:</strong> ${drawingType}</p>` : '',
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
