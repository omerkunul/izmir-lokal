import type { Coordinate, Venue } from '../domain/types';
export type CuratedMapProps = { places: Venue[]; selectedId?: string; onSelect: (v: Venue) => void; origin?: Coordinate; onPickOrigin?: (c: Coordinate) => void; highlightedId?: string; sights?: Venue[] };
