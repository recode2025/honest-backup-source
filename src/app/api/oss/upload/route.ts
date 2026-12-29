import { NextRequest, NextResponse } from "next/server"
import OSS from "ali-oss"
import { Readable } from "node:stream"
import type { ReadableStream } from "node:stream/web"
import { buildDirectOssUrl, getOssConfig } from "@/lib/oss"
import { issueAttachment } from "@/lib/auth"
import { readManager } from "@/lib/session"
import { logOperation } from "@/lib/audit"
import { checkFile, parseFile, reserveUpload, uploadFailure } from "@/lib/upload-policy"
import { allowedOrigin, clientAddress } from "@/lib/request-policy"
import { rateLimit } from "@/lib/rate-limit"
import { newFileName, saveLocalFile } from "@/lib/local-storage"

const limiter = rateLimit({ interval: 60_000, uniqueTokenPerInterval: 500 })

export async function POST(request: NextRequest) {
  if (!allowedOrigin(request.headers)) return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  if (!process.env.DATABASE_URL) return NextResponse.json({ error: "Preview is read-only" }, { status: 503 })
  if (!limiter.check(10, clientAddress(request.headers))) {
    return NextResponse.json({ error: "Too many uploads" }, { status: 429 })
  }
  const release = reserveUpload()
  if (!release) return NextResponse.json({ error: "上传繁忙，请稍后重试" }, { status: 429 })
  try {
    const { file, inquiry } = await parseFile(request)
    const token = request.cookies.get("admin_token")?.value
    const user = !inquiry && token ? await readManager(token) : null
    if (!inquiry && !user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    const mime = await checkFile(file, inquiry)
    const config = await getOssConfig()
    let result
    if (!config) {
      result = await saveLocalFile(file, inquiry)
    } else {
      const name = newFileName(file)
      const key = (inquiry ? "private/inquiries/" : "uploads/") + name
      const client = new OSS(config)
      const options = {
        contentLength: file.size, timeout: 60000,
        mime: inquiry ? "application/octet-stream" : mime,
        headers: inquiry ? { "x-oss-object-acl": "private", "Content-Disposition": "attachment" } : {},
      } satisfies Partial<OSS.PutStreamOptions>
      // The SDK types incorrectly require optional callback and metadata.
      const stream = Readable.fromWeb(file.stream() as ReadableStream<Uint8Array>)
      await client.putStream(key, stream, options as OSS.PutStreamOptions)
      const url = inquiry ? "/api/inquiry-files/oss/" + name
        : config.accessMode === "direct" ? buildDirectOssUrl(config, key) : "/api/oss/proxy/" + key
      result = { url, name, status: "done" }
    }
    if (inquiry) {
      const receipt = await issueAttachment({ url: result.url, name: file.name, type: mime })
      return NextResponse.json({ ...result, receipt }, { headers: { "Cache-Control": "no-store" } })
    }
    await logOperation({
      action: "上传文件", status: 200, operator: user?.username, method: "POST", path: "/api/oss/upload",
      details: { name: result.name, size: file.size },
    })
    return NextResponse.json(result)
  } catch (error) {
    return uploadFailure(error)
  } finally {
    release()
  }
}
