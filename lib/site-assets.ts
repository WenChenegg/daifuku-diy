export function siteAsset(src: string) {
  if (!src.startsWith('/') || src.startsWith('//')) return src;
  return (process.env.NEXT_PUBLIC_PAGES_BASE_PATH || '') + src;
}
