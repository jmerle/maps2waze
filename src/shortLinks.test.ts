import assert from 'node:assert/strict';
import { type TestContext, test } from 'node:test';
import { expandMapsLink } from './shortLinks.ts';

const EXPANDED_LINK = 'https://www.google.com/maps/place/Temba';

function redirect(): Promise<Response> {
  return Promise.resolve(
    new Response(null, { status: 302, headers: { Location: EXPANDED_LINK } }),
  );
}

function notFound(): Promise<Response> {
  return Promise.resolve(new Response(null, { status: 404 }));
}

async function expandWithoutWaiting(
  t: TestContext,
  link: string,
): Promise<string> {
  t.mock.timers.enable({ apis: ['setTimeout'] });

  let isExpanded = false;
  const expandedLink = expandMapsLink(link).finally(() => {
    isExpanded = true;
  });

  while (!isExpanded) {
    await new Promise(setImmediate);
    t.mock.timers.tick(2000);
  }

  t.mock.timers.reset();
  return expandedLink;
}

test('expands a short link once, whatever its query parameters', async (t) => {
  const fetchMock = t.mock.method(globalThis, 'fetch', redirect);
  const link = 'https://maps.app.goo.gl/cached';

  assert.equal(await expandMapsLink(`${link}?g_st=ac`), EXPANDED_LINK);
  assert.equal(await expandMapsLink(`${link}?g_st=ic`), EXPANDED_LINK);
  assert.equal(await expandMapsLink(link), EXPANDED_LINK);
  assert.equal(fetchMock.mock.callCount(), 1);
});

test('retries a short link that does not expand yet', async (t) => {
  const fetchMock = t.mock.method(globalThis, 'fetch', notFound);
  fetchMock.mock.mockImplementationOnce(redirect, 2);

  assert.equal(
    await expandWithoutWaiting(t, 'https://maps.app.goo.gl/new'),
    EXPANDED_LINK,
  );
  assert.equal(fetchMock.mock.callCount(), 3);
});

test('gives up on a short link that never expands', async (t) => {
  const fetchMock = t.mock.method(globalThis, 'fetch', notFound);
  t.mock.method(console, 'warn', () => {});
  const link = 'https://maps.app.goo.gl/missing';

  assert.equal(await expandWithoutWaiting(t, link), link);
  assert.equal(fetchMock.mock.callCount(), 4);

  fetchMock.mock.mockImplementation(redirect);
  assert.equal(await expandWithoutWaiting(t, link), EXPANDED_LINK);
});

test('does not request other links', async (t) => {
  const fetchMock = t.mock.method(globalThis, 'fetch', redirect);

  assert.equal(await expandMapsLink(EXPANDED_LINK), EXPANDED_LINK);
  assert.equal(fetchMock.mock.callCount(), 0);
});
