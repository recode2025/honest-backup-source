import { hasLocale } from "next-intl"
import { routing } from "@/i18n/routing"
import { searchIndex } from "@/lib/catalog"

export async function GET(request: Request) {
  const locale = new URL(request.url).searchParams.get("locale")
  if (!hasLocale(routing.locales, locale)) return Response.json({ error: "Invalid locale" }, { status: 400 })
  try {
    return Response.json(await searchIndex(locale), { headers: { "Cache-Control": "no-store" } })
  } catch (error) {
    console.error("Could not load the search index", error)
    return Response.json({ error: "Search unavailable" }, { status: 503 })
  }
}
