import type { Destination, Destinations } from './destination.ts';

export function createWazeSearchUrl(destinations: Destinations): string {
  return createIntentUrl(createParameters(destinations.search));
}

export function createWazeNavigationUrl(destinations: Destinations): string {
  return createIntentUrl(
    `${createParameters(destinations.navigation)}&navigate=yes`,
  );
}

function createIntentUrl(parameters: string): string {
  const deepLink = `waze.com/ul?${parameters}`;
  const fallbackUrl = encodeURIComponent(`https://${deepLink}`);

  return `intent://${deepLink}#Intent;scheme=https;package=com.waze;S.browser_fallback_url=${fallbackUrl};end`;
}

function createParameters(destination: Destination): string {
  switch (destination.type) {
    case 'place':
      return `google_place_id=${destination.placeId}`;
    case 'coordinates':
      return `ll=${destination.latitude}%2C${destination.longitude}`;
    case 'search':
      return `q=${encodeURIComponent(destination.query)}`;
  }
}
