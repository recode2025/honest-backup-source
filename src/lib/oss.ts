import { prisma } from "@/lib/prisma"
import { httpsOrigin } from "./media-policy"

export interface OssConfig {
  secure: true
  accessKeyId: string
  accessKeySecret: string
  bucket: string
  region: string
  endpoint?: string
  customDomain?: string
  accessMode: "direct" | "proxy"
}

const keys = ["oss_access_key_id", "oss_access_key_secret", "oss_bucket", "oss_region",
  "oss_domain", "oss_access_mode", "storage_provider"]

export async function getOssConfig(options: { existingObject?: boolean } = {}): Promise<OssConfig | null> {
  const entries = process.env.DATABASE_URL ? await prisma.siteSetting.findMany({
    where: { key: { in: keys } }, select: { key: true, value: true },
  }) : []
  const stored = Object.fromEntries(entries.map(({ key, value }) => [key, value]))
  // Changing the destination for new uploads must not revoke access to earlier files.
  if (!options.existingObject && stored.storage_provider === "local") return null

  const env = process.env
  const useStored = stored.oss_access_key_id && stored.oss_access_key_secret && stored.oss_bucket && stored.oss_region
  const accessKeyId = useStored ? stored.oss_access_key_id : env.OSS_ACCESS_KEY_ID
  const accessKeySecret = useStored ? stored.oss_access_key_secret : env.OSS_ACCESS_KEY_SECRET
  const bucket = useStored ? stored.oss_bucket : env.OSS_BUCKET
  const group = useStored ? stored.oss_region : env.OSS_REGION
  if (!accessKeyId || !accessKeySecret || !bucket || !group) {
    if (stored.storage_provider === "oss") throw new Error("Incomplete storage configuration")
    return null
  }
  const region = group.startsWith("oss-") ? group : "oss-" + group
  if (!/^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$/.test(bucket) || !/^oss-[a-z0-9-]{2,60}$/.test(region)) {
    throw new Error("Invalid storage configuration")
  }
  const override = !useStored && env.OSS_ENDPOINT
  const endpoint = override ? httpsOrigin(override.includes("://") ? override : "https://" + override) : undefined
  if (override && !endpoint) throw new Error("OSS endpoint requires HTTPS")
  const customDomain = httpsOrigin(stored.oss_domain || env.OSS_CUSTOM_DOMAIN) || undefined
  return {
    secure: true, accessKeyId, accessKeySecret, bucket, region, endpoint: endpoint || undefined, customDomain,
    accessMode: (stored.oss_access_mode || env.OSS_ACCESS_MODE) === "proxy" ? "proxy" : "direct",
  }
}

export function buildDirectOssUrl(config: OssConfig, key: string) {
  const origin = config.customDomain || "https://" + config.bucket + "." + config.region + ".aliyuncs.com"
  return origin + "/" + key.replace(/^\//, "")
}
