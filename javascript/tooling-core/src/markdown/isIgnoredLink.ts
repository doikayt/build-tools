/**
 * True when `href` matches an ignore-list entry. An entry containing "://" is
 * a URL prefix (matched on a path boundary); any other entry is a domain that
 * matches the host itself and its subdomains.
 */
export function isIgnoredLink(href: string, ignoreLinks: string[]): boolean {
  let host: string;
  try {
    host = new URL(href).hostname.toLowerCase();
  } catch {
    return false;
  }

  return ignoreLinks.some((entry) => {
    const e = entry.trim();
    if (e === "") return false;
    if (e.includes("://")) {
      if (href === e) return true;
      const base = e.endsWith("/") ? e : `${e}/`;
      return (
        href.startsWith(base) ||
        href.startsWith(`${e}?`) ||
        href.startsWith(`${e}#`)
      );
    }
    const d = e.toLowerCase();
    return host === d || host.endsWith(`.${d}`);
  });
}
