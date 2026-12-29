import { strict as assert } from "node:assert"

// Read-only smoke test for the local production build. Never dump account or
// inquiry contents to a terminal or bind the check to a production database.
async function verifyApis() {
  const base = "http://127.0.0.1:" + (process.env.PORT || "3000")
  const load = (path: string) => fetch(base + path, { redirect: "manual", signal: AbortSignal.timeout(10000) })
  const config = await load("/api/config")
  assert.equal(config.status, 200)
  const settings = await config.json()
  for (const key of Object.keys(settings)) assert.doesNotMatch(key, /pass|token|secret|access_key|smtp_/i)
  assert.equal((await load("/api/manager/dashboard/stats")).status, 403)
  assert.equal((await load("/api/inquiries")).status, 401)
  assert.equal((await load("/api/auth/me")).status, 401)
  assert.equal((await load("/api/oss/sign")).status, 410)
  const home = await load("/zh")
  assert.equal(home.status, 200)
  assert.match(home.headers.get("content-security-policy") || "", /nonce-/)
  console.log("Local public page, config and access checks passed.")
}

verifyApis().catch(() => {
  console.error("Local checks failed. Verify the release server and PORT.")
  process.exitCode = 1
})
