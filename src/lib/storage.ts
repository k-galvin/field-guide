import { Spot, ViewMode } from '../types';
import { DEFAULT_CITIES, normalizeSpotCategory } from './categories';

const STORAGE_KEY = 'field_guide_spots_v2';
const CITIES_KEY = 'field_guide_cities_v1';
const ACTIVE_CITY_KEY = 'field_guide_active_city';
const VIEW_MODE_KEY = 'field_guide_view_mode';

export function sortSpotsDeterministically(spotsList: Spot[]): Spot[] {
  return [...spotsList].sort((a, b) => {
    if (a.favorite && !b.favorite) return -1;
    if (!a.favorite && b.favorite) return 1;
    return (a.name || '').localeCompare(b.name || '', undefined, { sensitivity: 'base' });
  });
}

export function getStoredSpots(): Spot[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return sortSpotsDeterministically(parsed.map(normalizeSpotCategory));
  } catch {
    return [];
  }
}

export function saveStoredSpots(spots: Spot[]): void {
  try {
    const sorted = sortSpotsDeterministically(spots).map((s) =>
      s.photoUrl && s.photoUrl.startsWith('data:') ? { ...s, photoUrl: '' } : s
    );
    localStorage.setItem(STORAGE_KEY, JSON.stringify(sorted));
  } catch (err) {
    console.warn('Failed to cache spots in localStorage:', err);
  }
}

export function getStoredCities(): string[] {
  try {
    const raw = localStorage.getItem(CITIES_KEY);
    if (!raw) return DEFAULT_CITIES;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    return DEFAULT_CITIES;
  } catch {
    return DEFAULT_CITIES;
  }
}

export function saveStoredCities(cities: string[]): void {
  try {
    localStorage.setItem(CITIES_KEY, JSON.stringify(cities));
  } catch {
    // ignore storage errors
  }
}

export function getStoredActiveCity(): string {
  try {
    return localStorage.getItem(ACTIVE_CITY_KEY) || 'all';
  } catch {
    return 'all';
  }
}

export function saveStoredActiveCity(city: string): void {
  try {
    localStorage.setItem(ACTIVE_CITY_KEY, city);
  } catch {
    // ignore storage errors
  }
}

export function getStoredViewMode(): ViewMode {
  try {
    const v = localStorage.getItem(VIEW_MODE_KEY);
    return v === 'compact' ? 'compact' : 'visual';
  } catch {
    return 'visual';
  }
}

export function saveStoredViewMode(mode: ViewMode): void {
  try {
    localStorage.setItem(VIEW_MODE_KEY, mode);
  } catch {
    // ignore storage errors
  }
}
