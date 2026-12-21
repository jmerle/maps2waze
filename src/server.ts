import { readFileSync } from 'node:fs';
import { createServer, type ServerResponse } from 'node:http';
import type { Destinations } from './destination.ts';
import { findMapsLink, parseMapsUrl } from './googleMaps.ts';
import { expandMapsLink } from './shortLinks.ts';
import { createWazeNavigationUrl, createWazeSearchUrl } from './waze.ts';

const HTML = 'text/html; charset=utf-8';

const staticFiles = new Map([
  ['/', readPublicFile('index.html', HTML)],
  [
    '/manifest.webmanifest',
    readPublicFile('manifest.webmanifest', 'application/manifest+json'),
  ],
  ['/icon-192.png', readPublicFile('icon-192.png', 'image/png')],
  ['/icon-512.png', readPublicFile('icon-512.png', 'image/png')],
]);
const sharePage = readPublicFile('share.html', HTML);
const errorPage = readPublicFile('error.html', HTML);

function readPublicFile(name: string, contentType: string) {
  return {
    contentType,
    content: readFileSync(new URL(`../public/${name}`, import.meta.url)),
  };
}

async function findDestinations(
  sharedText: string,
): Promise<Destinations | null> {
  const link = findMapsLink(sharedText);
  if (!link) {
    return null;
  }

  return parseMapsUrl(await expandMapsLink(link));
}

function renderSharePage(destinations: Destinations): string {
  return sharePage.content
    .toString()
    .replace('{{searchUrl}}', escapeUrl(createWazeSearchUrl(destinations)))
    .replace(
      '{{navigationUrl}}',
      escapeUrl(createWazeNavigationUrl(destinations)),
    );
}

function escapeUrl(url: string): string {
  return url.replaceAll('&', '&amp;');
}

async function handleShare(
  parameters: URLSearchParams,
  response: ServerResponse,
): Promise<void> {
  const sharedText = ['url', 'text', 'title']
    .map((name) => parameters.get(name) ?? '')
    .join('\n');

  const destinations = await findDestinations(sharedText).catch((error) => {
    console.error(error);
    return null;
  });

  response.setHeader('Cache-Control', 'no-store');
  if (destinations) {
    response
      .writeHead(200, { 'Content-Type': sharePage.contentType })
      .end(renderSharePage(destinations));
  } else {
    response
      .writeHead(422, { 'Content-Type': errorPage.contentType })
      .end(errorPage.content);
  }
}

const server = createServer(async (request, response) => {
  const [path, query] = (request.url ?? '/').split('?', 2);

  if (path === '/share') {
    await handleShare(new URLSearchParams(query), response);
    return;
  }

  const file = staticFiles.get(path);
  if (file) {
    response
      .writeHead(200, { 'Content-Type': file.contentType })
      .end(file.content);
  } else {
    response.writeHead(404).end();
  }
});

server.listen(Number(process.env.PORT ?? 3000));
process.on('SIGTERM', () => server.close());
