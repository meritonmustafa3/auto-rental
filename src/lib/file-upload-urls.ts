export function getLicenseAdminPath(storedKey: string): string {
  return `/api/admin/files/licenses/${encodeURIComponent(storedKey)}`;
}

export function isPrivateLicenseKey(stored: string): boolean {
  return !stored.startsWith("http") && !stored.startsWith("/uploads/");
}

export function resolveLicenseHref(stored: string): string {
  if (stored.startsWith("http") || stored.startsWith("/uploads/")) {
    return stored;
  }
  return getLicenseAdminPath(stored);
}
