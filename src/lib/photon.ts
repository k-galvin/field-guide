import { PhotonResult } from '../types';

let activeAbortController: AbortController | null = null;
let photonUnavailableUntil = 0;

interface OsmProps {
  osm_key?: string;
  osm_value?: string;
  name?: string;
  locality?: string;
  district?: string;
  suburb?: string;
  neighbourhood?: string;
  city_district?: string;
  quarter?: string;
  hamlet?: string;
  street?: string;
  road?: string;
  housenumber?: string;
  house_number?: string;
  city?: string;
  town?: string;
  municipality?: string;
  village?: string;
  county?: string;
  state?: string;
  country?: string;
}

export function mapOsmTagToCategory(props: OsmProps = {}, name = ''): string {
  const osmKey = (props.osm_key || '').toLowerCase();
  const osmValue = (props.osm_value || '').toLowerCase();
  const lowerName = (name || props.name || '').toLowerCase();

  if (osmValue === 'bakery' || osmKey === 'bakery' || /bakery|bakeri|boulangerie|pastry|croissant|patisserie/.test(lowerName)) {
    return 'pastry_bakery';
  }
  if (osmValue === 'cafe' || osmValue === 'coffee' || osmValue === 'tea' || /coffee|matcha|cafe|espresso|roaster|tea/.test(lowerName)) {
    return 'matcha_coffee';
  }
  if (['hotel', 'guest_house', 'hostel', 'motel', 'apartment', 'chalet'].includes(osmValue) || /hotel|hostel|inn\b|ryokan|guesthouse|residence|lodging|bed & breakfast|suites\b/.test(lowerName)) {
    return 'hotels_stays';
  }
  if (['bar', 'pub', 'lounge', 'biergarten'].includes(osmValue) || /cocktail|cocktails|speakeasy|listening bar|pub\b|tavern|taproom|saloon|brewery/.test(lowerName)) {
    return 'cocktails_nightlife';
  }
  if (['deli', 'sandwich', 'fast_food', 'food_court', 'canteen'].includes(osmValue) || /brunch|lunch|sandwich|deli\b|bagel|bagels|diner|all-day café|all-day cafe/.test(lowerName)) {
    return 'food_dining';
  }
  if (osmValue === 'wine' || /wine bar|natural wine|vins\b|enoteca|bodega/.test(lowerName)) {
    return 'wine_small_plates';
  }
  if (['restaurant', 'bistro'].includes(osmValue) || /restaurant|bistro|tacos?|pizza|ramen|taqueria|trattoria|izakaya|dining|steakhouse|sushi|pasta/.test(lowerName)) {
    return 'food_dining';
  }
  if (['museum', 'gallery', 'artwork', 'arts_centre'].includes(osmValue) || /museum|gallery|art|exhibition/.test(lowerName)) {
    return 'museums_art';
  }
  if (['theatre', 'cinema'].includes(osmValue) || /cinema|film|theatre|theater|movie|screening|cinémathèque|cinematheque/.test(lowerName)) {
    return 'theater_cinema';
  }
  if (['nightclub', 'music_venue'].includes(osmValue) || /concert|orchestra|jazz|gig|live music/.test(lowerName)) {
    return 'concerts_music';
  }
  if (['pottery', 'ceramics'].includes(osmValue) || /ceramic|pottery|clay|atelier/.test(lowerName)) {
    return 'ceramics_craft';
  }
  if (['books', 'stationery', 'library'].includes(osmValue) || /book|books|bookstore|libreria|livraria/.test(lowerName)) {
    return 'books';
  }
  if (['park', 'garden', 'viewpoint', 'nature_reserve'].includes(osmValue) || /park|garden|lookout|miradouro|forest/.test(lowerName)) {
    return 'parks_nature';
  }
  if (osmValue === 'surfing' || /surf|beach|wave/.test(lowerName)) {
    return 'surf_movement';
  }
  if (['clothes', 'boutique', 'department_store', 'general', 'gift', 'vintage'].includes(osmValue) || /shop|vintage|boutique|store/.test(lowerName)) {
    return 'shops_retail';
  }

  return 'other';
}

export function extractNeighborhood(props: OsmProps = {}): string {
  return (
    props.locality ||
    props.district ||
    props.suburb ||
    props.neighbourhood ||
    props.city_district ||
    props.quarter ||
    props.hamlet ||
    props.street ||
    props.road ||
    ''
  ).trim();
}

export function extractCity(props: OsmProps = {}): string {
  const c = props.city || props.town || props.municipality || props.village || props.county || props.state || '';
  if (/københavn|copenhagen/i.test(c)) return 'Copenhagen';
  if (/lisboa|lisbon/i.test(c)) return 'Lisbon';
  if (/new york|brooklyn|manhattan|queens/i.test(c)) return 'New York';
  if (/ciudad de m[eé]xico|mexico city|cdmx/i.test(c)) return 'Mexico City';
  if (/tokyo/i.test(c)) return 'Tokyo';
  if (/kyoto/i.test(c)) return 'Kyoto';
  if (/london/i.test(c)) return 'London';
  if (/los angeles|santa monica|venice|culver city/i.test(c)) return 'Los Angeles';
  if (/san francisco/i.test(c)) return 'San Francisco';
  if (/paris/i.test(c)) return 'Paris';
  return c.trim();
}

async function searchNominatimPlaces(
  trimmed: string,
  biasCoords: { lat: number; lng: number } | null,
  signal: AbortSignal
): Promise<PhotonResult[]> {
  let url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(trimmed)}&format=json&addressdetails=1&limit=6`;
  if (biasCoords) {
    url += `&viewbox=${biasCoords.lng - 0.5},${biasCoords.lat + 0.5},${biasCoords.lng + 0.5},${biasCoords.lat - 0.5}&bounded=0`;
  }

  try {
    const res = await fetch(url, { signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const items = await res.json();
    if (!Array.isArray(items)) return [];

    return items.map((item: {
      lat?: string;
      lon?: string;
      name?: string;
      display_name?: string;
      class?: string;
      type?: string;
      address?: OsmProps;
    }) => {
      const addr = item.address || {};
      const lat = parseFloat(item.lat || '0') || 0;
      const lng = parseFloat(item.lon || '0') || 0;
      const name = item.name || (item.display_name ? item.display_name.split(',')[0].trim() : trimmed);

      const props: OsmProps = {
        osm_key: item.class || '',
        osm_value: item.type || '',
        name,
        ...addr,
      };

      const city = extractCity(props);
      const neighborhood = extractNeighborhood(props);
      const category = mapOsmTagToCategory(props, name);

      const addressParts: string[] = [];
      if (neighborhood && neighborhood.toLowerCase() !== name.toLowerCase()) addressParts.push(neighborhood);
      const road = addr.road || addr.street;
      if (road && road.toLowerCase() !== neighborhood.toLowerCase()) {
        addressParts.push(road + (addr.house_number ? ` ${addr.house_number}` : ''));
      }
      if (city) addressParts.push(city);
      if (addr.country) addressParts.push(addr.country);

      return {
        name,
        city,
        neighborhood,
        category,
        lat,
        lng,
        osmType: item.type || item.class || 'place',
        formattedAddress: addressParts.join(', '),
      };
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') return [];
    return [];
  }
}

export async function searchPhotonPlaces(
  query: string,
  biasCoords: { lat: number; lng: number } | null = null
): Promise<PhotonResult[]> {
  const trimmed = (query || '').trim();
  if (trimmed.length < 2) return [];

  if (activeAbortController) {
    activeAbortController.abort();
  }
  activeAbortController = new AbortController();
  const signal = activeAbortController.signal;

  if (Date.now() < photonUnavailableUntil) {
    return searchNominatimPlaces(trimmed, biasCoords, signal);
  }

  let url = `https://photon.komoot.io/api/?q=${encodeURIComponent(trimmed)}&limit=6`;
  if (biasCoords) {
    url += `&lat=${biasCoords.lat}&lon=${biasCoords.lng}`;
  }

  try {
    const res = await fetch(url, { signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    const features = Array.isArray(data.features) ? data.features : [];

    return features.map((feat: { properties?: OsmProps; geometry?: { coordinates?: [number, number] } }) => {
      const p = feat.properties || {};
      const coords = feat.geometry?.coordinates || [0, 0];
      const lng = coords[0];
      const lat = coords[1];
      const name = p.name || trimmed;
      const city = extractCity(p);
      const neighborhood = extractNeighborhood(p);
      const category = mapOsmTagToCategory(p, name);

      const addressParts: string[] = [];
      if (neighborhood && neighborhood.toLowerCase() !== name.toLowerCase()) addressParts.push(neighborhood);
      if (p.street && p.street.toLowerCase() !== neighborhood.toLowerCase()) {
        addressParts.push(p.street + (p.housenumber ? ` ${p.housenumber}` : ''));
      }
      if (city) addressParts.push(city);
      if (p.country) addressParts.push(p.country);

      return {
        name,
        city,
        neighborhood,
        category,
        lat,
        lng,
        osmType: p.osm_value || p.osm_key || 'place',
        formattedAddress: addressParts.join(', '),
      };
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') return [];
    photonUnavailableUntil = Date.now() + 5 * 60 * 1000;
    return searchNominatimPlaces(trimmed, biasCoords, signal);
  }
}

export function parseGoogleMapsUrl(input = ''): { name: string; lat: number; lng: number } | null {
  const str = input.trim();
  if (!str.includes('google.com/maps') && !str.includes('maps.app.goo.gl')) return null;

  const placeMatch = str.match(/\/place\/([^/@]+)\/@(-?\d+\.\d+),(-?\d+\.\d+)/);
  if (placeMatch) {
    return {
      name: decodeURIComponent(placeMatch[1].replace(/\+/g, ' ')),
      lat: parseFloat(placeMatch[2]),
      lng: parseFloat(placeMatch[3]),
    };
  }

  const coordMatch = str.match(/[?&](?:q|ll)=(-?\d+\.\d+),(-?\d+\.\d+)/);
  if (coordMatch) {
    return {
      name: '',
      lat: parseFloat(coordMatch[1]),
      lng: parseFloat(coordMatch[2]),
    };
  }

  return null;
}
