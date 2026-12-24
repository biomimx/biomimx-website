import { href } from './paths';
import { site } from './site';

interface Crumb {
  label: string;
  url: string;
}

/** schema.org breadcrumb for a page: its parents, then the page itself. */
export function breadcrumbLd(base: URL | undefined, crumbs: Crumb[], current: Crumb) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [{ label: 'Home', url: '/' }, ...crumbs, current].map((c, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: c.label,
      item: new URL(href(c.url), base).href,
    })),
  };
}

export const organizationRef = { '@type': 'Organization', name: site.legalName, url: 'https://www.biomimx.com/' };
