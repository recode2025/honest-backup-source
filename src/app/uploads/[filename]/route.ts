import path from "node:path"
import { createReadStream } from "node:fs"
import { lstat } from "node:fs/promises"
import { Readable } from "node:stream"
import { uploadDirectory } from "@/lib/local-storage"
import { imageMimes as imageTypes } from "@/lib/upload-policy"
import { isPublicUpload } from "@/lib/public-upload"

// The production server indexes public/ at startup. Files added afterwards
// must also be available immediately, without restarting the application.
export async function GET(_request: Request, { params }: { params: Promise<{ filename: string }> }) {
  const { filename } = await params
  const ext = filename.split(".").pop()?.toLowerCase()
  if (!ext || !await isPublicUpload(filename)) {
    return new Response(null, { status: 404 })
  }
  const file = path.join(uploadDirectory, filename)
  const stat = await lstat(file).catch(() => null)
  if (!stat?.isFile()) return new Response(null, { status: 404 })
  const stream = Readable.toWeb(createReadStream(file)) as ReadableStream<Uint8Array>
  return new Response(stream, {
    headers: {
      "Content-Type": imageTypes[ext],
      "Content-Disposition": "inline",
      "Content-Length": String(stat.size),
    },
  })
}
