import timers from 'node:timers/promises';

const SHORT_LINK = /^https:\/\/(maps\.app\.goo\.gl|goo\.gl\/maps)\//;
const MAX_CACHED_LINKS = 10_000;
const RETRY_DELAYS_MS = [500, 1000, 2000];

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

  const expandedLink = await requestExpandedLink(shortLink);
  if (!expandedLink) {
    return link;
  }

  cacheExpandedLink(shortLink, expandedLink);
  return expandedLink;
}

async function requestExpandedLink(shortLink: string): Promise<string | null> {
  let status = 0;

  for (const delay of [0, ...RETRY_DELAYS_MS]) {
    await timers.setTimeout(delay);

    const response = await fetch(shortLink, {
      redirect: 'manual',
      signal: AbortSignal.timeout(5000),
    });

    const expandedLink = response.headers.get('location');
    if (expandedLink) {
      return expandedLink;
    }

    status = response.status;
  }

  console.warn(`Could not expand ${shortLink}: HTTP ${status}`);
  return null;
}

function cacheExpandedLink(shortLink: string, expandedLink: string): void {
  if (expandedLinks.size >= MAX_CACHED_LINKS) {
    const [oldestLink] = expandedLinks.keys();
    expandedLinks.delete(oldestLink);
  }

  expandedLinks.set(shortLink, expandedLink);
}
