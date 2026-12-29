"use client"

import { useState, useEffect, forwardRef, useImperativeHandle, useEffectEvent } from "react"
import { LoaderCircle, RefreshCw } from "lucide-react"
import { Input } from "@/components/ui/input"

interface CaptchaProps {
  onTokenChange: (token: string) => void
  onInputChange: (value: string) => void
  locale?: string
  id?: string
}
export interface CaptchaRef { refresh: () => void }

const Captcha = forwardRef<CaptchaRef, CaptchaProps>(function Captcha({
  onTokenChange, onInputChange, locale = "zh", id = "captchaInput",
}, ref) {
  const [svg, setSvg] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)
  const [input, setInput] = useState("")
  const label = locale === "en" ? "Image code" : locale === "ja" ? "認証コード" : "验证码"
  const refreshLabel = locale === "en" ? "Get a new code" : locale === "ja" ? "コードを更新" : "刷新验证码"
  const loaded = useEffectEvent((token: string) => onTokenChange(token))

  function refresh() {
    setInput("")
    onInputChange("")
    onTokenChange("")
    setSvg(null)
    setAttempt(value => value + 1)
  }
  useImperativeHandle(ref, () => ({ refresh }))

  useEffect(() => {
    const controller = new AbortController()
    fetch("/api/auth/captcha", { cache: "no-store", signal: controller.signal })
      .then(res => res.json())
      .then(data => {
        if (!data.svg || !data.token) throw new Error("Captcha unavailable")
        if (!controller.signal.aborted) {
          setSvg(data.svg)
          loaded(data.token)
        }
      })
      .catch(() => { if (!controller.signal.aborted) setSvg("") })
    return () => controller.abort()
  }, [attempt])

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Input aria-label={label} placeholder={label} maxLength={4} required autoComplete="off"
        className="h-12 min-w-24 flex-1" id={id} name="captchaInput" value={input}
        onChange={event => { setInput(event.target.value); onInputChange(event.target.value) }} />
      <button type="button" className="flex h-12 min-w-32 items-center justify-center gap-1 rounded-xl border bg-white px-1 text-sm text-slate-700 hover:border-primary"
        disabled={svg === null} aria-label={refreshLabel} title={refreshLabel} onClick={refresh}>
        {svg === null ? <LoaderCircle className="size-5 motion-safe:animate-spin" /> : <>
          {svg ? <span aria-hidden className="block h-10 w-[120px] bg-center bg-no-repeat"
            style={{ backgroundImage: 'url("data:image/svg+xml,' + encodeURIComponent(svg) + '")' }} /> : refreshLabel}
          <RefreshCw aria-hidden className="mr-1 size-4" />
        </>}
      </button>
    </div>
  )
})

export default Captcha
