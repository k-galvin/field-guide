import { CategoryDef, CityMeta, Spot } from '../types';

export const DEFAULT_CITIES: string[] = [
  'Amsterdam', 'Austin', 'Banff', 'Barcelona', 'Berlin', 'Biarritz', 'Boston', 'Budapest',
  'Charleston', 'Chicago', 'Copenhagen', 'Cordoba', 'Costa Mesa', 'Denver', 'Dublin', 'Edinburgh', 'Encinitas',
  'English Countryside', 'Florence', 'Geneva', 'Granada', 'Grand Canyon', 'Helsinki', 'Huntington Beach',
  'Iceland', 'Irish Countryside', 'Istanbul', 'Italian Riviera', 'Joshua Tree', 'Kyoto', 'Laguna Beach',
  'Lisbon', 'Loire Valley', 'London', 'Los Angeles', 'Madrid', 'Marin', 'Marrakesh', 'Melbourne', 'Mexico City',
  'Monte Carlo', 'Monterey', 'Montreal', 'Munich', 'New Orleans', 'Newport Beach', 'New York', 'Nice', 'Normandy',
  'Oaxaca', 'Ojai', 'Orange', 'Orange County', 'Osaka', 'Oslo', 'Palm Springs', 'Paris', 'Phoenix', 'Portland',
  'Portland, Maine', 'Porto', 'Prague', 'Provence', 'Quebec City', 'Rome', 'Salerno', 'San Diego', 'San Francisco',
  'Santa Ana', 'Santa Fe', 'Scottish Countryside', 'Seattle', 'Sedona', 'Seoul', 'Sevilla', 'South Bay Area',
  'Stockholm', 'Sydney', 'Tokyo', 'Toronto', 'Tuscany', 'Vancouver', 'Venice', 'Versailles', 'Vienna', 'Zurich',
];

export const KNOWN_CITY_COORDS: Record<string, [number, number]> = {
  'orange county': [33.7175, -117.8311],
  'french countryside': [48.3, 0.3],
  'english countryside': [51.9294, -1.8236],
  'scottish countryside': [57.1497, -4.678],
  'irish countryside': [53.4862, -9.6644],
  iceland: [64.1466, -21.9426],
  boston: [42.3601, -71.0589],
  barcelona: [41.3879, 2.1699],
  seattle: [47.6062, -122.3321],
  portland: [45.5152, -122.6784],
  'santa fe': [35.687, -105.9378],
  phoenix: [33.4484, -112.074],
  chicago: [41.8781, -87.6298],
  vancouver: [49.2827, -123.1207],
  'quebec city': [46.8139, -71.208],
  nice: [43.7102, 7.262],
  rome: [41.9028, 12.4964],
  venice: [45.4408, 12.3155],
  florence: [43.7696, 11.2558],
  dublin: [53.3498, -6.2603],
  'costa mesa': [33.6411, -117.9187],
  'newport beach': [33.6189, -117.9289],
  'laguna beach': [33.5427, -117.7854],
  'san diego': [32.7157, -117.1611],
  'joshua tree': [34.1347, -116.3131],
  'san francisco': [37.7749, -122.4194],
  london: [51.5074, -0.1278],
  copenhagen: [55.6761, 12.5683],
  lisbon: [38.7223, -9.1393],
  prague: [50.0755, 14.4378],
  edinburgh: [55.9533, -3.1883],
  vienna: [48.2082, 16.3738],
  budapest: [47.4979, 19.0402],
  stockholm: [59.3293, 18.0686],
  'mexico city': [19.4326, -99.1332],
  'los angeles': [34.0522, -118.2437],
  'santa ana': [33.7455, -117.8677],
  orange: [33.7879, -117.8531],
  'huntington beach': [33.6595, -117.9988],
  helsinki: [60.1699, 24.9384],
  encinitas: [33.037, -117.292],
  'new york': [40.7128, -74.006],
  paris: [48.8566, 2.3522],
  amsterdam: [52.3676, 4.9041],
  montreal: [45.5017, -73.5673],
  oslo: [59.9139, 10.7522],
  melbourne: [-37.8136, 144.9631],
  sydney: [-33.8688, 151.2093],
  kyoto: [35.0116, 135.7681],
  tokyo: [35.6762, 139.6503],
};

export const KNOWN_CITY_META: Record<string, CityMeta> = {
  'orange county': { code: 'OC', country: 'California', region: 'americas', type: 'county' },
  'costa mesa': { code: 'SNA', country: 'California', region: 'americas', type: 'city' },
  'newport beach': { code: 'NPB', country: 'California', region: 'americas', type: 'city' },
  'laguna beach': { code: 'LGB', country: 'California', region: 'americas', type: 'city' },
  'san diego': { code: 'SAN', country: 'California', region: 'americas', type: 'city' },
  'joshua tree': { code: 'JTR', country: 'California', region: 'americas', type: 'area' },
  'los angeles': { code: 'LAX', country: 'California', region: 'americas', type: 'city' },
  'san francisco': { code: 'SFO', country: 'California', region: 'americas', type: 'city' },
  'new york': { code: 'NYC', country: 'New York', region: 'americas', type: 'city' },
  boston: { code: 'BOS', country: 'Massachusetts', region: 'americas', type: 'city' },
  chicago: { code: 'ORD', country: 'Illinois', region: 'americas', type: 'city' },
  seattle: { code: 'SEA', country: 'Washington', region: 'americas', type: 'city' },
  portland: { code: 'PDX', country: 'Oregon', region: 'americas', type: 'city' },
  'mexico city': { code: 'CDMX', country: 'Mexico', region: 'americas', type: 'city' },
  paris: { code: 'PAR', country: 'France', region: 'europe', type: 'city' },
  london: { code: 'LON', country: 'United Kingdom', region: 'europe', type: 'city' },
  edinburgh: { code: 'EDI', country: 'United Kingdom', region: 'europe', type: 'city' },
  copenhagen: { code: 'CPH', country: 'Denmark', region: 'europe', type: 'city' },
  lisbon: { code: 'LIS', country: 'Portugal', region: 'europe', type: 'city' },
  barcelona: { code: 'BCN', country: 'Spain', region: 'europe', type: 'city' },
  madrid: { code: 'MAD', country: 'Spain', region: 'europe', type: 'city' },
  rome: { code: 'ROM', country: 'Italy', region: 'europe', type: 'city' },
  florence: { code: 'FLR', country: 'Italy', region: 'europe', type: 'city' },
  venice: { code: 'VCE', country: 'Italy', region: 'europe', type: 'city' },
  amsterdam: { code: 'AMS', country: 'Netherlands', region: 'europe', type: 'city' },
  berlin: { code: 'BER', country: 'Germany', region: 'europe', type: 'city' },
  vienna: { code: 'VIE', country: 'Austria', region: 'europe', type: 'city' },
  prague: { code: 'PRG', country: 'Czech Republic', region: 'europe', type: 'city' },
  stockholm: { code: 'ARN', country: 'Sweden', region: 'europe', type: 'city' },
  oslo: { code: 'OSL', country: 'Norway', region: 'europe', type: 'city' },
  helsinki: { code: 'HEL', country: 'Finland', region: 'europe', type: 'city' },
  tokyo: { code: 'TYO', country: 'Japan', region: 'asia_pacific', type: 'city' },
  kyoto: { code: 'KYO', country: 'Japan', region: 'asia_pacific', type: 'city' },
  osaka: { code: 'KIX', country: 'Japan', region: 'asia_pacific', type: 'city' },
  seoul: { code: 'SEL', country: 'South Korea', region: 'asia_pacific', type: 'city' },
  sydney: { code: 'SYD', country: 'Australia', region: 'asia_pacific', type: 'city' },
  melbourne: { code: 'MEL', country: 'Australia', region: 'asia_pacific', type: 'city' },
};

export function getDestinationCode(cityName: string): string {
  if (!cityName || cityName === 'all') return 'ALL';
  const meta = KNOWN_CITY_META[cityName.trim().toLowerCase()];
  if (meta) return meta.code;
  return cityName.replace(/[^a-zA-Z]/g, '').slice(0, 3).toUpperCase() || 'DST';
}

export const CATEGORIES: CategoryDef[] = [
  {
    id: 'matcha_coffee',
    label: 'Coffee & Matcha',
    code: '01',
    color: '#0047ab',
    iconSvg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8h1a4 4 0 0 1 0 8h-1"></path><path d="M2 8h16v9a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V8z"></path><line x1="6" y1="1" x2="6" y2="4"></line><line x1="10" y1="1" x2="10" y2="4"></line><line x1="14" y1="1" x2="14" y2="4"></line></svg>',
  },
  {
    id: 'pastry_bakery',
    label: 'Bakery & Pastry',
    code: '02',
    color: '#0047ab',
    iconSvg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 17c1-3 3-7 8-7s7 4 8 7"></path><path d="M3 13c1.5-4 5.5-8 9-8s7.5 4 9 8"></path><path d="M7 16a3 3 0 0 1 5-2 3 3 0 0 1 5 2"></path></svg>',
  },
  {
    id: 'food_dining',
    label: 'Food & Dining',
    code: '03',
    color: '#0047ab',
    iconSvg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 2v6a3 3 0 0 1-3 3 3 3 0 0 1-3-3V2"></path><path d="M15 2v19"></path><path d="M5 2v19"></path><path d="M2 2v6a3 3 0 0 0 3 3 3 3 0 0 0 3-3V2"></path></svg>',
  },
  {
    id: 'wine_small_plates',
    label: 'Wine & Small Plates',
    code: '04',
    color: '#0047ab',
    iconSvg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 22h8"></path><path d="M12 15v7"></path><path d="M12 15a5 5 0 0 0 5-5V3H7v7a5 5 0 0 0 5 5z"></path></svg>',
  },
  {
    id: 'cocktails_nightlife',
    label: 'Cocktails & Nightlife',
    code: '05',
    color: '#0047ab',
    iconSvg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 22h8"></path><path d="M12 11v11"></path><path d="m19 3-7 8-7-8Z"></path></svg>',
  },
  {
    id: 'hotels_stays',
    label: 'Hotels & Stays',
    code: '06',
    color: '#0047ab',
    iconSvg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 4v16"></path><path d="M2 8h18a2 2 0 0 1 2 2v10"></path><path d="M2 17h20"></path><path d="M6 8v9"></path></svg>',
  },
  {
    id: 'shops_retail',
    label: 'Shops & Boutiques',
    code: '07',
    color: '#0047ab',
    iconSvg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"></path><path d="M3 6h18"></path><path d="M16 10a4 4 0 0 1-8 0"></path></svg>',
  },
  {
    id: 'museums_art',
    label: 'Museums & Galleries',
    code: '08',
    color: '#0047ab',
    iconSvg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="2" y1="22" x2="22" y2="22"></line><line x1="4" y1="9" x2="4" y2="20"></line><line x1="9" y1="9" x2="9" y2="20"></line><line x1="15" y1="9" x2="15" y2="20"></line><line x1="20" y1="9" x2="20" y2="20"></line><polygon points="12 2 2 7 22 7"></polygon></svg>',
  },
  {
    id: 'concerts_music',
    label: 'Concerts & Music',
    code: '09',
    color: '#0047ab',
    iconSvg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V5l12-2v13"></path><circle cx="6" cy="18" r="3"></circle><circle cx="18" cy="16" r="3"></circle></svg>',
  },
  {
    id: 'ceramics_craft',
    label: 'Ceramics & Craft',
    code: '10',
    color: '#0047ab',
    iconSvg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3h8"></path><path d="M9 3v2c0 1-2 2-3 4-1.5 3-1 6 1 8 1.5 1.5 2 2.5 2 4h6c0-1.5.5-2.5 2-4 2-2 2.5-5 1-8-1-2-3-3-3-4V3"></path><line x1="7" y1="21" x2="17" y2="21"></line></svg>',
  },
  {
    id: 'books',
    label: 'Books',
    code: '11',
    color: '#0047ab',
    iconSvg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"></path><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"></path></svg>',
  },
  {
    id: 'theater_cinema',
    label: 'Theater & Cinema',
    code: '12',
    color: '#0047ab',
    iconSvg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="20" height="20" x="2" y="2" rx="2.18" ry="2.18"></rect><line x1="7" x2="7" y1="2" y2="22"></line><line x1="17" x2="17" y1="2" y2="22"></line><line x1="2" x2="22" y1="12" y2="12"></line><line x1="2" x2="7" y1="7" y2="7"></line><line x1="2" x2="7" y1="17" y2="17"></line><line x1="17" x2="22" y1="17" y2="17"></line><line x1="17" x2="22" y1="7" y2="7"></line></svg>',
  },
  {
    id: 'parks_nature',
    label: 'Parks & Gardens',
    code: '13',
    color: '#0047ab',
    iconSvg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z"></path><path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"></path></svg>',
  },
  {
    id: 'surf_movement',
    label: 'Surf & Movement',
    code: '14',
    color: '#0047ab',
    iconSvg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 13c3-3 6-3 9 0s6 3 9 0"></path><path d="M2 17c3-3 6-3 9 0s6 3 9 0"></path><path d="M2 9c3-3 6-3 9 0s6 3 9 0"></path></svg>',
  },
  {
    id: 'other',
    label: 'Other',
    code: '00',
    color: '#888888',
    iconSvg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"></polygon></svg>',
  },
];

export const CATEGORY_MAP = new Map<string, CategoryDef>(CATEGORIES.map((c) => [c.id, c]));
const booksCat = CATEGORY_MAP.get('books');
const foodCat = CATEGORY_MAP.get('food_dining');
const wineCat = CATEGORY_MAP.get('wine_small_plates');
const cocktailsCat = CATEGORY_MAP.get('cocktails_nightlife');
if (booksCat) CATEGORY_MAP.set('books_cinema', booksCat);
if (foodCat) CATEGORY_MAP.set('brunch_lunch', foodCat);
if (wineCat) CATEGORY_MAP.set('food_wine', wineCat);
if (cocktailsCat) CATEGORY_MAP.set('bars_nightlife', cocktailsCat);

export function normalizeCategory(category: string | null | undefined, name = '', notes = ''): string {
  if (!category) return 'other';
  if (category === 'books_cinema') {
    const text = `${name} ${notes}`.toLowerCase();
    return /cinema|film|theatre|theater|repertory|movie|screening/.test(text) ? 'theater_cinema' : 'books';
  }
  if (category === 'brunch_lunch') return 'food_dining';
  if (category === 'bars_nightlife') return 'cocktails_nightlife';
  if (category === 'food_wine') {
    const text = `${name} ${notes}`.toLowerCase();
    const isWineBar =
      /\b(wine bar|natural wine|vins\b|enoteca|bodega|cellar|tasting room)\b/.test(text) &&
      !/\b(seafood bar|raw bar|oyster bar|noodle bar|tacos?|ramen|pasta|trattoria|crêperie|creperie|inn\b)\b/.test(text);
    return isWineBar ? 'wine_small_plates' : 'food_dining';
  }
  return CATEGORY_MAP.has(category) ? category : 'other';
}

export function normalizeSpotCategory(spot: Spot): Spot {
  const normalized = normalizeCategory(spot.category, spot.name, spot.notes);
  if (normalized === spot.category) return spot;
  return { ...spot, category: normalized };
}

export function escapeHtml(str: string | null | undefined): string {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

export function generateGoogleMapsPlaceUrl(spot: Spot): string {
  const parts: string[] = [];
  const addPart = (val?: string) => {
    const trimmed = typeof val === 'string' ? val.trim() : '';
    if (!trimmed) return;
    const lower = trimmed.toLowerCase();
    if (parts.some((p) => p.toLowerCase().includes(lower))) return;
    parts.push(trimmed);
  };

  addPart(spot.name);
  addPart(spot.neighborhood);
  if (spot.city && spot.city.toLowerCase() !== 'all') {
    addPart(spot.city);
  }

  if (parts.length > 0) {
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(parts.join(', '))}`;
  }
  if (typeof spot.lat === 'number' && typeof spot.lng === 'number') {
    return `https://www.google.com/maps/search/?api=1&query=${spot.lat},${spot.lng}`;
  }
  return '#';
}
