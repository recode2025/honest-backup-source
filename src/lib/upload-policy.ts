import { limitedBody, RequestError } from "./request-policy"

export const MAX_UPLOAD = 50 * 1024 * 1024
// The multipart parser owns the complete File until it has been stored.
// Bound simultaneous memory use across the local and OSS handlers.
const pool = globalThis as typeof globalThis & { activeUploads?: number }
export function reserveUpload() {
  if ((pool.activeUploads ?? 0) >= 2) return null
  pool.activeUploads = (pool.activeUploads ?? 0) + 1
  return () => { pool.activeUploads = Math.max(0, (pool.activeUploads ?? 1) - 1) }
}
export const imageMimes: Record<string, string> = {
  jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", gif: "image/gif",
  webp: "image/webp", avif: "image/avif", bmp: "image/bmp",
}
const cad = new Set(["dwg", "dxf", "step", "stp", "iges", "igs", "stl", "obj"])

export function validDrawingName(name: string) {
  const ext = name.split(".").pop() || ""
  return /^\d{12,16}_[a-f0-9]{32}\.[a-z0-9]{2,5}$/.test(name) && (Object.hasOwn(imageMimes, ext) || cad.has(ext))
}

export async function parseFile(request: Request) {
  if (!/^multipart\/form-data;/i.test(request.headers.get("content-type") || "")) {
    throw new RequestError(415, "需要 multipart/form-data 文件")
  }
  const form = await limitedBody(request, MAX_UPLOAD + 64 * 1024).formData()
    .catch(error => { throw error instanceof RequestError ? error : new RequestError(400, "文件格式无效") })
  const file = form.get("file")
  if (!(file instanceof File) || form.getAll("file").length !== 1) throw new RequestError(400, "请一次上传一个文件")
  const inquiry = form.get("scope") === "public"
  return { file, inquiry }
}

// Public media must be raster images. Technical drawings are never displayed
// inline and are stored separately from website assets.
export async function checkFile(file: File, inquiry: boolean) {
  if (!file.size || file.size > MAX_UPLOAD) throw new RequestError(413, "文件不能为空或超过 50 MB")
  if (!/^[^/\\\x00-\x1f\x7f]{1,200}\.[a-z0-9]{2,5}$/i.test(file.name)) throw new RequestError(400, "文件名无效")
  const ext = file.name.split(".").pop()!.toLowerCase()
  const raw = Buffer.from(await file.slice(0, 4096).arrayBuffer())
  const prefix = raw.toString("latin1")
  const valid: Record<string, boolean> = {
    jpg: raw.subarray(0, 3).toString("hex") === "ffd8ff",
    jpeg: raw.subarray(0, 3).toString("hex") === "ffd8ff",
    png: raw.subarray(0, 8).toString("hex") === "89504e470d0a1a0a" && prefix.slice(12, 16) === "IHDR",
    gif: /^GIF8[79]a/.test(prefix),
    webp: prefix.startsWith("RIFF") && prefix.slice(8, 12) === "WEBP",
    avif: /^ftypavi[fs]/.test(prefix.slice(4)),
    bmp: raw.length >= 26 && prefix.startsWith("BM") && raw.readUInt32LE(2) === file.size,
  }
  if (Object.hasOwn(valid, ext) && valid[ext]) return imageMimes[ext]
  if (inquiry && cad.has(ext)) {
    const text = raw.toString("utf8").trimStart()
    const matches: Record<string, boolean> = {
      dwg: /^AC\d{4}/.test(prefix),
      dxf: /^AutoCAD Binary DXF/.test(prefix) || /^0\s+(SECTION|EOF|COMMENT)\b/im.test(text),
      stp: /^ISO-10303-21\s*;/i.test(text),
      step: /^ISO-10303-21\s*;/i.test(text),
      igs: /^.{72}S\s*\d/m.test(text),
      iges: /^.{72}S\s*\d/m.test(text),
      stl: /^solid\b/i.test(text) || (raw.length >= 84 && 84 + raw.readUInt32LE(80) * 50 === file.size),
      obj: /^(?:v|vn|vt|f|mtllib|o|g)\s+\S/im.test(text),
    }
    if (matches[ext]) return "application/octet-stream"
  }
  throw new RequestError(415, "文件格式不受支持或与扩展名不符")
}

export function uploadFailure(error: unknown) {
  if (error instanceof RequestError) return Response.json({ error: error.message }, { status: error.status })
  return Response.json({ error: "文件保存失败，请检查存储配置" }, { status: 500 })
}
