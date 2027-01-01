'use client'

import { useCallback, useEffect, useState } from 'react'

export async function request<T = unknown>(url: string, method = 'GET', body?: unknown, signal?: AbortSignal): Promise<T> {
  const form = body instanceof FormData
  const response = await fetch(url, {
    method, signal, cache: 'no-store',
    headers: form || body === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: form ? body : body === undefined ? undefined : JSON.stringify(body),
  })
  if (response.status === 401) window.location.replace('/manager/login')
  const json = await response.json().catch(() => null)
  if (!response.ok || json === null) throw new Error(json?.error || '请求失败，请稍后再试')
  return json as T
}

export function useResource<T>(url: string) {
  const [version, setVersion] = useState(0)
  const reload = useCallback(() => setVersion(v => v + 1), [])
  const [result, setResult] = useState<{ url: string; version: number; data?: T; error?: string }>()
  useEffect(() => {
    const controller = new AbortController()
    request<T>(url, 'GET', undefined, controller.signal)
      .then(data => { if (!controller.signal.aborted) setResult({ data, url, version }) })
      .catch(error => { if (!controller.signal.aborted) setResult({ url, error: failure(error), version }) })
    return () => controller.abort()
  }, [url, version])
  const waiting = result?.url !== url || result.version !== version
  return { data: result?.data, error: waiting ? undefined : result?.error, loading: waiting, reload }
}

export type Listing<T> = { data: T[]; total: number }
export const failure = (error: unknown) => error instanceof Error ? error.message : '操作失败，请重试'
export const stamp = (iso: string) => new Date(iso).toLocaleString('sv-SE', { timeZone: 'Asia/Shanghai' }).slice(0, 16)
export const fileSize = (bytes: number) => bytes < 1048576 ? Math.ceil(bytes / 1024) + ' KB' : (bytes / 1048576).toFixed(1) + ' MB'
