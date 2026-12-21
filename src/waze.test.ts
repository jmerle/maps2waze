import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Destinations } from './destination.ts';
import { createWazeNavigationUrl, createWazeSearchUrl } from './waze.ts';

const destinations: Destinations = {
  search: { type: 'search', query: 'A&B #1;end' },
  navigation: { type: 'place', placeId: 'ChIJabc' },
};

test('searches in the Waze app and falls back to the website', () => {
  assert.equal(
    createWazeSearchUrl(destinations),
    'intent://waze.com/ul?q=A%26B%20%231%3Bend#Intent;scheme=https;package=com.waze;S.browser_fallback_url=https%3A%2F%2Fwaze.com%2Ful%3Fq%3DA%2526B%2520%25231%253Bend;end',
  );
});

test('navigates in the Waze app and falls back to the website', () => {
  assert.equal(
    createWazeNavigationUrl(destinations),
    'intent://waze.com/ul?google_place_id=ChIJabc&navigate=yes#Intent;scheme=https;package=com.waze;S.browser_fallback_url=https%3A%2F%2Fwaze.com%2Ful%3Fgoogle_place_id%3DChIJabc%26navigate%3Dyes;end',
  );
});
