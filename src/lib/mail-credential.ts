import { hkdfSync } from "node:crypto"
import { CompactEncrypt, compactDecrypt } from "jose"

const prefix = "smtp-jwe-v1:"

function credentialKey() {
  const root = process.env.SMTP_SETTINGS_KEY || process.env.JWT_SECRET
  // An ephemeral dev session key cannot recover saved SMTP credentials after a restart.
  if (!root || Buffer.byteLength(root.trim()) < 32 || root === "your-secret-key-change-this-in-prod") {
    throw new Error("Missing durable mail key")
  }
  return new Uint8Array(hkdfSync("sha256", root, "", "honest:settings:smtp_pass:v1", 32))
}

export async function protectMailPassword(value: string) {
  if (!value) return ""
  const token = await new CompactEncrypt(new TextEncoder().encode(value))
    .setProtectedHeader({ alg: "dir", enc: "A256GCM" })
    .encrypt(credentialKey())
  return prefix + token
}

export async function readMailPassword(value: string) {
  // Legacy values are replaced with encrypted credentials upon the next password edit.
  if (!value.startsWith(prefix)) return value
  try {
    const { plaintext } = await compactDecrypt(value.slice(prefix.length), credentialKey(), {
      keyManagementAlgorithms: ["dir"], contentEncryptionAlgorithms: ["A256GCM"],
    })
    return new TextDecoder().decode(plaintext)
  } catch {
    return null
  }
}
