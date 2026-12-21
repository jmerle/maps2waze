import assert from 'node:assert/strict';
import { test } from 'node:test';
import { expandMapsLink } from './shortLinks.ts';

const EXPANDED_LINK = 'https://www.google.com/maps/place/Temba';

function redirect(): Promise<Response> {
  return Promise.resolve(
    new Response(null, { status: 302, headers: { Location: EXPANDED_LINK } }),
  );
}

test('expands a short link once, whatever its query parameters', async (t) => {
  const fetchMock = t.mock.method(globalThis, 'fetch', redirect);
  const link = 'https://maps.app.goo.gl/cached';

  assert.equal(await expandMapsLink(`${link}?g_st=ac`), EXPANDED_LINK);
  assert.equal(await expandMapsLink(`${link}?g_st=ic`), EXPANDED_LINK);
  assert.equal(await expandMapsLink(link), EXPANDED_LINK);
  assert.equal(fetchMock.mock.callCount(), 1);
});

test('retries a short link that did not expand', async (t) => {
  const link = 'https://maps.app.goo.gl/retried';

  const fetchMock = t.mock.method(globalThis, 'fetch', () =>
    Promise.resolve(new Response(null, { status: 404 })),
  );
  assert.equal(await expandMapsLink(link), link);

  fetchMock.mock.mockImplementation(redirect);
  assert.equal(await expandMapsLink(link), EXPANDED_LINK);
  assert.equal(fetchMock.mock.callCount(), 2);
});

test('does not request other links', async (t) => {
  const fetchMock = t.mock.method(globalThis, 'fetch', redirect);

  assert.equal(await expandMapsLink(EXPANDED_LINK), EXPANDED_LINK);
  assert.equal(fetchMock.mock.callCount(), 0);
});
