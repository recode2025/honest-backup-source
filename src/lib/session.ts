import { cookies, headers } from "next/headers"
import { verifyManager } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { allowedOrigin } from "@/lib/request-policy"

// A signed role is only a snapshot. Recheck the account at the data boundary.
// The account version also revokes active cookies after logout or password reset.
export async function validateSession(token: string) {
  const payload = await verifyManager(token)
  if (!payload || typeof payload.id !== "number" || !Number.isSafeInteger(payload.id) ||
      typeof payload.version !== "number" || typeof payload.username !== "string") return null
  const user = await prisma.user.findUnique({
    where: { id: payload.id },
    select: { id: true, username: true, role: true, updatedAt: true },
  })
  if (!user || user.username !== payload.username || payload.role !== user.role.toLowerCase() ||
      user.updatedAt.getTime() !== payload.version) return null
  return { id: user.id, username: user.username, role: payload.role, version: payload.version }
}

export async function readManager(token: string) {
  if (!allowedOrigin(await headers())) return null
  return validateSession(token)
}

export async function managerRole() {
  const token = (await cookies()).get("admin_token")?.value
  return token ? (await readManager(token))?.role ?? null : null
}
