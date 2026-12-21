import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Destination, Destinations } from './destination.ts';
import { findMapsLink, parseMapsUrl } from './googleMaps.ts';

function sameDestination(destination: Destination): Destinations {
  return { search: destination, navigation: destination };
}

test('finds the link in shared text', () => {
  assert.equal(
    findMapsLink('La Truche\nhttps://maps.app.goo.gl/abc?g_st=ac\n'),
    'https://maps.app.goo.gl/abc?g_st=ac',
  );
  assert.equal(findMapsLink('La Truche'), null);
});

test('reads the name and place from a URL with an ftid parameter', () => {
  assert.deepEqual(
    parseMapsUrl(
      'https://maps.google.com/?q=Tonkatsu+Maisen+Aoyama&ftid=0x60188d2dbaa7696b:0x73ec2569bd2d3eef&entry=gps',
    ),
    {
      search: { type: 'search', query: 'Tonkatsu Maisen Aoyama' },
      navigation: { type: 'place', placeId: 'ChIJa2mnui2NGGAR7z4tvWkl7HM' },
    },
  );
});

test('reads the name and place from a place URL', () => {
  assert.deepEqual(
    parseMapsUrl(
      'https://www.google.com/maps/place/Temba/data=!4m2!3m1!1s0x1ebfc06ee282e2a9:0x843802deff256922!18m1!1e1?entry=gps',
    ),
    {
      search: { type: 'search', query: 'Temba' },
      navigation: { type: 'place', placeId: 'ChIJqeKC4m7Avx4RImkl_94COIQ' },
    },
  );
});

test('reads the pin, not the map center, when a URL has no named place', () => {
  assert.deepEqual(
    parseMapsUrl(
      `https://www.google.hu/maps/place/43%C2%B045'36.6%22N/@43.7599245,19.283682,1642m/data=!3m1!1e3!4m4!3m3!8m2!3d43.7601714!4d19.2889867`,
    ),
    sameDestination({
      type: 'coordinates',
      latitude: '43.7601714',
      longitude: '19.2889867',
    }),
  );
});

test('prefers a named place over its coordinates', () => {
  assert.deepEqual(
    parseMapsUrl(
      'https://www.google.com/maps/place/Jack+Baskin+Engineering/@37.0003791,-122.0657715,17z/data=!3m2!4b1!5s0x808e417502d57005:0x8580897e73d60a70!4m6!3m5!1s0x808e4174e0eafc51:0x13397e072d0f2a67!8m2!3d37.0003748!4d-122.0631966',
    ),
    {
      search: { type: 'search', query: 'Jack Baskin Engineering' },
      navigation: { type: 'place', placeId: 'ChIJUfzq4HRBjoARZyoPLQd-ORM' },
    },
  );
});

test('reads the pin when the place ID is empty', () => {
  assert.deepEqual(
    parseMapsUrl(
      `https://www.google.com/maps/place/43%C2%B045'36.6%22N/data=!3m1!1s0x0:0x0!8m2!3d43.76!4d19.28`,
    ),
    sameDestination({
      type: 'coordinates',
      latitude: '43.76',
      longitude: '19.28',
    }),
  );
});

test('reads coordinates from the search text', () => {
  const expected = sameDestination({
    type: 'coordinates',
    latitude: '-25.38',
    longitude: '28.27',
  });

  assert.deepEqual(
    parseMapsUrl('https://maps.google.com/?q=-25.38,28.27'),
    expected,
  );
  assert.deepEqual(
    parseMapsUrl('https://www.google.com/maps/search/-25.38,+28.27?entry=tts'),
    expected,
  );
});

test('falls back to searching for the text', () => {
  assert.deepEqual(
    parseMapsUrl('https://www.google.com/maps/place/66+Acacia+Avenue'),
    sameDestination({ type: 'search', query: '66 Acacia Avenue' }),
  );
});

test('rejects URLs without a single place', () => {
  for (const url of [
    'https://www.google.com/maps/dir/A/B/data=!4m2!1m1!1s0x47652d7eedb348c1:0x1bba0734da7b61f0',
    'https://www.google.com/maps/@/data=!4m3!11m2!2sabc!3e3',
    'https://maps.app.goo.gl/doesnotexist',
    'https://example.com/?q=Amsterdam',
  ]) {
    assert.equal(parseMapsUrl(url), null);
  }
});
