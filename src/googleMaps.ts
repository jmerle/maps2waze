import type { Destination, Destinations } from './destination.ts';

const GOOGLE_HOSTNAME = /^(www\.|maps\.)?google(\.[a-z]{2,3}){1,2}$/;
const FEATURE_ID = /^0x(?!0:0x0$)[0-9a-f]{1,16}:0x[0-9a-f]{1,16}$/;

export function findMapsLink(sharedText: string): string | null {
  return sharedText.match(/https:\/\/\S+/)?.[0] ?? null;
}

export function parseMapsUrl(mapsUrl: string): Destinations | null {
  const url = new URL(mapsUrl);
  if (!GOOGLE_HOSTNAME.test(url.hostname)) {
    return null;
  }

  const [, pathText, pathData = ''] =
    url.pathname.match(/^\/maps\/(?:place|search)\/([^/]*)(.*)$/) ?? [];

  const text =
    url.searchParams.get('q') ??
    url.searchParams.get('query') ??
    decodeURIComponent(pathText?.replaceAll('+', ' ') ?? '');
  const featureId =
    url.searchParams.get('ftid') ?? pathData.match(/!1s([^!]+)/)?.[1] ?? '';
  const pin = parsePin(pathData);

  if (FEATURE_ID.test(featureId)) {
    const navigation: Destination = {
      type: 'place',
      placeId: featureIdToPlaceId(featureId),
    };
    return { search: parseText(text) ?? pin ?? navigation, navigation };
  }

  const destination = pin ?? parseText(text);
  return destination && { search: destination, navigation: destination };
}

function parsePin(pathData: string): Destination | null {
  const pin = pathData.match(/!3d(-?[\d.]+)!4d(-?[\d.]+)/);
  return pin && { type: 'coordinates', latitude: pin[1], longitude: pin[2] };
}

function parseText(text: string): Destination | null {
  if (!text) {
    return null;
  }

  const coordinates = text.match(/^\s*(-?\d+\.\d+),\s*(-?\d+\.\d+)\s*$/);
  return coordinates
    ? {
        type: 'coordinates',
        latitude: coordinates[1],
        longitude: coordinates[2],
      }
    : { type: 'search', query: text };
}

function featureIdToPlaceId(featureId: string): string {
  const [first, second] = featureId.split(':').map(BigInt);

  const bytes = Buffer.alloc(20);
  bytes.set([0x0a, 0x12, 0x09]);
  bytes.writeBigUInt64LE(first, 3);
  bytes.set([0x11], 11);
  bytes.writeBigUInt64LE(second, 12);

  return bytes.toString('base64url');
}
