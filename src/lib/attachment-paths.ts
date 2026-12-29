// Old inquiries used either /uploads/ or a public/inquiries key in OSS.
// Manager links must stay on this origin even when old records contain URLs.
export function legacyDrawingName(value: string) {
  return /^\d{12,16}_[a-z0-9_.-]{1,180}\.(?:jpg|jpeg|png|gif|webp|svg|bmp|avif|pdf|docx?|xlsx?|pptx?|dwg|dxf|step|stp|iges|igs|stl|obj|zip|rar|7z|txt|csv)$/i.test(value)
}

export function managerAttachment(value: string) {
  if (typeof value !== "string" || !value || value.length > 2048 || /[\s\\\x00-\x1f]/.test(value)) return null
  if (/^\/api\/inquiry-files\/(?:local|oss)\/\d{12,16}_[a-f0-9]{32}\.[a-z0-9]{2,5}$/.test(value)) return value
  let path = value
  if (/^https?:\/\//i.test(value)) {
    try {
      path = new URL(value).pathname
    } catch {
      return null
    }
  }
  const match = /^\/(uploads|(?:api\/oss\/proxy\/)?public\/inquiries)\/([^/?#]+)$/.exec(path)
  if (!match || !legacyDrawingName(match[2])) return null
  return "/api/inquiry-files/legacy-" + (match[1] === "uploads" ? "local/" : "oss/") + match[2]
}
