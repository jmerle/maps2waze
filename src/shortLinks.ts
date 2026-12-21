const SHORT_LINK = /^https:\/\/(maps\.app\.goo\.gl|goo\.gl\/maps)\//;
const MAX_CACHED_LINKS = 10_000;

const expandedLinks = new Map<string, string>();

export async function expandMapsLink(link: string): Promise<string> {
  if (!SHORT_LINK.test(link)) {
    return link;
  }

  const { origin, pathname } = new URL(link);
  const shortLink = `${origin}${pathname}`;

  const cachedLink = expandedLinks.get(shortLink);
  if (cachedLink) {
    return cachedLink;
  }

  const response = await fetch(shortLink, {
    redirect: 'manual',
    signal: AbortSignal.timeout(5000),
  });

  const expandedLink = response.headers.get('location');
  if (!expandedLink) {
    return link;
  }

  cacheExpandedLink(shortLink, expandedLink);
  return expandedLink;
}

function cacheExpandedLink(shortLink: string, expandedLink: string): void {
  if (expandedLinks.size >= MAX_CACHED_LINKS) {
    const [oldestLink] = expandedLinks.keys();
    expandedLinks.delete(oldestLink);
  }

  expandedLinks.set(shortLink, expandedLink);
}
