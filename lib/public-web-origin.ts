export function getPublicWebOrigin(configured: string | undefined): string | null {
  const value = configured?.trim();
  if (!value) return null;

  try {
    const url = new URL(value);
    if (url.username || url.password || url.pathname !== '/' || url.search || url.hash) return null;
    return url.origin;
  } catch {
    return null;
  }
}
