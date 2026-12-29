import { createReadStream } from "node:fs"
import { lstat } from "node:fs/promises"
import path from "node:path"
import { Readable } from "node:stream"
import OSS from "ali-oss"
import { getOssConfig } from "@/lib/oss"
import { managerRole } from "@/lib/session"
import { inquiryDirectory, uploadDirectory } from "@/lib/local-storage"
import { legacyDrawingName } from "@/lib/attachment-paths"
import { linkedToInquiry } from "@/lib/public-upload"
import { validDrawingName } from "@/lib/upload-policy"

type Params = Promise<{ backend: string; filename: string }>

export async function GET(_request: Request, { params }: { params: Params }) {
  if (await managerRole() !== "admin") return new Response(null, { status: 403 })
  const { backend, filename } = await params
  const legacy = backend === "legacy-local" || backend === "legacy-oss"
  if (!(legacy ? legacyDrawingName(filename) : validDrawingName(filename))) return new Response(null, { status: 404 })
  try {
    let stream: Readable
    if (backend === "local" || backend === "legacy-local") {
      let file = path.join(inquiryDirectory, filename)
      if (legacy && !await lstat(file).catch(() => null)) {
        if (!await linkedToInquiry(filename)) return new Response(null, { status: 404 })
        file = path.join(uploadDirectory, filename)
      }
      if (!(await lstat(file)).isFile()) return new Response(null, { status: 404 })
      stream = createReadStream(file)
    } else if (backend === "oss" || backend === "legacy-oss") {
      const config = await getOssConfig({ existingObject: true })
      if (!config) return new Response(null, { status: 503 })
      const prefix = legacy ? "public/inquiries/" : "private/inquiries/"
      const result = await new OSS(config).getStream(prefix + filename)
      stream = result.stream
    } else {
      return new Response(null, { status: 404 })
    }
    return new Response(Readable.toWeb(stream) as ReadableStream<Uint8Array>, {
      headers: {
        "Content-Type": "application/octet-stream",
        "Content-Disposition": 'attachment; filename="' + filename + '"',
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
        "Content-Security-Policy": "default-src 'none'; sandbox",
      },
    })
  } catch {
    return new Response(null, { status: 404 })
  }
}
