import nodemailer from "nodemailer"
import type { MailSettings } from "./mail-settings"

type Message = { subject: string; text: string; html?: string; replyTo?: string }

export async function deliverMail(config: MailSettings, { subject, text, html, replyTo }: Message) {
  const { status, host, port, user, pass, from, secure } = config
  if (!status.ready || /[\r\n]/.test(subject + (replyTo || "") + from + status.recipient)) {
    throw new Error("Invalid email configuration")
  }

  const transport = nodemailer.createTransport({
    host, port, secure, requireTLS: !secure,
    auth: user ? { user, pass } : undefined,
    disableFileAccess: true, disableUrlAccess: true,
    connectionTimeout: 7000, greetingTimeout: 7000, socketTimeout: 15000,
  })
  try {
    await transport.sendMail({
      from: { name: "", address: from },
      to: { name: "", address: status.recipient },
      replyTo: replyTo ? { name: "", address: replyTo } : undefined,
      subject, text, html,
    })
  } finally {
    transport.close()
  }
}
