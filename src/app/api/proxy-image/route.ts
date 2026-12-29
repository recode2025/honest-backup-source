import { servePublicImage } from "@/lib/oss-media"

export async function GET(request: Request) {
  const query = new URL(request.url).searchParams
  return servePublicImage(query.get("key") || "", query.get("x-oss-process"))
}
