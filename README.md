# Maps2Waze

Maps2Waze is a small progressive web app that opens places from Google Maps in Waze. Share a place from the Google Maps app on Android, choose Maps2Waze, and tap **Search in Waze** to look it up by name and address, or **Start navigation** to navigate straight to it. Prefer **Start navigation** for pins in remote places, where the search can pick the wrong spot.

![Sharing a place from Google Maps to Maps2Waze, which expands the link and offers to search for the place in Waze or start navigating to it](docs/flow.svg)

## Usage

Open the deployed site in Chrome on Android and choose **Install app** from the menu. Maps2Waze then appears in the Android share sheet. The site must be served over HTTPS.

Maps2Waze supports single places and dropped pins, not directions or lists.

## Deployment

```sh
docker build -t maps2waze .
docker run -p 3000:3000 maps2waze
```

The server listens on port 3000 over plain HTTP. Set `PORT` to change the port.

## How it works

Google Maps shares a short link. The server expands it, caches the result in memory, reads the name and address, or the coordinates of a dropped pin, from the resulting URL, and returns a page that links to it in Waze through [deep links](https://developers.google.com/waze/deeplinks). The tap is necessary because Chrome does not let an installed web app open another app without one.

## Development

Use Node.js 26, which runs the TypeScript source directly.

```sh
pnpm install
pnpm start
pnpm test
pnpm typecheck
pnpm lint
```
