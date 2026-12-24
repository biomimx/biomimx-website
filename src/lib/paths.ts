const base = import.meta.env.BASE_URL.replace(/\/$/, '');

/** Prefixes internal paths with the base path; leaves external and anchor links untouched. */
export function href(path: string): string {
  if (/^(https?:|mailto:|tel:|#)/.test(path)) return path;
  return `${base}${path.startsWith('/') ? path : `/${path}`}`;
}

export const isExternal = (path: string) => /^https?:/.test(path);
