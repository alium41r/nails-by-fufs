export function adminReturnPath(value: unknown): string {
  if (typeof value !== "string" || !/^\/admin(?:\/|\?|$)/.test(value) || /[\\\s]/.test(value)) {
    return "/admin";
  }

  const url = new URL(value, "https://admin.invalid");
  if ((url.pathname !== "/admin" && !url.pathname.startsWith("/admin/")) || url.pathname === "/admin/login") {
    return "/admin";
  }

  return `${url.pathname}${url.search}${url.hash}`;
}
