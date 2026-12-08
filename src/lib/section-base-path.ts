export const BI_PRODUCT_PREFIXES = ['/bi-package', '/bi-lite'] as const;
export type BiProductPrefix = (typeof BI_PRODUCT_PREFIXES)[number];

export function getSectionBasePath(pathname: string): BiProductPrefix | '' {
  return BI_PRODUCT_PREFIXES.find(prefix => pathname === prefix || pathname.startsWith(`${prefix}/`)) ?? '';
}

export function withSectionBasePath(basePath: string, href: string): string {
  if (!basePath) return href;
  return `${basePath}${href}`;
}
