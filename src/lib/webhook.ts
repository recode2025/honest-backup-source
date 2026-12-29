import { lookup } from "node:dns/promises"
import { request } from "node:https"
import { BlockList } from "node:net"
import { isValidWebhookUrl } from "./security"

const reserved = new BlockList()
for (const entry of ["0.0.0.0/8", "10.0.0.0/8", "100.64.0.0/10", "127.0.0.0/8", "169.254.0.0/16",
  "172.16.0.0/12", "192.0.0.0/24", "192.0.2.0/24", "192.168.0.0/16", "198.18.0.0/15",
  "198.51.100.0/24", "203.0.113.0/24", "224.0.0.0/4", "240.0.0.0/4"]) {
  const [ip, prefix] = entry.split("/")
  reserved.addSubnet(ip, Number(prefix))
}

export async function sendWebhook(data: object) {
  const target = process.env.CONTACT_WEBHOOK_URL
  if (!target) return
  if (!isValidWebhookUrl(target)) throw new Error("Invalid webhook configuration")
  const url = new URL(target)
  // Use the checked address for this connection, retaining the hostname for
  // TLS and Host. Do not retry elsewhere or follow redirects with customer data.
  const { address } = await lookup(url.hostname, { family: 4 })
  if (reserved.check(address)) throw new Error("Webhook address unavailable")
  const body = JSON.stringify({ event: "new_inquiry", data, timestamp: new Date().toISOString() })
  await new Promise<void>((resolve, reject) => {
    const req = request(url, {
      method: "POST", family: 4, agent: false, signal: AbortSignal.timeout(5000),
      lookup: (_host, _options, done) => done(null, address, 4),
      headers: { "Content-Type": "application/json", "Content-Length": Buffer.byteLength(body) },
    }, res => {
      res.resume()
      if (res.statusCode && res.statusCode >= 200 && res.statusCode < 300) resolve()
      else reject(new Error("Webhook delivery failed"))
    })
    req.on("error", reject)
    req.end(body)
  })
}
