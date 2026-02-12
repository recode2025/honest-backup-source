import nodemailer from 'nodemailer';
import { prisma } from '@/lib/prisma';

export async function sendEmail(options: {
  to?: string;
  subject: string;
  html: string;
  text?: string;
}) {
  try {
    const settings = await prisma.siteSetting.findMany({
      where: {
        key: {
          in: ['smtp_host', 'smtp_port', 'smtp_user', 'smtp_pass', 'smtp_from', 'smtp_to']
        }
      }
    });

    const config = settings.reduce((acc, setting) => {
      acc[setting.key] = setting.value;
      return acc;
    }, {} as Record<string, string>);

    if (!config.smtp_host || !config.smtp_user || !config.smtp_pass) {
      console.warn('SMTP settings are missing. Email not sent.');
      return false;
    }

    const transporter = nodemailer.createTransport({
      host: config.smtp_host,
      port: parseInt(config.smtp_port || '465'),
      secure: parseInt(config.smtp_port || '465') === 465, // true for 465, false for other ports
      auth: {
        user: config.smtp_user,
        pass: config.smtp_pass,
      },
    });

    const to = options.to || config.smtp_to;
    if (!to) {
        console.warn('No recipient email specified. Email not sent.');
        return false;
    }

    const info = await transporter.sendMail({
      from: config.smtp_from || config.smtp_user,
      to,
      subject: options.subject,
      text: options.text || options.html.replace(/<[^>]*>?/gm, ''),
      html: options.html,
    });

    console.log('Message sent: %s', info.messageId);
    return true;
  } catch (error) {
    console.error('Error sending email:', error);
    return false;
  }
}
