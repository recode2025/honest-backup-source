import { mkdtemp, writeFile, unlink, rmdir } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { spawn } from "node:child_process"
import { Readable } from "node:stream"

// Keep the connection URL (and all other application secrets) out of argv.
// pg_dump understands libpq environment variables, not Prisma's URL options.
export function dumpEnvironment(connection: string): NodeJS.ProcessEnv {
  const url = new URL(connection)
  if (!["postgres:", "postgresql:"].includes(url.protocol) || !url.hostname || !url.pathname.slice(1)) {
    throw new Error("Invalid database configuration")
  }
  const env: NodeJS.ProcessEnv = {
    NODE_ENV: process.env.NODE_ENV, PATH: process.env.PATH, SystemRoot: process.env.SystemRoot, HOME: process.env.HOME,
    PGHOST: url.hostname.replace(/^\[|\]$/g, ""), PGPORT: url.port || "5432",
    PGDATABASE: decodeURIComponent(url.pathname.slice(1)),
    PGUSER: decodeURIComponent(url.username),
    PGCONNECT_TIMEOUT: "10", PGCLIENTENCODING: "UTF8",
  }
  for (const option of ["sslmode", "sslrootcert", "sslcert", "sslkey", "channel_binding"]) {
    const key = "PG" + option.toUpperCase().replace("_", "")
    const value = url.searchParams.get(option) || process.env[key]
    if (value) env[key] = value
  }
  return env
}

export async function databaseDump(connection: string, signal: AbortSignal) {
  const env = dumpEnvironment(connection)
  const password = decodeURIComponent(new URL(connection).password)
  if (/[\r\n\0]/.test(password)) throw new Error("Unsupported password format")
  const directory = await mkdtemp(join(tmpdir(), "honest-pg-"))
  const passfile = join(directory, "pgpass")
  const cleanup = async () => {
    await unlink(passfile).catch(() => {})
    await rmdir(directory).catch(() => {})
  }
  // A private file is removed as soon as pg_dump exits. Avoid PGPASSWORD,
  // which may be visible in process inspection tools.
  const start = async () => {
    await writeFile(passfile, "*:*:*:*:" + password.replace(/[:\\]/g, ch => "\\" + ch) + "\n", { mode: 0o600, flag: "wx" })
    env.PGPASSFILE = passfile
    return spawn("pg_dump", ["--no-password", "--format=plain"], {
      env, windowsHide: true, stdio: ["ignore", "pipe", "ignore"], signal,
    })
  }
  const child = await start().catch(async error => {
    await cleanup()
    throw error
  })
  const finished = new Promise<boolean>(resolve => {
    child.once("error", () => resolve(false))
    child.once("close", code => { void cleanup().then(() => resolve(code === 0)) })
  })
  // Wait for actual output before sending an HTTP success. Stream the rest with
  // backpressure, and fail the download if the process exits unsuccessfully.
  const chunks = child.stdout[Symbol.asyncIterator]()
  try {
    const first = await chunks.next()
    if (first.done) throw new Error("Backup failed to start")
    async function* body() {
      try {
        yield first.value
        for await (const chunk of chunks) yield chunk
        if (!await finished) throw new Error("Backup incomplete")
      } finally {
        if (child.exitCode === null && !child.killed) child.kill()
      }
    }
    return Readable.toWeb(Readable.from(body(), { objectMode: false })) as ReadableStream<Uint8Array>
  } catch {
    if (child.exitCode === null && !child.killed) child.kill()
    throw new Error("Database backup unavailable")
  }
}
