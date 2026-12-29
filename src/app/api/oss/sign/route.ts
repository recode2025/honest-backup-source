// All uploaders use server-side validation and storage. No browser receives
// bucket credentials or an unrestricted direct-upload policy.
export function GET() {
  return Response.json({ error: "Use POST /api/oss/upload" }, { status: 410 })
}
