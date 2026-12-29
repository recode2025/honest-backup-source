// bcrypt limits the encoded input to 72 bytes, including non-ASCII characters.
export function getPasswordError(password: string) {
  if (password.length < 8 || password.length > 64) return "密码长度需为 8 至 64 位"
  if (new TextEncoder().encode(password).length > 72) return "密码的 UTF-8 长度最多为 72 字节"
  if (!/[A-Z]/.test(password)) return "请加入大写字母"
  if (!/[a-z]/.test(password)) return "请加入小写字母"
  if (!/\d/.test(password)) return "请加入数字"
  if (!/[^A-Za-z0-9]/.test(password)) return "请加入特殊字符"
  return ""
}

export function validRole(role: unknown): role is "ADMIN" | "EDITOR" {
  return role === "ADMIN" || role === "EDITOR"
}
