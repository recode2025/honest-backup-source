// Only carry the two supported destinations across the login screen.
// No user-provided URL is followed.
function validInquiry(value: string | null) {
  return value && /^[1-9][0-9]{0,9}$/.test(value) && Number(value) <= 2147483647
}

export function loginPage(pathname: string, search: URLSearchParams) {
  const id = search.get("id")
  if (pathname === "/manager/inquiries" && validInquiry(id)) return "/manager/login?inquiry=" + id
  if (pathname === "/manager/settings" && search.get("section") === "email") return "/manager/login?settings=email"
  return "/manager/login"
}

export function afterLogin(role: string, search: URLSearchParams) {
  if (role !== "admin") return "/manager/products"
  const id = search.get("inquiry")
  if (validInquiry(id)) return "/manager/inquiries?id=" + id
  if (search.get("settings") === "email") return "/manager/settings?section=email"
  return "/manager/dashboard"
}
