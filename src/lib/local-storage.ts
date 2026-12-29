import path from "node:path"
import { mkdir, unlink } from "node:fs/promises"
import { createWriteStream } from "node:fs"
import { Writable } from "node:stream"
import { randomUUID } from "node:crypto"

// In a standalone release, keep runtime files outside the versioned build.
const root = process.env.MEDIA_ROOT
export const uploadDirectory = root ? path.resolve(root, "uploads") : path.join(process.cwd(), "public", "uploads")
export const inquiryDirectory = root ? path.resolve(root, "inquiries") : path.join(process.cwd(), ".private", "inquiries")

export function newFileName(file: File) {
  return Date.now() + "_" + randomUUID().replaceAll("-", "") + "." + file.name.split(".").pop()!.toLowerCase()
}

export async function saveLocalFile(file: File, inquiry = false) {
  const name = newFileName(file)
  const directory = inquiry ? inquiryDirectory : uploadDirectory
  const relative = path.relative(path.resolve("public"), directory)
  if (inquiry && !path.isAbsolute(relative) && !relative.startsWith(".." + path.sep)) {
    throw new Error("Private files must be stored outside public/")
  }
  await mkdir(directory, { recursive: true, mode: inquiry ? 0o700 : 0o755 })
  const target = path.join(directory, name)
  const writer = createWriteStream(target, { flags: "wx", mode: inquiry ? 0o600 : 0o644 })
  try {
    await file.stream().pipeTo(Writable.toWeb(writer))
  } catch (error) {
    if (writer.bytesWritten) await unlink(target).catch(() => {})
    throw error
  }
  return { name, url: (inquiry ? "/api/inquiry-files/local/" : "/uploads/") + name, status: "done" }
}
