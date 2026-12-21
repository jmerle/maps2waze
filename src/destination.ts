export type Destination =
  | { type: 'place'; placeId: string }
  | { type: 'coordinates'; latitude: string; longitude: string }
  | { type: 'search'; query: string };

export interface Destinations {
  search: Destination;
  navigation: Destination;
}
