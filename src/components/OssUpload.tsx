"use client"

import Image from "next/image"
import { useRef, useState } from "react"
import { File, LoaderCircle, Upload, X } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"

type UploadItem = { url: string; name: string; type: string; receipt?: string }
interface OssUploadProps {
  value?: string | string[]
  onChange?: (url: string | string[]) => void
  maxCount?: number
  accept?: string
  allowedExtensions?: string[]
  allowedMimePrefixes?: string[]
  listType?: "text" | "picture" | "picture-card" | "picture-circle"
  onFileMetaChange?: (meta: UploadItem) => void
  onFilesChange?: (files: UploadItem[]) => void
  onUploadingChange?: (uploading: boolean) => void
  scope?: "public" | "private"
  showStyleConfig?: boolean
  locale?: string
}

const labels = {
  zh: ["选择文件", "上传失败，请稍后重试", "不支持此文件类型", "移除", "图片样式", "原图", "正在上传", "文件数量已达上限"],
  ja: ["ファイルを選択", "アップロードに失敗しました", "非対応のファイル形式です", "削除", "画像スタイル", "元の画像", "アップロード中", "ファイル数の上限に達しました"],
  en: ["Choose files", "Upload failed. Please try again.", "Unsupported file type", "Remove", "Image style", "Original", "Uploading", "File limit reached"],
}
const suffix = /-(small|medium|large|thumb|webp)$/

export default function OssUpload({
  value, onChange, maxCount = 1, accept = ".jpg,.jpeg,.png,.gif,.webp,.avif,.bmp", allowedExtensions = [],
  allowedMimePrefixes = ["image/"], listType = "picture", onFileMetaChange,
  onFilesChange, onUploadingChange, scope = "private", showStyleConfig = false, locale = "zh",
}: OssUploadProps) {
  const [pick, fail, invalid, remove, styles, original, busy, limit] = labels[locale as keyof typeof labels] || labels.zh
  const [uploaded, setUploaded] = useState<UploadItem[]>([])
  const [loading, setLoading] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const files = value === undefined ? uploaded : (Array.isArray(value) ? value : [value]).filter(Boolean).map(url =>
    uploaded.find(file => file.url === url) ?? { url, name: url.split("?")[0].split("/").pop() || "File", type: "" })
  const style = files[0]?.url.match(suffix)?.[1] || ""

  function update(items: UploadItem[]) {
    setUploaded(items)
    onChange?.(maxCount === 1 ? items[0]?.url || "" : items.map(item => item.url))
    onFilesChange?.(items)
  }

  async function upload(selection: File[]) {
    if (loading || !selection.length) return
    const available = maxCount - files.length
    if (selection.length > available) toast.warning(limit)
    setLoading(true)
    onUploadingChange?.(true)
    const next = [...files]
    try {
      for (const file of selection.slice(0, available)) {
        const ext = file.name.split(".").pop()?.toLowerCase()
        if (!file.size || file.size > 50 * 1024 * 1024 || ext === "svg" ||
          (!allowedExtensions.some(item => item.replace(/^\./, "").toLowerCase() === ext)
          && !allowedMimePrefixes.some(prefix => file.type.startsWith(prefix)))) {
          toast.error(invalid, { description: file.name })
          continue
        }
        const form = new FormData()
        form.append("file", file)
        form.append("scope", scope)
        try {
          const res = await fetch("/api/oss/upload", { method: "POST", body: form })
          const data = await res.json()
          if (res.status === 413 || res.status === 415) {
            toast.error(invalid, { description: file.name })
            continue
          }
          if (!res.ok || typeof data.url !== "string" || !data.url ||
            (scope === "public" && !data.receipt)) throw new Error(fail)
          const item = { url: data.url, name: file.name, type: file.type, receipt: data.receipt }
          next.push(item)
          onFileMetaChange?.(item)
        } catch {
          toast.error(fail, { description: file.name })
        }
      }
      if (next.length !== files.length) update(next)
    } finally {
      setLoading(false)
      onUploadingChange?.(false)
    }
  }

  return (
    <div className="grid min-w-0 gap-2" aria-busy={loading}>
      {files.map((file, index) => (
        <div key={file.url + index} className="flex min-w-0 items-center gap-3 rounded-xl bg-muted p-2 text-sm">
          {scope !== "public" && listType !== "text" && (file.type.startsWith("image/") || /\.(jpe?g|png|gif|webp|avif)($|[?-])/i.test(file.url))
            ? <Image width={52} height={52} className="size-13 rounded-lg object-cover" unoptimized src={file.url} alt="" />
            : <File className="size-5 shrink-0" aria-hidden />}
          {scope === "public" || !/^(?:\/(?![\\/])|https?:\/\/)/i.test(file.url)
            ? <span className="flex-1 truncate">{file.name}</span>
            : <a className="flex-1 truncate hover:underline" href={file.url} target="_blank" rel="noreferrer">{file.name}</a>}
          <Button type="button" disabled={loading} size="icon" variant="ghost" aria-label={remove + " " + file.name}
            onClick={() => update(files.filter((_, i) => i !== index))}><X aria-hidden /></Button>
        </div>
      ))}
      {files.length < maxCount && <>
        <input ref={input} type="file" hidden multiple={maxCount > 1} accept={accept}
          onChange={event => {
            const chosen = Array.from(event.target.files || [])
            event.target.value = ""
            void upload(chosen)
          }} />
        <Button type="button" variant="outline" className="min-h-11 w-fit" disabled={loading} onClick={() => input.current?.click()}>
          {loading ? <LoaderCircle className="motion-safe:animate-spin" /> : <Upload aria-hidden />}
          {loading ? busy : pick}
        </Button>
      </>}
      {showStyleConfig && maxCount === 1 && files[0] && !files[0].url.startsWith("/uploads/") && (
        <label className="flex items-center gap-3 text-sm">{styles}
          <select className="min-h-11 rounded-md border bg-card px-3" value={style}
            onChange={event => {
              const choice = event.target.value
              update([{ ...files[0], url: files[0].url.replace(suffix, "") + (choice ? "-" + choice : "") }])
            }}>
            <option value="">{original}</option>
            {["small", "medium", "large", "thumb", "webp"].map(name => <option key={name}>{name}</option>)}
          </select>
        </label>
      )}
    </div>
  )
}
