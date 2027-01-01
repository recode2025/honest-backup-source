import { randomUUID } from 'node:crypto'
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import OSS from 'ali-oss'
import sharp from 'sharp'
import { ApiError, requireValid } from './api'
import { getOssConfig } from './oss'
import { validLink } from './links'
import { prisma } from './prisma'

export const uploads = path.resolve(/* turbopackIgnore: true */ process.env.UPLOAD_DIR || '.local/uploads')
const limit = 16 * 1024 * 1024

async function prepare(file: File) {
  try {
    const image = sharp(Buffer.from(await file.arrayBuffer()), { limitInputPixels: 36000000, failOn: 'warning' })
    const meta = await image.metadata()
    if (!['png', 'jpeg', 'webp', 'avif', 'heif'].includes(meta.format || '') || (meta.pages || 1) > 1) throw new Error()
    return await image.rotate().resize({ width: 2400, height: 2400, fit: 'inside', withoutEnlargement: true }).webp({ quality: 87 }).toBuffer({ resolveWithObject: true })
  } catch { throw new ApiError('请选用 3600 万像素以内的 JPG、PNG、WebP 或 AVIF 静态图片') }
}

export async function savePhoto(request: Request) {
  requireValid(Number(request.headers.get('content-length')) <= limit + 64 * 1024, '图片不能超过 16 MB', 413)
  const form = await request.formData().catch(() => { throw new ApiError('上传格式不正确') })
  const file = form.get('file')
  requireValid(file instanceof File && file.size && file.size <= limit, '请选择不超过 16 MB 的图片')
  const { data, info } = await prepare(file)
  const config = await getOssConfig()
  const filename = randomUUID() + '.webp'
  let url = '/api/assets/' + filename
  if (config) {
    const object = 'uploads/' + filename
    url = (config.proxy ? '/api/oss/proxy' : config.domain) + '/' + object
    requireValid(validLink(url), '请检查 OSS 域名')
    await new OSS(config.client).put(object, data, { mime: 'image/webp' })
  } else {
    await mkdir(uploads, { recursive: true, mode: 0o700 })
    await writeFile(path.join(uploads, filename), data, { flag: 'wx', mode: 0o600 })
  }
  return prisma.mediaAsset.create({ data: {
    url, folder: 'uploads', name: path.basename(file.name).replace(/\p{Cc}/gu, '').slice(0, 180) || filename,
    width: info.width, height: info.height, size: data.byteLength,
  } })
}

export const imageHeaders = {
  'Cache-Control': 'public, max-age=31536000, immutable', 'Content-Type': 'image/webp',
  'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': "default-src 'none'",
}

export async function readOssPhoto(key: string) {
  requireValid(/^uploads\/[\w-]+(?:\/[\w-]+)*\.(?:webp|jpe?g|png|avif)$/i.test(key), '找不到图片', 404)
  const config = await getOssConfig()
  requireValid(config, '未配置存储服务', 404)
  const asset = await prisma.mediaAsset.findUnique({ where: { url: '/api/oss/proxy/' + key }, select: { id: true } })
  requireValid(asset, '找不到图片', 404)
  const { content } = await new OSS(config.client).get(key)
  return new Response(new Uint8Array(content as Buffer), { headers: imageHeaders })
}
