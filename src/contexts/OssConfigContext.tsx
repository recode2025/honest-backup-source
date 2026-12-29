"use client"

import { createContext, useContext, type ReactNode } from "react"

interface OssConfig {
  accessMode: "direct" | "proxy"
  customDomain?: string
  isLoading: boolean
}
const OssConfigContext = createContext<OssConfig>({ accessMode: "direct", isLoading: false })
export const useOssConfig = () => useContext(OssConfigContext)

export function OssConfigProvider({ children, initialMode, domain }: {
  children: ReactNode; initialMode?: string; domain?: string
}) {
  return (
    <OssConfigContext.Provider value={{
      accessMode: initialMode === "proxy" ? "proxy" : "direct", customDomain: domain, isLoading: false,
    }}>
      {children}
    </OssConfigContext.Provider>
  )
}
