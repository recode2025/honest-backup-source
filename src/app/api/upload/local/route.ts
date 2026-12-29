import { managerRole } from "@/lib/session"
import { saveLocalFile } from "@/lib/local-storage"
import { parseFile, checkFile, reserveUpload, uploadFailure } from "@/lib/upload-policy"

export async function POST(request: Request) {
  if (!await managerRole()) return Response.json({ error: "Unauthorized" }, { status: 401 })
  const release = reserveUpload()
  if (!release) return Response.json({ error: "上传繁忙，请稍后重试" }, { status: 429 })
  try {
    const { file } = await parseFile(request)
    await checkFile(file, false)
    return Response.json(await saveLocalFile(file))
  } catch (error) {
    return uploadFailure(error)
  } finally {
    release()
  }
}
