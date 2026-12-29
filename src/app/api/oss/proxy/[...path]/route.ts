import { servePublicImage } from "@/lib/oss-media"

export async function GET(request: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const { path } = await params
  return servePublicImage(path.join("/"), new URL(request.url).searchParams.get("x-oss-process"))
}
