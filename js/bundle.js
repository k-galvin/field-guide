(function() {
"use strict";

// --- js/storage.js ---
// Storage management for Archival Field Guide

const STORAGE_KEY = 'flaneur_spots_v2';
const CITIES_KEY = 'flaneur_cities_v1';
const PENDING_UPSERTS_KEY = 'flaneur_pending_spot_upserts';
const PENDING_DELETES_KEY = 'flaneur_pending_spot_deletes';

const DEFAULT_CITIES = [
  'Amsterdam', 'Austin', 'Banff', 'Barcelona', 'Berlin', 'Biarritz', 'Boston', 'Budapest',
  'Charleston', 'Chicago', 'Copenhagen', 'Cordoba', 'Costa Mesa', 'Denver', 'Dublin', 'Edinburgh', 'Encinitas',
  'English Countryside', 'Florence', 'Geneva', 'Granada', 'Grand Canyon', 'Helsinki', 'Huntington Beach',
  'Iceland', 'Irish Countryside', 'Istanbul', 'Italian Riviera', 'Joshua Tree', 'Kyoto', 'Laguna Beach',
  'Lisbon', 'Loire Valley', 'London', 'Los Angeles', 'Madrid', 'Marin', 'Marrakesh', 'Melbourne', 'Mexico City',
  'Monte Carlo', 'Monterey', 'Montreal', 'Munich', 'New Orleans', 'Newport Beach', 'New York', 'Nice', 'Normandy', 'Oaxaca', 'Ojai', 'Orange', 'Orange County',
  'Osaka', 'Oslo', 'Palm Springs', 'Paris', 'Phoenix', 'Portland', 'Portland, Maine', 'Porto', 'Prague', 'Provence', 'Quebec City', 'Rome',
  'Salerno', 'San Diego', 'San Francisco', 'Santa Ana', 'Santa Fe', 'Scottish Countryside',
  'Seattle', 'Sedona', 'Seoul', 'Sevilla', 'South Bay Area', 'Stockholm', 'Sydney', 'Tokyo', 'Toronto', 'Tuscany', 'Vancouver', 'Venice', 'Versailles', 'Vienna', 'Zurich'
];

const KNOWN_CITY_META = {
  // Americas - California
  'orange county': { code: 'OC', country: 'California', region: 'americas', type: 'county' },
  'costa mesa': { code: 'SNA', country: 'California', region: 'americas', type: 'city' },
  'newport beach': { code: 'NPB', country: 'California', region: 'americas', type: 'city' },
  'laguna beach': { code: 'LGB', country: 'California', region: 'americas', type: 'city' },
  'irvine': { code: 'IRV', country: 'California', region: 'americas', type: 'city' },
  'anaheim': { code: 'ANA', country: 'California', region: 'americas', type: 'city' },
  'garden grove': { code: 'GG', country: 'California', region: 'americas', type: 'city' },
  'fountain valley': { code: 'FV', country: 'California', region: 'americas', type: 'city' },
  'dana point': { code: 'DP', country: 'California', region: 'americas', type: 'city' },
  'san diego': { code: 'SAN', country: 'California', region: 'americas', type: 'city' },
  'joshua tree': { code: 'JTR', country: 'California', region: 'americas', type: 'area' },
  'napa valley': { code: 'NAP', country: 'California', region: 'americas', type: 'area' },
  'santa ana': { code: 'SNA', country: 'California', region: 'americas', type: 'city' },
  'orange': { code: 'ORA', country: 'California', region: 'americas', type: 'city' },
  'huntington beach': { code: 'HB', country: 'California', region: 'americas', type: 'city' },
  'encinitas': { code: 'ENC', country: 'California', region: 'americas', type: 'city' },
  'los angeles': { code: 'LAX', country: 'California', region: 'americas', type: 'city' },
  'san francisco': { code: 'SFO', country: 'California', region: 'americas', type: 'city' },
  'palm springs': { code: 'PSP', country: 'California', region: 'americas', type: 'city' },
  'monterey': { code: 'MRY', country: 'California', region: 'americas', type: 'city' },
  'monterey bay': { code: 'MRY', country: 'California', region: 'americas', type: 'area' },
  'ojai': { code: 'OJA', country: 'California', region: 'americas', type: 'city' },
  'south bay area': { code: 'SBA', country: 'California', region: 'americas', type: 'area' },
  'south bay': { code: 'SBA', country: 'California', region: 'americas', type: 'area' },
  'marin': { code: 'MRN', country: 'California', region: 'americas', type: 'county' },
  'marin county': { code: 'MRN', country: 'California', region: 'americas', type: 'county' },

  // Americas - Other US States
  'new york': { code: 'NYC', country: 'New York', region: 'americas', type: 'city' },
  'hudson valley': { code: 'HUD', country: 'New York', region: 'americas', type: 'area' },
  'boston': { code: 'BOS', country: 'Massachusetts', region: 'americas', type: 'city' },
  'chicago': { code: 'ORD', country: 'Illinois', region: 'americas', type: 'city' },
  'seattle': { code: 'SEA', country: 'Washington', region: 'americas', type: 'city' },
  'portland': { code: 'PDX', country: 'Oregon', region: 'americas', type: 'city' },
  'santa fe': { code: 'SAF', country: 'New Mexico', region: 'americas', type: 'city' },
  'taos': { code: 'TAO', country: 'New Mexico', region: 'americas', type: 'city' },
  'phoenix': { code: 'PHX', country: 'Arizona', region: 'americas', type: 'city' },
  'sedona': { code: 'SED', country: 'Arizona', region: 'americas', type: 'city' },
  'grand canyon': { code: 'GCN', country: 'Arizona', region: 'americas', type: 'area' },
  'austin': { code: 'AUS', country: 'Texas', region: 'americas', type: 'city' },
  'denver': { code: 'DEN', country: 'Colorado', region: 'americas', type: 'city' },
  'charleston': { code: 'CHS', country: 'South Carolina', region: 'americas', type: 'city' },
  'portland, maine': { code: 'PWM', country: 'Maine', region: 'americas', type: 'city' },
  'portland (maine)': { code: 'PWM', country: 'Maine', region: 'americas', type: 'city' },
  'portland maine': { code: 'PWM', country: 'Maine', region: 'americas', type: 'city' },
  'nashville': { code: 'BNA', country: 'Tennessee', region: 'americas', type: 'city' },
  'new orleans': { code: 'MSY', country: 'Louisiana', region: 'americas', type: 'city' },
  'detroit': { code: 'DTW', country: 'Michigan', region: 'americas', type: 'city' },
  'philadelphia': { code: 'PHL', country: 'Pennsylvania', region: 'americas', type: 'city' },
  'miami': { code: 'MIA', country: 'Florida', region: 'americas', type: 'city' },
  'memphis': { code: 'MEM', country: 'Tennessee', region: 'americas', type: 'city' },
  'oahu': { code: 'HNL', country: 'Hawaii', region: 'americas', type: 'area' },

  // Americas - International
  'banff': { code: 'BAN', country: 'Canada', region: 'americas', type: 'area' },
  'vancouver': { code: 'YVR', country: 'Canada', region: 'americas', type: 'city' },
  'toronto': { code: 'YYZ', country: 'Canada', region: 'americas', type: 'city' },
  'montreal': { code: 'YUL', country: 'Canada', region: 'americas', type: 'city' },
  'quebec city': { code: 'YQB', country: 'Canada', region: 'americas', type: 'city' },
  'mexico city': { code: 'CDMX', country: 'Mexico', region: 'americas', type: 'city' },
  'oaxaca': { code: 'OAX', country: 'Mexico', region: 'americas', type: 'city' },
  'são paulo': { code: 'GRU', country: 'Brazil', region: 'americas', type: 'city' },
  'sao paulo': { code: 'GRU', country: 'Brazil', region: 'americas', type: 'city' },
  'buenos aires': { code: 'EZE', country: 'Argentina', region: 'americas', type: 'city' },

  // Europe - France
  'paris': { code: 'PAR', country: 'France', region: 'europe', type: 'city' },
  'biarritz': { code: 'BIQ', country: 'France', region: 'europe', type: 'city' },
  'nice': { code: 'NCE', country: 'France', region: 'europe', type: 'city' },
  'lyon': { code: 'LYS', country: 'France', region: 'europe', type: 'city' },
  'provence': { code: 'PRV', country: 'France', region: 'europe', type: 'area' },
  'loire valley': { code: 'LOI', country: 'France', region: 'europe', type: 'area' },
  'normandy': { code: 'NRM', country: 'France', region: 'europe', type: 'area' },
  'versailles': { code: 'VER', country: 'France', region: 'europe', type: 'city' },
  'french countryside': { code: 'FRA', country: 'France', region: 'europe', type: 'area' },

  // Europe - Italy
  'rome': { code: 'ROM', country: 'Italy', region: 'europe', type: 'city' },
  'florence': { code: 'FLR', country: 'Italy', region: 'europe', type: 'city' },
  'venice': { code: 'VCE', country: 'Italy', region: 'europe', type: 'city' },
  'milan': { code: 'MIL', country: 'Italy', region: 'europe', type: 'city' },
  'salerno': { code: 'QSR', country: 'Italy', region: 'europe', type: 'city' },
  'tuscany': { code: 'TUS', country: 'Italy', region: 'europe', type: 'area' },
  'italian riviera': { code: 'RIV', country: 'Italy', region: 'europe', type: 'area' },
  'italian countryside': { code: 'ITA', country: 'Italy', region: 'europe', type: 'area' },

  // Europe - United Kingdom
  'london': { code: 'LON', country: 'United Kingdom', region: 'europe', type: 'city' },
  'edinburgh': { code: 'EDI', country: 'United Kingdom', region: 'europe', type: 'city' },
  'manchester': { code: 'MAN', country: 'United Kingdom', region: 'europe', type: 'city' },
  'oxford': { code: 'OXF', country: 'United Kingdom', region: 'europe', type: 'city' },
  'liverpool': { code: 'LPL', country: 'United Kingdom', region: 'europe', type: 'city' },
  'cotswolds': { code: 'COT', country: 'United Kingdom', region: 'europe', type: 'area' },
  'english countryside': { code: 'ENG', country: 'United Kingdom', region: 'europe', type: 'area' },
  'scottish countryside': { code: 'SCO', country: 'United Kingdom', region: 'europe', type: 'area' },

  // Europe - Spain & Portugal
  'barcelona': { code: 'BCN', country: 'Spain', region: 'europe', type: 'city' },
  'madrid': { code: 'MAD', country: 'Spain', region: 'europe', type: 'city' },
  'granada': { code: 'GRX', country: 'Spain', region: 'europe', type: 'city' },
  'sevilla': { code: 'SVQ', country: 'Spain', region: 'europe', type: 'city' },
  'seville': { code: 'SVQ', country: 'Spain', region: 'europe', type: 'city' },
  'cordoba': { code: 'ODB', country: 'Spain', region: 'europe', type: 'city' },
  'córdoba': { code: 'ODB', country: 'Spain', region: 'europe', type: 'city' },
  'lisbon': { code: 'LIS', country: 'Portugal', region: 'europe', type: 'city' },
  'porto': { code: 'OPO', country: 'Portugal', region: 'europe', type: 'city' },

  // Europe - Germany & Central Europe
  'berlin': { code: 'BER', country: 'Germany', region: 'europe', type: 'city' },
  'munich': { code: 'MUC', country: 'Germany', region: 'europe', type: 'city' },
  'düsseldorf': { code: 'DUS', country: 'Germany', region: 'europe', type: 'city' },
  'dusseldorf': { code: 'DUS', country: 'Germany', region: 'europe', type: 'city' },
  'leipzig': { code: 'LEJ', country: 'Germany', region: 'europe', type: 'city' },
  'dessau': { code: 'DES', country: 'Germany', region: 'europe', type: 'city' },
  'vienna': { code: 'VIE', country: 'Austria', region: 'europe', type: 'city' },
  'prague': { code: 'PRG', country: 'Czech Republic', region: 'europe', type: 'city' },
  'budapest': { code: 'BUD', country: 'Hungary', region: 'europe', type: 'city' },

  // Europe - Northern Europe
  'copenhagen': { code: 'CPH', country: 'Denmark', region: 'europe', type: 'city' },
  'ikast': { code: 'IKA', country: 'Denmark', region: 'europe', type: 'city' },
  'stockholm': { code: 'ARN', country: 'Sweden', region: 'europe', type: 'city' },
  'oslo': { code: 'OSL', country: 'Norway', region: 'europe', type: 'city' },
  'helsinki': { code: 'HEL', country: 'Finland', region: 'europe', type: 'city' },
  'iceland': { code: 'ICE', country: 'Iceland', region: 'europe', type: 'area' },

  // Europe - Other
  'amsterdam': { code: 'AMS', country: 'Netherlands', region: 'europe', type: 'city' },
  'rotterdam': { code: 'RTM', country: 'Netherlands', region: 'europe', type: 'city' },
  'dublin': { code: 'DUB', country: 'Ireland', region: 'europe', type: 'city' },
  'irish countryside': { code: 'IRE', country: 'Ireland', region: 'europe', type: 'area' },
  'antwerp': { code: 'ANR', country: 'Belgium', region: 'europe', type: 'city' },
  'geneva': { code: 'GVA', country: 'Switzerland', region: 'europe', type: 'city' },
  'zurich': { code: 'ZRH', country: 'Switzerland', region: 'europe', type: 'city' },
  'zürich': { code: 'ZRH', country: 'Switzerland', region: 'europe', type: 'city' },
  'monte carlo': { code: 'MCM', country: 'Monaco', region: 'europe', type: 'city' },
  'monaco': { code: 'MCM', country: 'Monaco', region: 'europe', type: 'city' },
  'kyiv': { code: 'IEV', country: 'Ukraine', region: 'europe', type: 'city' },
  'istanbul': { code: 'IST', country: 'Turkey', region: 'europe', type: 'city' },

  // Africa & Middle East
  'marrakesh': { code: 'RAK', country: 'Morocco', region: 'africa_middle_east', type: 'city' },
  'marrakech': { code: 'RAK', country: 'Morocco', region: 'africa_middle_east', type: 'city' },
  'lagos': { code: 'LOS', country: 'Nigeria', region: 'africa_middle_east', type: 'city' },
  'cairo': { code: 'CAI', country: 'Egypt', region: 'africa_middle_east', type: 'city' },
  'cape town': { code: 'CPT', country: 'South Africa', region: 'africa_middle_east', type: 'city' },
  'dubai': { code: 'DXB', country: 'United Arab Emirates', region: 'africa_middle_east', type: 'city' },

  // Asia & Pacific
  'tokyo': { code: 'TYO', country: 'Japan', region: 'asia_pacific', type: 'city' },
  'kyoto': { code: 'KYO', country: 'Japan', region: 'asia_pacific', type: 'city' },
  'osaka': { code: 'KIX', country: 'Japan', region: 'asia_pacific', type: 'city' },
  'kobe': { code: 'UKB', country: 'Japan', region: 'asia_pacific', type: 'city' },
  'seoul': { code: 'SEL', country: 'South Korea', region: 'asia_pacific', type: 'city' },
  'sol': { code: 'SEL', country: 'South Korea', region: 'asia_pacific', type: 'city' },
  'bangkok': { code: 'BKK', country: 'Thailand', region: 'asia_pacific', type: 'city' },
  'hanoi': { code: 'HAN', country: 'Vietnam', region: 'asia_pacific', type: 'city' },
  'hong kong': { code: 'HKG', country: 'Hong Kong', region: 'asia_pacific', type: 'city' },
  'mumbai': { code: 'BOM', country: 'India', region: 'asia_pacific', type: 'city' },
  'sydney': { code: 'SYD', country: 'Australia', region: 'asia_pacific', type: 'city' },
  'melbourne': { code: 'MEL', country: 'Australia', region: 'asia_pacific', type: 'city' },
  'auckland': { code: 'AKL', country: 'New Zealand', region: 'asia_pacific', type: 'city' }
};

const DESTINATION_TYPES = {
  CITY: 'city',
  COUNTY: 'county',
  AREA: 'area'
};

const DESTINATION_TYPE_LABELS = {
  city: 'City',
  county: 'County',
  area: 'Area'
};

const DESTINATION_TYPES_KEY = 'flaneur_destination_types_v1';

function getCustomDestinationTypes() {
  try {
    const raw = localStorage.getItem(DESTINATION_TYPES_KEY);
    if (!raw) return {};
    return JSON.parse(raw) || {};
  } catch (e) {
    return {};
  }
}

function saveDestinationType(destinationName, type) {
  if (!destinationName || !type) return;
  try {
    const types = getCustomDestinationTypes();
    types[destinationName.toLowerCase().trim()] = type;
    localStorage.setItem(DESTINATION_TYPES_KEY, JSON.stringify(types));
  } catch (e) {
    console.error('Failed to save destination type', e);
  }
}

function detectDestinationType(name) {
  if (!name) return 'city';
  const lower = name.toLowerCase().trim();
  const customTypes = getCustomDestinationTypes();
  if (customTypes[lower]) {
    return customTypes[lower];
  }
  if (KNOWN_CITY_META[lower] && KNOWN_CITY_META[lower].type) {
    return KNOWN_CITY_META[lower].type;
  }
  if (/\bcounty\b/i.test(lower)) {
    return 'county';
  }
  if (/\b(valley|area|region|coast|desert|islands?|hills|district|cotswolds|countryside)\b/i.test(lower)) {
    return 'area';
  }
  return 'city';
}

const US_STATES = [
  'Alabama', 'Alaska', 'Arizona', 'Arkansas', 'California', 'Colorado', 'Connecticut',
  'Delaware', 'Florida', 'Georgia', 'Hawaii', 'Idaho', 'Illinois', 'Indiana', 'Iowa',
  'Kansas', 'Kentucky', 'Louisiana', 'Maine', 'Maryland', 'Massachusetts', 'Michigan',
  'Minnesota', 'Mississippi', 'Missouri', 'Montana', 'Nebraska', 'Nevada', 'New Hampshire',
  'New Jersey', 'New Mexico', 'New York', 'North Carolina', 'North Dakota', 'Ohio',
  'Oklahoma', 'Oregon', 'Pennsylvania', 'Rhode Island', 'South Carolina', 'South Dakota',
  'Tennessee', 'Texas', 'Utah', 'Vermont', 'Virginia', 'Washington', 'West Virginia',
  'Wisconsin', 'Wyoming', 'District of Columbia', 'Puerto Rico'
];

const US_STATE_ABBRS = {
  AL: 'Alabama', AK: 'Alaska', AZ: 'Arizona', AR: 'Arkansas', CA: 'California',
  CO: 'Colorado', CT: 'Connecticut', DE: 'Delaware', FL: 'Florida', GA: 'Georgia',
  HI: 'Hawaii', ID: 'Idaho', IL: 'Illinois', IN: 'Indiana', IA: 'Iowa',
  KS: 'Kansas', KY: 'Kentucky', LA: 'Louisiana', ME: 'Maine', MD: 'Maryland',
  MA: 'Massachusetts', MI: 'Michigan', MN: 'Minnesota', MS: 'Mississippi', MO: 'Missouri',
  MT: 'Montana', NE: 'Nebraska', NV: 'Nevada', NH: 'New Hampshire', NJ: 'New Jersey',
  NM: 'New Mexico', NY: 'New York', NC: 'North Carolina', ND: 'North Dakota', OH: 'Ohio',
  OK: 'Oklahoma', OR: 'Oregon', PA: 'Pennsylvania', RI: 'Rhode Island', SC: 'South Carolina',
  SD: 'South Dakota', TN: 'Tennessee', TX: 'Texas', UT: 'Utah', VT: 'Vermont',
  VA: 'Virginia', WA: 'Washington', WV: 'West Virginia', WI: 'Wisconsin', WY: 'Wyoming', DC: 'District of Columbia'
};

function getDestinationDivision(cityName, meta) {
  const m = meta || getDestinationMeta(cityName);
  const rawCountry = (m.country || '').trim();
  const rawCity = (cityName || '').trim();

  // 1. Direct US State match in country
  const stateInCountry = US_STATES.find(s => new RegExp('\\b' + s + '\\b', 'i').test(rawCountry));
  if (stateInCountry) return stateInCountry;

  // 2. Abbreviation in country (e.g. 'CA, USA' or 'NY')
  for (const [abbr, fullName] of Object.entries(US_STATE_ABBRS)) {
    if (new RegExp('(^|\\W)' + abbr + '(\\W|$)', 'i').test(rawCountry)) {
      return fullName;
    }
  }

  // 3. State name in city string (e.g. 'Austin, Texas' or 'Savannah, Georgia')
  const stateInCity = US_STATES.find(s => new RegExp('\\b' + s + '\\b', 'i').test(rawCity));
  if (stateInCity) return stateInCity;

  // 4. State abbreviation in city string (e.g. 'Denver, CO')
  for (const [abbr, fullName] of Object.entries(US_STATE_ABBRS)) {
    if (new RegExp(',\\s*' + abbr + '(\\W|$)', 'i').test(rawCity)) {
      return fullName;
    }
  }

  // 5. UK normalization
  if (rawCountry === 'UK' || rawCountry.toLowerCase().includes('scotland') || rawCountry.toLowerCase().includes('england')) {
    return 'United Kingdom';
  }

  // 6. Generic USA fallback
  if (rawCountry === 'USA' || rawCountry === 'United States') {
    return 'United States';
  }

  return rawCountry || 'Other Destinations';
}

function getDestinationMeta(cityName) {
  if (!cityName) {
    return {
      code: '---',
      country: 'Destination',
      division: 'Other Destinations',
      region: 'other',
      type: 'city',
      typeLabel: 'City'
    };
  }
  const lower = cityName.toLowerCase().trim();
  const customTypes = getCustomDestinationTypes();
  const detectedType = customTypes[lower] || detectDestinationType(cityName);

  if (KNOWN_CITY_META[lower]) {
    const meta = KNOWN_CITY_META[lower];
    const type = customTypes[lower] || meta.type || detectedType;
    let country = meta.country || 'Destination';
    const stateMatch = US_STATES.find(s => new RegExp('\\b' + s + '\\b', 'i').test(country));
    if (stateMatch) {
      country = stateMatch;
    }
    return {
      code: meta.code,
      country: country,
      division: country,
      region: meta.region || 'other',
      type: type,
      typeLabel: DESTINATION_TYPE_LABELS[type] || 'Destination'
    };
  }

  // Check if cityName has state info
  let detectedCountry = 'Destination';
  let detectedRegion = 'other';
  const stateInCity = US_STATES.find(s => new RegExp('\\b' + s + '\\b', 'i').test(cityName));
  if (stateInCity) {
    detectedCountry = stateInCity;
    detectedRegion = 'americas';
  } else {
    for (const [abbr, fullName] of Object.entries(US_STATE_ABBRS)) {
      if (new RegExp(',\\s*' + abbr + '(\\W|$)', 'i').test(cityName)) {
        detectedCountry = fullName;
        detectedRegion = 'americas';
        break;
      }
    }
  }

  const code = cityName.replace(/[^a-zA-Z]/g, '').slice(0, 3).toUpperCase() || 'DST';
  return {
    code,
    country: detectedCountry,
    division: detectedCountry,
    region: detectedRegion,
    type: detectedType,
    typeLabel: DESTINATION_TYPE_LABELS[detectedType] || 'Destination'
  };
}

function getCityMeta(cityName) {
  return getDestinationMeta(cityName);
}

function getCityRegion(cityName) {
  const meta = getDestinationMeta(cityName);
  return meta.region || 'other';
}

const CATEGORIES = [
  {
    id: 'matcha_coffee',
    label: 'coffee & matcha',
    code: '01',
    color: '#0047ab',
    iconSvg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8h1a4 4 0 0 1 0 8h-1"></path><path d="M2 8h16v9a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V8z"></path><line x1="6" y1="1" x2="6" y2="4"></line><line x1="10" y1="1" x2="10" y2="4"></line><line x1="14" y1="1" x2="14" y2="4"></line></svg>'
  },
  {
    id: 'pastry_bakery',
    label: 'bakery & pastry',
    code: '02',
    color: '#0047ab',
    iconSvg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 17c1-3 3-7 8-7s7 4 8 7"></path><path d="M3 13c1.5-4 5.5-8 9-8s7.5 4 9 8"></path><path d="M7 16a3 3 0 0 1 5-2 3 3 0 0 1 5 2"></path></svg>'
  },
  {
    id: 'food_dining',
    label: 'food & dining',
    code: '03',
    color: '#0047ab',
    iconSvg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 2v6a3 3 0 0 1-3 3 3 3 0 0 1-3-3V2"></path><path d="M15 2v19"></path><path d="M5 2v19"></path><path d="M2 2v6a3 3 0 0 0 3 3 3 3 0 0 0 3-3V2"></path></svg>'
  },
  {
    id: 'wine_small_plates',
    label: 'wine & small plates',
    code: '04',
    color: '#0047ab',
    iconSvg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 22h8"></path><path d="M12 15v7"></path><path d="M12 15a5 5 0 0 0 5-5V3H7v7a5 5 0 0 0 5 5z"></path></svg>'
  },
  {
    id: 'cocktails_nightlife',
    label: 'cocktails & nightlife',
    code: '05',
    color: '#0047ab',
    iconSvg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 22h8"></path><path d="M12 11v11"></path><path d="m19 3-7 8-7-8Z"></path></svg>'
  },
  {
    id: 'hotels_stays',
    label: 'hotels & stays',
    code: '06',
    color: '#0047ab',
    iconSvg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 4v16"></path><path d="M2 8h18a2 2 0 0 1 2 2v10"></path><path d="M2 17h20"></path><path d="M6 8v9"></path></svg>'
  },
  {
    id: 'shops_retail',
    label: 'shops & boutiques',
    code: '07',
    color: '#0047ab',
    iconSvg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"></path><path d="M3 6h18"></path><path d="M16 10a4 4 0 0 1-8 0"></path></svg>'
  },
  {
    id: 'museums_art',
    label: 'museums & galleries',
    code: '08',
    color: '#0047ab',
    iconSvg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="2" y1="22" x2="22" y2="22"></line><line x1="4" y1="9" x2="4" y2="20"></line><line x1="9" y1="9" x2="9" y2="20"></line><line x1="15" y1="9" x2="15" y2="20"></line><line x1="20" y1="9" x2="20" y2="20"></line><polygon points="12 2 2 7 22 7"></polygon></svg>'
  },
  {
    id: 'concerts_music',
    label: 'concerts & music',
    code: '09',
    color: '#0047ab',
    iconSvg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V5l12-2v13"></path><circle cx="6" cy="18" r="3"></circle><circle cx="18" cy="16" r="3"></circle></svg>'
  },
  {
    id: 'ceramics_craft',
    label: 'ceramics & craft',
    code: '10',
    color: '#0047ab',
    iconSvg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3h8"></path><path d="M9 3v2c0 1-2 2-3 4-1.5 3-1 6 1 8 1.5 1.5 2 2.5 2 4h6c0-1.5.5-2.5 2-4 2-2 2.5-5 1-8-1-2-3-3-3-4V3"></path><line x1="7" y1="21" x2="17" y2="21"></line></svg>'
  },
  {
    id: 'books',
    label: 'books',
    code: '11',
    color: '#0047ab',
    iconSvg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"></path><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"></path></svg>'
  },
  {
    id: 'theater_cinema',
    label: 'theater & cinema',
    code: '12',
    color: '#0047ab',
    iconSvg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="20" height="20" x="2" y="2" rx="2.18" ry="2.18"></rect><line x1="7" x2="7" y1="2" y2="22"></line><line x1="17" x2="17" y1="2" y2="22"></line><line x1="2" x2="22" y1="12" y2="12"></line><line x1="2" x2="7" y1="7" y2="7"></line><line x1="2" x2="7" y1="17" y2="17"></line><line x1="17" x2="22" y1="17" y2="17"></line><line x1="17" x2="22" y1="7" y2="7"></line></svg>'
  },
  {
    id: 'parks_nature',
    label: 'parks & gardens',
    code: '13',
    color: '#0047ab',
    iconSvg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z"></path><path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"></path></svg>'
  },
  {
    id: 'surf_movement',
    label: 'surf & movement',
    code: '14',
    color: '#0047ab',
    iconSvg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 13c3-3 6-3 9 0s6 3 9 0"></path><path d="M2 17c3-3 6-3 9 0s6 3 9 0"></path><path d="M2 9c3-3 6-3 9 0s6 3 9 0"></path></svg>'
  },
  {
    id: 'other',
    label: 'other',
    code: '00',
    color: '#888888',
    iconSvg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"></polygon></svg>'
  }
];

const CATEGORY_MAP = new Map(CATEGORIES.map(c => [c.id, c]));
// Backwards-compatibility aliases
CATEGORY_MAP.set('books_cinema', CATEGORY_MAP.get('books'));
CATEGORY_MAP.set('brunch_lunch', CATEGORY_MAP.get('food_dining'));
CATEGORY_MAP.set('food_wine', CATEGORY_MAP.get('wine_small_plates'));
CATEGORY_MAP.set('bars_nightlife', CATEGORY_MAP.get('cocktails_nightlife'));

function normalizeSpotCategory(spot) {
  if (!spot) return spot;

  // Normalize legacy books_cinema
  if (spot.category === 'books_cinema') {
    const text = `${spot.name || ''} ${spot.notes || ''}`.toLowerCase();
    if (/cinema|film|theatre|theater|repertory|movie|screening/.test(text)) {
      spot.category = 'theater_cinema';
    } else {
      spot.category = 'books';
    }
  }

  // Normalize legacy brunch_lunch to food_dining
  if (spot.category === 'brunch_lunch') {
    spot.category = 'food_dining';
  }

  // Normalize legacy bars_nightlife to cocktails_nightlife
  if (spot.category === 'bars_nightlife') {
    spot.category = 'cocktails_nightlife';
  }

  // Migrate legacy food_wine to wine_small_plates (or food_dining if restaurant)
  if (spot.category === 'food_wine') {
    const text = `${spot.name || ''} ${spot.notes || ''}`.toLowerCase();
    const isWineBar = /\b(wine bar|natural wine|vins\b|enoteca|bodega|cellar|tasting room)\b/.test(text) &&
      !/\b(seafood bar|raw bar|oyster bar|noodle bar|tacos?|ramen|pasta|trattoria|crêperie|creperie|inn\b)\b/.test(text);
    spot.category = isWineBar ? 'wine_small_plates' : 'food_dining';
  }

  return spot;
}

function getStoredCities() {
  try {
    const raw = localStorage.getItem(CITIES_KEY);
    if (!raw) return DEFAULT_CITIES;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed;
    }
    return DEFAULT_CITIES;
  } catch (e) {
    return DEFAULT_CITIES;
  }
}

function saveStoredCities(cities) {
  try {
    localStorage.setItem(CITIES_KEY, JSON.stringify(cities));
  } catch (e) {
    console.error('Failed to save cities', e);
  }
}

function sortSpotsDeterministically(spotsList) {
  if (!Array.isArray(spotsList)) return [];
  return [...spotsList].sort((a, b) => {
    if (a.favorite && !b.favorite) return -1;
    if (!a.favorite && b.favorite) return 1;
    return (a.name || '').localeCompare(b.name || '', undefined, { sensitivity: 'base' });
  });
}

function getStoredSpots() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return null;
    const normalized = parsed.map(normalizeSpotCategory);
    return sortSpotsDeterministically(normalized);
  } catch (e) {
    console.error('Failed to parse stored spots', e);
    return null;
  }
}

function saveStoredSpots(spots) {
  try {
    if (!Array.isArray(spots)) return;
    const sorted = sortSpotsDeterministically(spots);
    // Sanitize any massive data URLs to safeguard localStorage quota
    const sanitized = sorted.map(s => {
      if (s.photoUrl && s.photoUrl.startsWith('data:image') && s.photoUrl.length > 5000) {
        const { photoUrl, ...rest } = s;
        return rest;
      }
      return s;
    });
    localStorage.setItem(STORAGE_KEY, JSON.stringify(sanitized));
  } catch (e) {
    console.error('Failed to save spots to localStorage', e);
  }
}

function readPendingIdSet(key) {
  try {
    const raw = localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : [];
    return new Set(Array.isArray(parsed) ? parsed.map(String) : []);
  } catch (e) {
    return new Set();
  }
}

function writePendingIdSet(key, set) {
  try {
    localStorage.setItem(key, JSON.stringify([...set]));
  } catch (e) {
    console.error('Failed to save pending sync queue', e);
  }
}

function toIdList(spotIds) {
  return (Array.isArray(spotIds) ? spotIds : [spotIds])
    .filter(id => id !== undefined && id !== null && id !== '')
    .map(String);
}

/** Returns the set of spot IDs with local edits/additions awaiting cloud sync. */
function getPendingSpotUpserts() {
  return readPendingIdSet(PENDING_UPSERTS_KEY);
}

/** Records spot ID(s) as needing cloud upsert and clears any pending delete for them. */
function markSpotPendingUpsert(spotIds) {
  const ids = toIdList(spotIds);
  if (ids.length === 0) return;
  const upserts = readPendingIdSet(PENDING_UPSERTS_KEY);
  const deletes = readPendingIdSet(PENDING_DELETES_KEY);
  ids.forEach(id => {
    upserts.add(id);
    deletes.delete(id);
  });
  writePendingIdSet(PENDING_UPSERTS_KEY, upserts);
  writePendingIdSet(PENDING_DELETES_KEY, deletes);
}

/** Clears spot ID(s) from the pending cloud upsert queue after successful sync. */
function clearSpotPendingUpsert(spotIds) {
  const ids = toIdList(spotIds);
  if (ids.length === 0) return;
  const upserts = readPendingIdSet(PENDING_UPSERTS_KEY);
  ids.forEach(id => upserts.delete(id));
  writePendingIdSet(PENDING_UPSERTS_KEY, upserts);
}

/** Returns the set of spot IDs deleted locally and awaiting cloud deletion. */
function getPendingSpotDeletes() {
  return readPendingIdSet(PENDING_DELETES_KEY);
}

/** Records spot ID(s) as needing cloud deletion and clears any pending upsert for them. */
function markSpotPendingDelete(spotIds) {
  const ids = toIdList(spotIds);
  if (ids.length === 0) return;
  const deletes = readPendingIdSet(PENDING_DELETES_KEY);
  const upserts = readPendingIdSet(PENDING_UPSERTS_KEY);
  ids.forEach(id => {
    deletes.add(id);
    upserts.delete(id);
  });
  writePendingIdSet(PENDING_DELETES_KEY, deletes);
  writePendingIdSet(PENDING_UPSERTS_KEY, upserts);
}

/** Clears spot ID(s) from the pending cloud deletion queue after successful sync. */
function clearSpotPendingDelete(spotIds) {
  const ids = toIdList(spotIds);
  if (ids.length === 0) return;
  const deletes = readPendingIdSet(PENDING_DELETES_KEY);
  ids.forEach(id => deletes.delete(id));
  writePendingIdSet(PENDING_DELETES_KEY, deletes);
}

function exportBackupJSON(spots, cities) {
  const data = {
    version: '1.0',
    exportedAt: new Date().toISOString(),
    cities: cities || getStoredCities(),
    spots: spots || getStoredSpots() || []
  };
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `archival-field-guide-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}


// --- js/sample-data.js ---
// Sample curated spots for initial load with verified editorial photography across all categories

const SAMPLE_SPOTS = [
  // --- TOKYO ---
  {
    id: 'tokyo-1',
    name: 'Koffee Mameya Kakeru',
    city: 'Tokyo',
    neighborhood: 'Kiyosumi Shirakawa',
    category: 'matcha_coffee',
    status: 'visited',
    favorite: true,
    lat: 35.6811,
    lng: 139.8078,
    daysOpen: 'Thu-Tue',
    hours: '11:00 - 19:00',
    notes: 'Incredible coffee omakase tasting menu. Quiet, meditative space designed with dark wood counters.',
    visitDate: '2025-04-12',
    photoUrl: 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?auto=format&fit=crop&w=800&q=80'
  },
  {
    id: 'tokyo-2',
    name: 'Satén Japanese Tea',
    city: 'Tokyo',
    neighborhood: 'Nishi-Ogikubo',
    category: 'matcha_coffee',
    status: 'visited',
    favorite: true,
    lat: 35.7032,
    lng: 139.5985,
    daysOpen: 'Tue-Sun',
    hours: '10:00 - 19:00',
    notes: 'The ceremonial matcha latte with layered milk is perfection. Sit near the wood window counter.',
    visitDate: '2025-04-14',
    photoUrl: 'https://images.unsplash.com/photo-1536256263959-770b48d82b0a?auto=format&fit=crop&w=800&q=80'
  },
  {
    id: 'tokyo-3',
    name: 'Meguro Pottery Studio & Gallery',
    city: 'Tokyo',
    neighborhood: 'Meguro',
    category: 'ceramics_craft',
    status: 'wishlist',
    favorite: false,
    lat: 35.6339,
    lng: 139.7158,
    daysOpen: 'Wed-Sun',
    hours: '12:00 - 18:00',
    notes: 'Handmade stoneware vessels by contemporary regional potters. Minimal raw wood display plinths.',
    visitDate: '',
    photoUrl: 'https://images.unsplash.com/photo-1610701596007-11502861dcfa?auto=format&fit=crop&w=800&q=80'
  },
  {
    id: 'tokyo-4',
    name: 'Daikanyama T-Site (Tsutaya Books)',
    city: 'Tokyo',
    neighborhood: 'Daikanyama',
    category: 'books',
    status: 'visited',
    favorite: true,
    lat: 35.6492,
    lng: 139.6998,
    daysOpen: 'Daily',
    hours: '09:00 - 22:00',
    notes: 'Architectural masterpiece by Klein Dytham. Exceptional design, architecture, and film magazine archive.',
    visitDate: '2025-04-15',
    photoUrl: 'https://images.unsplash.com/photo-1521587760476-6c12a4b040da?auto=format&fit=crop&w=800&q=80'
  },
  {
    id: 'tokyo-5',
    name: 'Buvette Tokyo',
    city: 'Tokyo',
    neighborhood: 'Yurakucho',
    category: 'pastry_bakery',
    status: 'wishlist',
    favorite: false,
    lat: 35.6738,
    lng: 139.7594,
    daysOpen: 'Daily',
    hours: '11:00 - 21:00',
    notes: 'Steamed walnut bread and chocolate mousse; lovely spot to pause before an afternoon walk.',
    visitDate: '',
    photoUrl: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=800&q=80'
  },
  {
    id: 'tokyo-6',
    name: '21_21 Design Sight',
    city: 'Tokyo',
    neighborhood: 'Roppongi',
    category: 'museums_art',
    status: 'visited',
    favorite: true,
    lat: 35.6664,
    lng: 139.7303,
    daysOpen: 'Wed-Mon',
    hours: '10:00 - 19:00',
    notes: 'Subterranean design museum conceived by Issey Miyake and Tadao Ando. Clean concrete angles with thoughtful material exhibitions.',
    visitDate: '2025-04-13',
    photoUrl: 'images/spots/tokyo-6.jpg'
  },
  {
    id: 'tokyo-7',
    name: 'Dover Street Market Ginza',
    city: 'Tokyo',
    neighborhood: 'Ginza',
    category: 'shops_retail',
    status: 'visited',
    favorite: false,
    lat: 35.6702,
    lng: 139.7635,
    daysOpen: 'Daily',
    hours: '11:00 - 20:00',
    notes: 'Seven floors of avant-garde fashion installations, Comme des Garçons archives, and Rose Bakery on the top floor.',
    visitDate: '2025-04-16',
    photoUrl: 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=800&q=80'
  },
  {
    id: 'tokyo-8',
    name: 'Blue Note Tokyo',
    city: 'Tokyo',
    neighborhood: 'Minami-Aoyama',
    category: 'concerts_music',
    status: 'wishlist',
    favorite: true,
    lat: 35.6617,
    lng: 139.7153,
    daysOpen: 'Daily',
    hours: '17:30 - 23:00',
    notes: 'Intimate live jazz hall with legendary acoustics, low mood lighting, and impeccable Japanese service.',
    visitDate: '',
    photoUrl: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=800&q=80'
  },
  {
    id: 'tokyo-9',
    name: 'Meiji Jingu Gyoen & Forest Walk',
    city: 'Tokyo',
    neighborhood: 'Shibuya',
    category: 'parks_nature',
    status: 'visited',
    favorite: true,
    lat: 35.6764,
    lng: 139.6993,
    daysOpen: 'Daily',
    hours: '06:00 - 18:00',
    notes: 'Towering cedar and cypress canopy, soft gravel pathways, and the secluded inner iris garden pond.',
    visitDate: '2025-04-11',
    photoUrl: 'https://images.unsplash.com/photo-1503899036084-c55cdd92da26?auto=format&fit=crop&w=800&q=80'
  },

  // --- PARIS ---
  {
    id: 'paris-1',
    name: 'Mokonuts',
    city: 'Paris',
    neighborhood: '11th Arr. (Voltaire)',
    category: 'pastry_bakery',
    status: 'visited',
    favorite: true,
    lat: 48.8524,
    lng: 2.3831,
    daysOpen: 'Mon-Fri',
    hours: '09:00 - 16:30',
    notes: 'Legendary rye miso chocolate chip cookies and seasonal savory lunch plates. Reservations essential.',
    visitDate: '2024-10-08',
    photoUrl: 'https://images.unsplash.com/photo-1499636136210-6f4ee915583e?auto=format&fit=crop&w=800&q=80'
  },
  {
    id: 'paris-2',
    name: 'Ten Belles Bread',
    city: 'Paris',
    neighborhood: '11th Arr. / Bastille',
    category: 'pastry_bakery',
    status: 'visited',
    favorite: false,
    lat: 48.8541,
    lng: 2.3789,
    daysOpen: 'Daily',
    hours: '08:30 - 18:00',
    notes: 'Crisp sourdough focaccia with sea salt and rosemary, plus great oat flat whites.',
    visitDate: '2024-10-09',
    photoUrl: 'https://images.unsplash.com/photo-1589367920969-ab8e050bbb04?auto=format&fit=crop&w=800&q=80'
  },
  {
    id: 'paris-3',
    name: 'Atelier Céramique Marais',
    city: 'Paris',
    neighborhood: 'Le Marais',
    category: 'ceramics_craft',
    status: 'wishlist',
    favorite: true,
    lat: 48.8598,
    lng: 2.3621,
    daysOpen: 'Wed-Sat',
    hours: '11:00 - 19:00',
    notes: 'Delicate porcelain and textured stoneware cups by independent French ceramicists.',
    visitDate: '',
    photoUrl: 'https://images.unsplash.com/photo-1565193566173-7a0ee3dbe261?auto=format&fit=crop&w=800&q=80'
  },
  {
    id: 'paris-4',
    name: 'Cinéma du Panthéon & Salon de Thé',
    city: 'Paris',
    neighborhood: '5th Arr. (Latin Quarter)',
    category: 'theater_cinema',
    status: 'wishlist',
    favorite: false,
    lat: 48.8471,
    lng: 2.3444,
    daysOpen: 'Daily',
    hours: '13:30 - 22:30',
    notes: 'One of the oldest functioning indie cinemas in Paris. The loft tea salon was designed by Catherine Deneuve.',
    visitDate: '',
    photoUrl: 'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?auto=format&fit=crop&w=800&q=80'
  },
  {
    id: 'paris-5',
    name: 'Dreamin Man Café',
    city: 'Paris',
    neighborhood: '11th Arr.',
    category: 'matcha_coffee',
    status: 'visited',
    favorite: true,
    lat: 48.8631,
    lng: 2.3705,
    daysOpen: 'Wed-Sun',
    hours: '09:00 - 17:00',
    notes: 'Cozy, rustic specialty coffee bar run by Yuichiro & Yui. Warm Japanese hospitality and fresh scones.',
    visitDate: '2024-10-10',
    photoUrl: 'https://images.unsplash.com/photo-1554118811-1e0d58224f24?auto=format&fit=crop&w=800&q=80'
  },
  {
    id: 'paris-6',
    name: 'Bourse de Commerce (Pinault Collection)',
    city: 'Paris',
    neighborhood: '1st Arr. (Les Halles)',
    category: 'museums_art',
    status: 'visited',
    favorite: true,
    lat: 48.8628,
    lng: 2.3429,
    daysOpen: 'Wed-Mon',
    hours: '11:00 - 19:00',
    notes: '18th-century grain exchange transformed by Tadao Ando with a massive raw concrete cylinder under glass dome frescoes.',
    visitDate: '2024-10-07',
    photoUrl: 'https://images.unsplash.com/photo-1565008447742-97f6f38c985c?auto=format&fit=crop&w=800&q=80'
  },
  {
    id: 'paris-7',
    name: 'Merci Paris',
    city: 'Paris',
    neighborhood: 'Le Marais',
    category: 'shops_retail',
    status: 'visited',
    favorite: true,
    lat: 48.8604,
    lng: 2.3667,
    daysOpen: 'Mon-Sat',
    hours: '10:00 - 19:30',
    notes: 'Sunlit loft space with washed linen bedding, vintage homewares, indie garments, and the courtyard Fiat 500.',
    visitDate: '2024-10-09',
    photoUrl: 'https://images.unsplash.com/photo-1472851294608-062f824d29cc?auto=format&fit=crop&w=800&q=80'
  },
  {
    id: 'paris-8',
    name: 'Philharmonie de Paris',
    city: 'Paris',
    neighborhood: '19th Arr. (La Villette)',
    category: 'concerts_music',
    status: 'wishlist',
    favorite: false,
    lat: 48.8916,
    lng: 2.3942,
    daysOpen: 'Tue-Sun',
    hours: 'Times vary by show',
    notes: 'Jean Nouvel metallic folded-bird exterior with an organic vineyard-style auditorium delivering crisp acoustic immersion.',
    visitDate: '',
    photoUrl: 'https://images.unsplash.com/photo-1465847899084-d164df4dedc6?auto=format&fit=crop&w=800&q=80'
  },
  {
    id: 'paris-9',
    name: 'Jardin du Palais Royal',
    city: 'Paris',
    neighborhood: '1st Arr.',
    category: 'parks_nature',
    status: 'visited',
    favorite: true,
    lat: 48.8648,
    lng: 2.3372,
    daysOpen: 'Daily',
    hours: '08:00 - 20:30',
    notes: 'Striped Daniel Buren columns in the inner cour, shaded double rows of linden trees, and central fountain.',
    visitDate: '2024-10-08',
    photoUrl: 'https://images.unsplash.com/photo-1502602898657-3e91760cbb34?auto=format&fit=crop&w=800&q=80'
  },

  // --- LOS ANGELES ---
  {
    id: 'la-1',
    name: 'Maru Coffee',
    city: 'Los Angeles',
    neighborhood: 'Los Feliz',
    category: 'matcha_coffee',
    status: 'visited',
    favorite: true,
    lat: 34.1018,
    lng: -118.2872,
    daysOpen: 'Daily',
    hours: '07:00 - 17:00',
    notes: 'Minimalist wood aesthetic, incredible Iced Long Black and signature Cream Top latte.',
    visitDate: '2025-08-20',
    photoUrl: 'https://images.unsplash.com/photo-1517256064527-09c73fc73e38?auto=format&fit=crop&w=800&q=80'
  },
  {
    id: 'la-2',
    name: 'Still Life Ceramics',
    city: 'Los Angeles',
    neighborhood: 'Row DTLA',
    category: 'ceramics_craft',
    status: 'visited',
    favorite: true,
    lat: 34.0326,
    lng: -118.2392,
    daysOpen: 'Daily',
    hours: '11:00 - 18:00',
    notes: 'Beautiful studio space with curated shelves of ceramics by local LA makers and glaze inspirations.',
    visitDate: '2025-08-22',
    photoUrl: 'https://images.unsplash.com/photo-1578749556568-bc2c40e68b61?auto=format&fit=crop&w=800&q=80'
  },
  {
    id: 'la-3',
    name: 'Dayglow Coffee & Matcha',
    city: 'Los Angeles',
    neighborhood: 'Silver Lake',
    category: 'matcha_coffee',
    status: 'wishlist',
    favorite: false,
    lat: 34.0862,
    lng: -118.2731,
    daysOpen: 'Daily',
    hours: '07:00 - 16:00',
    notes: 'Pastel aesthetic, rotating international roasters, and inventive seasonal matcha concoctions.',
    visitDate: '',
    photoUrl: 'https://images.unsplash.com/photo-1515823662972-da6a2e4d3002?auto=format&fit=crop&w=800&q=80'
  },
  {
    id: 'la-4',
    name: 'Malibu First Point / Surfrider Beach',
    city: 'Los Angeles',
    neighborhood: 'Malibu',
    category: 'surf_movement',
    status: 'visited',
    favorite: true,
    lat: 34.0353,
    lng: -118.6775,
    daysOpen: 'Daily',
    hours: 'Dawn to Dusk',
    notes: 'Classic peeling right-hand point break. Best on S/SW swell at low to mid tide with a longboard.',
    visitDate: '2025-07-14',
    photoUrl: 'https://images.unsplash.com/photo-1502680390469-be75c86b636f?auto=format&fit=crop&w=800&q=80'
  },
  {
    id: 'la-5',
    name: 'Skylight Books & Arts Annex',
    city: 'Los Angeles',
    neighborhood: 'Los Feliz',
    category: 'books',
    status: 'visited',
    favorite: false,
    lat: 34.1022,
    lng: -118.2879,
    daysOpen: 'Daily',
    hours: '10:00 - 22:00',
    notes: 'Iconic independent bookstore anchored around a ficus tree. Great film essays and literary fiction section.',
    visitDate: '2025-08-20',
    photoUrl: 'https://images.unsplash.com/photo-1526721940322-10fb6e3ae94a?auto=format&fit=crop&w=800&q=80'
  },
  {
    id: 'la-6',
    name: 'The Broad',
    city: 'Los Angeles',
    neighborhood: 'Downtown LA',
    category: 'museums_art',
    status: 'visited',
    favorite: true,
    lat: 34.0545,
    lng: -118.2505,
    daysOpen: 'Tue-Sun',
    hours: '11:00 - 17:00',
    notes: 'Honeycomb facade filtering diffused daylight across contemporary works by Barbara Kruger, Basquiat, and Kusama.',
    visitDate: '2025-08-19',
    photoUrl: 'https://images.unsplash.com/photo-1518998053901-5348d3961a04?auto=format&fit=crop&w=800&q=80'
  },
  {
    id: 'la-7',
    name: 'Mohawk General Store',
    city: 'Los Angeles',
    neighborhood: 'Silver Lake',
    category: 'shops_retail',
    status: 'visited',
    favorite: false,
    lat: 34.0798,
    lng: -118.2612,
    daysOpen: 'Daily',
    hours: '11:00 - 19:00',
    notes: 'Curated menswear, womenswear, and bespoke homewares in the heart of Sunset Junction.',
    visitDate: '2025-08-21',
    photoUrl: 'https://images.unsplash.com/photo-1489987707025-afc232f7ea0f?auto=format&fit=crop&w=800&q=80'
  },
  {
    id: 'la-8',
    name: 'Walt Disney Concert Hall',
    city: 'Los Angeles',
    neighborhood: 'Downtown LA',
    category: 'concerts_music',
    status: 'wishlist',
    favorite: true,
    lat: 34.0553,
    lng: -118.2498,
    daysOpen: 'Daily',
    hours: 'Times vary by show',
    notes: 'Sculptural stainless-steel curves by Frank Gehry with warmth-radiating Douglas fir auditorium interiors.',
    visitDate: '',
    photoUrl: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?auto=format&fit=crop&w=800&q=80'
  },
  {
    id: 'la-9',
    name: 'The Huntington Japanese & Desert Gardens',
    city: 'Los Angeles',
    neighborhood: 'San Marino',
    category: 'parks_nature',
    status: 'visited',
    favorite: true,
    lat: 34.1293,
    lng: -118.1145,
    daysOpen: 'Wed-Mon',
    hours: '10:00 - 17:00',
    notes: 'Moon bridge, koi pond, tranquil bonsai court, and extraordinary collection of arid desert succulents.',
    visitDate: '2025-08-23',
    photoUrl: 'https://images.unsplash.com/photo-1585320806297-9794b3e4eeae?auto=format&fit=crop&w=800&q=80'
  },
  // --- IRISH COUNTRYSIDE ---
  {
    id: 'irish-countryside-ballymaloe',
    name: 'Ballymaloe House Hotel',
    city: 'Irish Countryside',
    neighborhood: 'Shanagarry, Co. Cork',
    category: 'hotels_stays',
    status: 'wishlist',
    favorite: true,
    lat: 51.865236,
    lng: -8.074810,
    daysOpen: 'Daily',
    hours: 'Check-in 15:00 · Dinner 18:30 - 21:00',
    notes: 'Historic 17th-century country house hotel and birthplace of modern Irish farm-to-table cuisine founded by Myrtle Allen. Surrounded by rolling East Cork farmland, herb gardens, and walled orchards.',
    visitDate: '',
    photoUrl: 'images/spots/irish-countryside-ballymaloe.jpg'
  },
  {
    id: 'irish-countryside-dingle-fish',
    name: 'The Fish Box (Reel Dingle Fish)',
    city: 'Irish Countryside',
    neighborhood: 'Green Street, Dingle, Co. Kerry',
    category: 'food_dining',
    status: 'wishlist',
    favorite: true,
    lat: 52.139439,
    lng: -10.270988,
    daysOpen: 'Daily',
    hours: '12:00 - 20:30',
    notes: 'Legendary Dingle Peninsula seafood bar run by the Flannery fishing family. Haddock, monkfish, and prawns caught fresh on their own trawler Cú Na Mara, served with twice-cooked chips.',
    visitDate: '',
    photoUrl: 'images/spots/irish-countryside-dingle-fish.jpg'
  },
  {
    id: 'irish-countryside-powerscourt',
    name: 'Powerscourt Estate & Gardens',
    city: 'Irish Countryside',
    neighborhood: 'Enniskerry, Co. Wicklow',
    category: 'parks_nature',
    status: 'wishlist',
    favorite: true,
    lat: 53.185102,
    lng: -6.187131,
    daysOpen: 'Daily',
    hours: '09:30 - 17:30',
    notes: 'Voted one of National Geographic top 3 gardens in the world. 47 acres of terraced Italian gardens, Japanese gardens, Triton Lake fountain, and breathtaking views of the Sugarloaf Mountain.',
    visitDate: '',
    photoUrl: 'images/spots/irish-countryside-powerscourt.jpg'
  },
  // --- DUBLIN ---
  {
    id: 'dublin-dunne-crescenzi',
    name: 'Dunne & Crescenzi',
    city: 'Dublin',
    neighborhood: 'South Frederick Street, Dublin 2',
    category: 'food_dining',
    status: 'wishlist',
    favorite: true,
    lat: 53.342279,
    lng: -6.256654,
    daysOpen: 'Daily',
    hours: '12:00 - 22:00',
    notes: 'Beloved Dublin institution founded by Eileen Dunne and Stefano Crescenzi. Renowned for authentic rustic Italian trattoria dining, walls stacked with boutique Italian vintages, handmade pasta, and aged prosciutto.',
    visitDate: '',
    photoUrl: 'images/spots/dublin-dunne-crescenzi.jpg'
  },
  // --- SCOTTISH COUNTRYSIDE ---
  {
    id: 'scottish-countryside-threave-garden',
    name: 'Threave Garden & Estate',
    city: 'Scottish Countryside',
    neighborhood: 'Castle Douglas, Dumfries & Galloway',
    category: 'parks_nature',
    status: 'wishlist',
    favorite: true,
    lat: 54.924836,
    lng: -3.948683,
    daysOpen: 'Daily',
    hours: '10:00 - 17:00',
    notes: 'National Trust for Scotland showcase estate and School of Heritage Gardening. Features sweeping landscaped grounds, rock garden with cascading water, walled garden, and tranquil views toward Threave Castle.',
    visitDate: '',
    photoUrl: 'images/spots/scottish-countryside-threave-garden.jpg'
  },
  // --- ENGLISH COUNTRYSIDE ---
  {
    id: 'english-countryside-hidcote-gardens',
    name: 'Hidcote Manor Garden',
    city: 'English Countryside',
    neighborhood: 'Chipping Campden, Cotswolds',
    category: 'parks_nature',
    status: 'wishlist',
    favorite: true,
    lat: 52.083622,
    lng: -1.745333,
    daysOpen: 'Daily',
    hours: '10:00 - 17:00',
    notes: 'Masterpiece Arts and Crafts garden created by Lawrence Johnston. Famed for its series of intimate outdoor garden rooms framed by hornbeam and yew hedges, rare exotic species, and sculpted topiary.',
    visitDate: '',
    photoUrl: 'images/spots/english-countryside-hidcote-gardens.jpg'
  },
  {
    id: 'english-countryside-leeds-castle',
    name: 'Leeds Castle',
    city: 'English Countryside',
    neighborhood: 'Maidstone, Kent',
    category: 'museums_art',
    status: 'wishlist',
    favorite: true,
    lat: 51.248447,
    lng: 0.630023,
    daysOpen: 'Daily',
    hours: '10:00 - 17:00',
    notes: 'The loveliest castle in the world, rising on two islands in a magnificent lake. Former royal residence of six medieval queens of England and Henry VIII, surrounded by 500 acres of landscaped parkland.',
    visitDate: '',
    photoUrl: 'images/spots/english-countryside-leeds-castle.jpg'
  },
  {
    id: 'english-countryside-hever-castle',
    name: 'Hever Castle',
    city: 'English Countryside',
    neighborhood: 'Edenbridge, Kent',
    category: 'museums_art',
    status: 'wishlist',
    favorite: true,
    lat: 51.186909,
    lng: 0.113735,
    daysOpen: 'Daily',
    hours: '10:30 - 18:00',
    notes: 'Romantic 13th-century double-moated castle and childhood home of Anne Boleyn. Houses Tudor portraits, tapestries, and award-winning Italianate gardens overlooking a 38-acre lake.',
    visitDate: '',
    photoUrl: 'images/spots/english-countryside-hever-castle.jpg'
  },
  {
    id: 'english-countryside-sissinghurst-gardens',
    name: 'Sissinghurst Castle Garden',
    city: 'English Countryside',
    neighborhood: 'Cranbrook, Kent',
    category: 'parks_nature',
    status: 'wishlist',
    favorite: true,
    lat: 51.115544,
    lng: 0.582345,
    daysOpen: 'Daily',
    hours: '10:00 - 17:00',
    notes: 'One of England most celebrated 20th-century gardens, created by poet Vita Sackville-West and Harold Nicolson. Famous for its monochromatic White Garden, Rose Garden, and historic Elizabethan tower.',
    visitDate: '',
    photoUrl: 'images/spots/english-countryside-sissinghurst-gardens.jpg'
  },
  // --- FRENCH COUNTRYSIDE ---
  {
    id: 'spot-1794432728164-06986',
    name: 'Boulangerie Pâtisserie Bigot',
    city: 'Loire Valley',
    neighborhood: 'Amboise',
    category: 'pastry_bakery',
    status: 'wishlist',
    favorite: false,
    lat: 47.4135,
    lng: 0.9832,
    daysOpen: 'Daily',
    hours: 'Tue-Sun 07:30 - 19:30, Mon Closed',
    notes: 'Beloved family-run tearoom and confectionery operating since 1913 at the foot of Château d\'Amboise, legendary for artisanal macarons, nougat, tarte Tatin, and rich hot chocolate.',
    visitDate: '',
    photoUrl: 'images/spots/spot-1794432728164-06986.jpg'
  },
  {
    id: 'spot-1794432728158-82508',
    name: 'Château de Chambord',
    city: 'Loire Valley',
    neighborhood: 'Chambord',
    category: 'parks_nature',
    status: 'wishlist',
    favorite: true,
    lat: 47.6161,
    lng: 1.5172,
    daysOpen: 'Daily',
    hours: 'Daily 09:00 - 17:00',
    notes: 'Monumental French Renaissance hunting lodge built for Francis I with Leonardo da Vinci\'s famed central double-helix staircase, crowned by an intricate rooftop forest of lantern towers and chimneys.',
    visitDate: '',
    photoUrl: 'images/spots/spot-1794432728158-82508.jpg'
  },
  {
    id: 'spot-1794432728155-07260',
    name: 'Château de Chenonceau',
    city: 'Loire Valley',
    neighborhood: 'Chenonceaux',
    category: 'parks_nature',
    status: 'visited',
    favorite: true,
    lat: 47.3249,
    lng: 1.0703,
    daysOpen: 'Daily',
    hours: 'Daily 09:00 - 18:00',
    notes: 'The iconic \'Ladies\' Château\' gracefully arched across the Cher River. Exceptional French formal parterres planted by Diane de Poitiers and Catherine de\' Medici, alongside magnificent Renaissance grand galleries.',
    visitDate: '2026-11-12',
    photoUrl: 'images/spots/spot-1794432728155-07260.jpg'
  },
  {
    id: 'loire-valley-villandry',
    name: 'Château de Villandry',
    city: 'Loire Valley',
    neighborhood: 'Villandry, Indre-et-Loire',
    category: 'parks_nature',
    status: 'wishlist',
    favorite: true,
    lat: 47.340566,
    lng: 0.514606,
    daysOpen: 'Daily',
    hours: '09:00 - 18:00 (Gardens from 09:00)',
    notes: 'World-renowned Renaissance château famous for its elaborate formal terraced gardens: geometric water garden, ornamental flower salons of love and music, Renaissance kitchen vegetable parterres, and herb garden.',
    visitDate: '',
    photoUrl: 'images/spots/loire-valley-villandry.jpg'
  },
  {
    id: 'spot-1794432728276-62974',
    name: 'Claude Monet\'s House & Water Lilies Gardens',
    city: 'Normandy',
    neighborhood: 'Giverny',
    category: 'parks_nature',
    status: 'visited',
    favorite: true,
    lat: 49.0753,
    lng: 1.5337,
    daysOpen: 'Daily',
    hours: 'Daily (Apr-Nov) 09:30 - 18:00',
    notes: 'Monet\'s radiant pink-stucco home and iconic Japanese water garden with the green arched bridge, weeping willows, and floating water lilies that inspired the Nymphéas masterpieces.',
    visitDate: '2026-11-12',
    photoUrl: 'images/spots/spot-1794432728276-62974.jpg'
  },
  {
    id: 'spot-1794432728161-69906',
    name: 'Domaine de Chaumont-sur-Loire',
    city: 'Loire Valley',
    neighborhood: 'Chaumont-sur-Loire',
    category: 'museums_art',
    status: 'visited',
    favorite: true,
    lat: 47.4789,
    lng: 1.1818,
    daysOpen: 'Daily',
    hours: 'Daily 10:00 - 19:00',
    notes: 'Historic cliffside fortress overlooking the Loire, world-famous for its annual International Garden Festival featuring avant-garde landscape architecture and contemporary botanical installations.',
    visitDate: '2026-11-12',
    photoUrl: 'images/spots/spot-1794432728161-69906.jpg'
  },
  {
    id: 'spot-1794432728282-57507',
    name: 'Hôtel Baudy (Historic Impressionist Inn)',
    city: 'Normandy',
    neighborhood: 'Giverny',
    category: 'food_dining',
    status: 'wishlist',
    favorite: false,
    lat: 49.0768,
    lng: 1.5284,
    daysOpen: 'Daily',
    hours: 'Tue-Sun 10:00 - 21:00',
    notes: 'Historic gathering haunt for Cézanne, Rodin, and American Impressionists in the 1890s, retaining its original artist studio in the garden behind the terraced bistro.',
    visitDate: '',
    photoUrl: 'images/spots/spot-1794432728282-57507.jpg'
  },
  {
    id: 'normandy-mont-saint-michel',
    name: 'Mont-Saint-Michel',
    city: 'Normandy',
    neighborhood: 'Manche, Normandy',
    category: 'museums_art',
    status: 'wishlist',
    favorite: true,
    lat: 48.635954,
    lng: -1.51146,
    daysOpen: 'Daily',
    hours: 'Island open 24/7 · Abbey 09:30 - 18:00',
    notes: 'Sublime UNESCO World Heritage tidal island commune crowned by a soaring 8th-century Gothic-Romanesque Benedictine abbey. Famous for Europe’s highest tidal range, medieval ramparts, winding cobblestone streets, and the dramatic causeway approach.',
    visitDate: '',
    photoUrl: 'images/spots/normandy-mont-saint-michel.jpg'
  },
  {
    id: 'normandy-bayeux-museum',
    name: 'Musée de la Tapisserie de Bayeux',
    city: 'Normandy',
    neighborhood: 'Centre Guillaume le Conquérant, Bayeux',
    category: 'museums_art',
    status: 'wishlist',
    favorite: true,
    lat: 49.274413,
    lng: -0.699938,
    daysOpen: 'Daily',
    hours: '09:00 - 18:30 (seasonal)',
    notes: 'Home of the legendary 11th-century Bayeux Tapestry (UNESCO Memory of the World), an embroidered linen masterpiece nearly 70 meters long depicting William the Conqueror, the Norman Conquest, and the Battle of Hastings in 1066.',
    visitDate: '',
    photoUrl: 'images/spots/normandy-bayeux-museum.jpg'
  },
  {
    id: 'spot-1794432728279-31993',
    name: 'Musée des Impressionnismes Giverny',
    city: 'Normandy',
    neighborhood: 'Rue Claude Monet',
    category: 'museums_art',
    status: 'wishlist',
    favorite: true,
    lat: 49.0763,
    lng: 1.5312,
    daysOpen: 'Daily',
    hours: 'Daily 10:00 - 18:00',
    notes: 'Contemporary museum dedicated to the global history and evolution of Impressionism, surrounded by breathtaking garden terraces designed by Mark Rudkin.',
    visitDate: '',
    photoUrl: 'images/spots/spot-1794432728279-31993.jpg'
  },
  {
    id: 'spot-1794432728258-41131',
    name: 'Café Tulipe Specialty Coffee',
    city: 'Provence',
    neighborhood: 'Place du Change, Avignon',
    category: 'matcha_coffee',
    status: 'wishlist',
    favorite: false,
    lat: 43.9482,
    lng: 4.8066,
    daysOpen: 'Daily',
    hours: 'Wed-Sun 09:00 - 17:00',
    notes: 'Chic specialty coffee roaster and brunch haven tucked in the heart of the ramparts, serving precise flat whites, matcha, and seasonal tartines under stone arches.',
    visitDate: '',
    photoUrl: 'images/spots/spot-1794432728258-41131.jpg'
  },
  {
    id: 'spot-1794432728255-18062',
    name: 'Collection Lambert',
    city: 'Provence',
    neighborhood: 'Hôtel de Caumont, Avignon',
    category: 'museums_art',
    status: 'wishlist',
    favorite: true,
    lat: 43.9442,
    lng: 4.8051,
    daysOpen: 'Daily',
    hours: 'Tue-Sun 11:00 - 18:00, Mon Closed',
    notes: 'World-class contemporary art museum housed within two aristocratic 18th-century mansions, displaying works by Cy Twombly, Basquiat, Sol LeWitt, and Christian Boltanski.',
    visitDate: '',
    photoUrl: 'images/spots/spot-1794432728255-18062.jpg'
  },
  {
    id: 'spot-1794432728252-63521',
    name: 'Palais des Papes',
    city: 'Provence',
    neighborhood: 'Centre Historique, Avignon',
    category: 'museums_art',
    status: 'visited',
    favorite: true,
    lat: 43.9507,
    lng: 4.8075,
    daysOpen: 'Daily',
    hours: 'Daily 09:00 - 19:00',
    notes: 'The largest Gothic palace in the world and seat of Western Christianity during the 14th century, featuring colossal stone halls, papal bedchambers, and Matteo Giovannetti\'s frescoes.',
    visitDate: '2026-11-12',
    photoUrl: 'images/spots/spot-1794432728252-63521.jpg'
  },
  {
    id: 'spot-1794432728261-55366',
    name: 'Pont Saint-Bénézet (Pont d\'Avignon)',
    city: 'Provence',
    neighborhood: 'Rhône Riverfront, Avignon',
    category: 'parks_nature',
    status: 'wishlist',
    favorite: false,
    lat: 43.9538,
    lng: 4.8048,
    daysOpen: 'Daily',
    hours: 'Daily 09:00 - 19:00',
    notes: 'Historic 12th-century medieval bridge projecting out halfway over the Rhône river toward Villeneuve-lès-Avignon, immortalized in the French nursery song.',
    visitDate: '',
    photoUrl: 'images/spots/spot-1794432728261-55366.jpg'
  },
  // --- IRISH COUNTRYSIDE ---
  {
    id: 'irish-countryside-tearaght-island',
    name: 'Tearaght Island (An Tiaracht)',
    city: 'Irish Countryside',
    neighborhood: 'Blasket Islands, Co. Kerry',
    category: 'parks_nature',
    status: 'wishlist',
    favorite: true,
    lat: 52.075939,
    lng: -10.656331,
    daysOpen: 'Accessible by boat tour / weather permitting',
    hours: 'Boat departures seasonal from Dingle & Dunquin',
    notes: 'The westernmost of the Blasket Islands and the most westerly point of Ireland. Towering pyramidal rock pinnacle rising 200m from the Atlantic Ocean with a historic 1870 lighthouse and Ireland’s steepest funicular incline railway.',
    visitDate: '',
    photoUrl: 'images/spots/irish-countryside-tearaght-island.jpg'
  },
  // --- SCOTTISH COUNTRYSIDE ---
  {
    id: 'scottish-countryside-kellie-castle',
    name: 'Kellie Castle & Garden',
    city: 'Scottish Countryside',
    neighborhood: 'Arncroach, Pittenweem, Fife',
    category: 'museums_art',
    status: 'wishlist',
    favorite: true,
    lat: 56.237210,
    lng: -2.775957,
    daysOpen: 'Thu - Mon',
    hours: 'Estate 10:00 - 17:00 · Castle seasonal',
    notes: 'Magnificent 14th-century Scottish baronial fortress in the East Neuk of Fife, restored by the artistic Lorimer family. Features Scotland’s oldest decorative plaster ceilings, painted paneling, and an organic Arts & Crafts walled garden.',
    visitDate: '',
    photoUrl: 'images/spots/scottish-countryside-kellie-castle.jpg'
  },
  // --- ENGLISH COUNTRYSIDE ---
  {
    id: 'english-countryside-nymans',
    name: 'Nymans',
    city: 'English Countryside',
    neighborhood: 'Handcross, Haywards Heath, West Sussex',
    category: 'parks_nature',
    status: 'wishlist',
    favorite: true,
    lat: 51.052508,
    lng: -0.199828,
    daysOpen: 'Daily',
    hours: '10:00 - 17:00',
    notes: 'Romantic National Trust estate created by Ludwig Messel in the Sussex High Weald. Renowned for its theatrical stone house ruins draped in wisteria, vibrant summer borders, rare botanical collection, and tranquil woodland walks.',
    visitDate: '',
    photoUrl: 'images/spots/english-countryside-nymans.jpg'
  },
  {
    id: 'english-countryside-grasmere-gingerbread',
    name: "Sarah Nelson's Grasmere Gingerbread",
    city: 'English Countryside',
    neighborhood: 'Church Cottage, Grasmere, Lake District',
    category: 'pastry_bakery',
    status: 'wishlist',
    favorite: true,
    lat: 54.457914,
    lng: -3.023610,
    daysOpen: 'Mon - Sat 09:30 - 17:00 · Sun 11:30 - 16:30',
    hours: '09:30 - 17:00',
    notes: "Iconic Lake District bakery founded in 1854 by Victorian cook Sarah Nelson in Church Cottage, a tiny former village schoolhouse beside St Oswald's Church. World-famous secret-recipe gingerbread cross between cake and biscuit, hand-wrapped in greaseproof parchment.",
    visitDate: '',
    photoUrl: 'images/spots/english-countryside-grasmere-gingerbread.jpg'
  },
  {
    id: 'english-countryside-arundel-castle',
    name: 'Arundel Castle',
    city: 'English Countryside',
    neighborhood: 'Arundel, West Sussex',
    category: 'museums_art',
    status: 'wishlist',
    favorite: true,
    lat: 50.856776,
    lng: -0.554030,
    daysOpen: 'Tue - Sun (Apr - Oct)',
    hours: '10:00 - 17:00',
    notes: "Dramatic nearly 1,000-year-old medieval castle and ancestral seat of the Duke of Norfolk, overlooking the River Arun and South Downs. Highlights include the Norman keep, Baron's Hall, Collector Earl's Italianate Garden, and extensive armory.",
    visitDate: '',
    photoUrl: 'images/spots/english-countryside-arundel-castle.jpg'
  },
  {
    id: 'english-countryside-swanbourne-lake',
    name: 'Swanbourne Lake',
    city: 'English Countryside',
    neighborhood: 'Mill Road, Arundel, West Sussex',
    category: 'parks_nature',
    status: 'wishlist',
    favorite: true,
    lat: 50.863171,
    lng: -0.557861,
    daysOpen: 'Daily',
    hours: 'Dawn to dusk · Tea Room 10:00 - 16:30',
    notes: 'Picturesque spring-fed chalk lake situated directly beneath Arundel Castle and the wooded slopes of Arundel Park. Popular for quiet woodland perimeter walks, wild waterfowl watching, rowing boat rentals, and the traditional Swanbourne Lake Tea Room.',
    visitDate: '',
    photoUrl: 'images/spots/english-countryside-swanbourne-lake.jpg'
  },
  {
    id: 'english-countryside-seven-sisters',
    name: 'Seven Sisters Cliffs',
    city: 'English Countryside',
    neighborhood: 'South Downs National Park, East Sussex',
    category: 'parks_nature',
    status: 'wishlist',
    favorite: true,
    lat: 50.745569,
    lng: 0.194016,
    daysOpen: 'Daily',
    hours: 'Open 24 hours · Visitor Centre 10:00 - 16:30',
    notes: 'Iconic series of undulating chalk sea cliffs along the English Channel between Seaford and Eastbourne. Pristine natural shoreline within the South Downs National Park offering dramatic coastal clifftop hiking from Cuckmere Haven to Birling Gap and Beachy Head.',
    visitDate: '',
    photoUrl: 'images/spots/english-countryside-seven-sisters.jpg'
  },
  {
    id: 'english-countryside-lamb-house',
    name: 'Lamb House',
    city: 'English Countryside',
    neighborhood: 'West Street, Rye, East Sussex',
    category: 'museums_art',
    status: 'wishlist',
    favorite: true,
    lat: 50.949932,
    lng: 0.732714,
    daysOpen: 'Mon, Tue, Fri, Sat (seasonal)',
    hours: '11:00 - 16:30',
    notes: 'Charming Grade II* listed Georgian red-brick house in the historic hilltop citadel of Rye. Rich literary heritage as the home of American author Henry James from 1898 to 1916 (where he wrote The Wings of the Dove and The Ambassadors) and later E.F. Benson.',
    visitDate: '',
    photoUrl: 'images/spots/english-countryside-lamb-house.jpg'
  },
  // --- FRENCH COUNTRYSIDE (BAYEUX) ---
  {
    id: 'paris-le-moulin-de-la-galette',
    name: 'Le Moulin de la Galette',
    city: 'Normandy',
    neighborhood: '38 Rue de Nesmond, Bayeux, Normandy',
    category: 'food_dining',
    status: 'wishlist',
    favorite: true,
    lat: 49.274073,
    lng: -0.700740,
    daysOpen: 'Tue - Sun',
    hours: 'Tue - Sun 12:00 - 14:00, 19:00 - 21:30 (Closed Mon)',
    notes: 'Charming crêperie and restaurant housed in a historic 17th-century converted watermill with a functioning paddle wheel along the Aure River in Bayeux, just steps from the Bayeux Tapestry Museum. Celebrated for its riverside terrace, traditional Norman buckwheat galettes, sweet crêpes, and artisanal local cider.',
    visitDate: '',
    photoUrl: 'images/spots/paris-le-moulin-de-la-galette.jpg'
  },
  // --- FRENCH COUNTRYSIDE (ADDITIONAL) ---
  {
    id: 'french-countryside-chateau-amboise',
    name: "Château d'Amboise",
    city: 'Loire Valley',
    neighborhood: 'Amboise, Indre-et-Loire',
    category: 'museums_art',
    status: 'wishlist',
    favorite: true,
    lat: 47.413629,
    lng: 0.985972,
    daysOpen: 'Daily',
    hours: '09:00 - 18:30',
    notes: 'Spectacular royal château perched high on a promontory overlooking the Loire River. Former royal residence of Charles VIII and Francis I, and final resting place of Leonardo da Vinci inside the Chapel of Saint-Hubert.',
    visitDate: '',
    photoUrl: 'images/spots/french-countryside-chateau-amboise.jpg'
  },
  // --- ENGLISH COUNTRYSIDE (ADDITIONAL) ---
  {
    id: 'english-countryside-hundred-acre-wood',
    name: 'Hundred Acre Wood (Ashdown Forest)',
    city: 'English Countryside',
    neighborhood: 'Ashdown Forest, East Sussex',
    category: 'parks_nature',
    status: 'wishlist',
    favorite: true,
    lat: 51.076162,
    lng: 0.077580,
    daysOpen: 'Daily',
    hours: 'Dawn to dusk',
    notes: 'The enchanting real-life setting that inspired A.A. Milne’s Winnie-the-Pooh stories. Nestled within Ashdown Forest’s ancient heathland, visitors can stroll to the original wooden Poohsticks Bridge, Galleon’s Lap, and Pooh Corner in nearby Hartfield.',
    visitDate: '',
    photoUrl: 'images/spots/english-countryside-hundred-acre-wood.jpg'
  },
  {
    id: 'english-countryside-blenheim-palace',
    name: 'Blenheim Palace',
    city: 'English Countryside',
    neighborhood: 'Woodstock, Oxfordshire',
    category: 'museums_art',
    status: 'wishlist',
    favorite: true,
    lat: 51.841940,
    lng: -1.361390,
    daysOpen: 'Daily',
    hours: 'Palace 10:30 - 16:30, Park 09:00 - 17:30',
    notes: 'Monumental English Baroque country palace and UNESCO World Heritage site, seat of the Dukes of Marlborough and the birthplace of Sir Winston Churchill. Surrounded by 2,000 acres of Capability Brown-designed landscaped parkland, formal water terraces, and the Great Lake.',
    visitDate: '',
    photoUrl: 'images/spots/english-countryside-blenheim-palace.jpg'
  },
  {
    id: 'english-countryside-salisbury-cathedral',
    name: 'Salisbury Cathedral',
    city: 'English Countryside',
    neighborhood: 'The Close, Salisbury, Wiltshire',
    category: 'museums_art',
    status: 'wishlist',
    favorite: true,
    lat: 51.064720,
    lng: -1.797500,
    daysOpen: 'Daily',
    hours: 'Mon - Sat 09:30 - 17:00, Sun 12:30 - 16:00',
    notes: 'Masterpiece of Early English Gothic architecture set in Britain’s largest Cathedral Close. Houses the tallest church spire in the United Kingdom (123m), the world’s oldest working mechanical clock (1386), and the best-preserved 1215 original copy of the Magna Carta.',
    visitDate: '',
    photoUrl: 'images/spots/english-countryside-salisbury-cathedral.jpg'
  },
  // --- AMSTERDAM ---
  {
    id: 'amsterdam-winkel-43',
    name: 'Winkel 43',
    city: 'Amsterdam',
    neighborhood: 'Jordaan / Noordermarkt',
    category: 'pastry_bakery',
    status: 'wishlist',
    favorite: true,
    lat: 52.379084,
    lng: 4.886234,
    daysOpen: 'Daily',
    hours: '08:00 - 01:00 (Sun/Mon from 09:00)',
    notes: 'World-renowned Jordaan corner café and Dutch institution celebrated for baking Amsterdam’s finest deep-dish apple pie (appeltaart), served warm with cinnamon spiced apples and billowing homemade whipped cream (slagroom).',
    visitDate: '',
    photoUrl: 'images/spots/amsterdam-winkel-43.jpg'
  },
  {
    id: 'amsterdam-van-gogh-museum',
    name: 'Van Gogh Museum',
    city: 'Amsterdam',
    neighborhood: 'Museumplein',
    category: 'museums_art',
    status: 'wishlist',
    favorite: true,
    lat: 52.358367,
    lng: 4.881090,
    daysOpen: 'Daily',
    hours: '09:00 - 18:00',
    notes: 'Dedicated to the life and extraordinary works of Vincent van Gogh. Houses the world’s largest collection of his paintings, drawings, and letters, including Sunflowers, The Bedroom, Almond Blossom, and iconic self-portraits.',
    visitDate: '',
    photoUrl: 'images/spots/amsterdam-van-gogh-museum.jpg'
  },
  {
    id: 'amsterdam-rijksmuseum',
    name: 'Rijksmuseum',
    city: 'Amsterdam',
    neighborhood: 'Museumplein',
    category: 'museums_art',
    status: 'wishlist',
    favorite: true,
    lat: 52.3600,
    lng: 4.8852,
    daysOpen: 'Daily',
    hours: 'Daily 09:00 - 17:00',
    notes: 'The national museum of the Netherlands, housed in Pierre Cuypers’ monumental 1885 neo-Renaissance palace. World-renowned for Dutch Golden Age masterpieces including Rembrandt’s The Night Watch, Vermeer’s The Milkmaid, and the Cuypers Library.',
    visitDate: '',
    photoUrl: 'images/spots/amsterdam-rijksmuseum.jpg'
  },
  // --- ICELAND ---
  {
    id: 'iceland-280-bakari',
    name: '280 Bakarí',
    city: 'Iceland',
    neighborhood: 'Klapparstígur, Downtown Reykjavík',
    category: 'pastry_bakery',
    status: 'wishlist',
    favorite: true,
    lat: 64.144800,
    lng: -21.929736,
    daysOpen: 'Wed - Sun',
    hours: '08:00 - 16:00 (Closed Mon-Tue)',
    notes: 'Artisanal downtown Reykjavík sourdough bakery named after the 280°C temperature at which their signature loaves are baked. Celebrated for open-view ovens, cardamom buns, Swedish gifflar, twice-baked almond croissants, and specialty filter coffee.',
    visitDate: '',
    photoUrl: 'images/spots/iceland-280-bakari.jpg'
  },
  {
    id: 'iceland-sky-lagoon',
    name: 'Sky Lagoon',
    city: 'Iceland',
    neighborhood: 'Kársnes Harbour, Kópavogur',
    category: 'parks_nature',
    status: 'wishlist',
    favorite: true,
    lat: 64.116465,
    lng: -21.946435,
    daysOpen: 'Daily',
    hours: 'Daily 10:00 - 22:00',
    notes: 'Geothermal oceanfront sanctuary with a dramatic 70-meter infinity edge blending directly into the North Atlantic. Features traditional turf-house architecture, a swim-up bar, and the signature 7-Step Ritual with panoramic ocean-view sauna.',
    visitDate: '',
    photoUrl: 'images/spots/iceland-sky-lagoon.jpg'
  },
  // --- ROME ---
  {
    id: 'rome-capitoline-museums',
    name: 'Capitoline Museums (Musei Capitolini)',
    city: 'Rome',
    neighborhood: 'Piazza del Campidoglio',
    category: 'museums_art',
    status: 'wishlist',
    favorite: true,
    lat: 41.893126,
    lng: 12.482660,
    daysOpen: 'Daily',
    hours: 'Daily 09:30 - 19:30',
    notes: 'The world’s oldest public museum, founded in 1471 by Pope Sixtus IV atop the Capitoline Hill. Housed in Michelangelo-designed palazzi on Piazza del Campidoglio, featuring the colossal statue of Constantine, the Capitoline Wolf bronze, and equestrian Marcus Aurelius.',
    visitDate: '',
    photoUrl: 'images/spots/rome-capitoline-museums.jpg'
  },
  // --- BARCELONA ---
  {
    id: 'barcelona-picasso-museum',
    name: 'Museu Picasso',
    city: 'Barcelona',
    neighborhood: 'El Born / La Ribera',
    category: 'museums_art',
    status: 'wishlist',
    favorite: true,
    lat: 41.3852,
    lng: 2.1809,
    daysOpen: 'Tue - Sun',
    hours: 'Tue - Sun 10:00 - 19:00 (Closed Mon)',
    notes: 'Housed across five contiguous medieval stone palaces on Carrer de Montcada in El Born. Houses over 4,000 works tracing Picasso’s formative early years in Barcelona, his Blue Period, and his complete 58-canvas Las Meninas interpretation series.',
    visitDate: '',
    photoUrl: 'images/spots/barcelona-picasso-museum.jpg'
  },
  {
    id: 'barcelona-la-pedrera',
    name: 'Casa Milà (La Pedrera)',
    city: 'Barcelona',
    neighborhood: 'Passeig de Gràcia, Eixample',
    category: 'museums_art',
    status: 'wishlist',
    favorite: true,
    lat: 41.395278,
    lng: 2.161667,
    daysOpen: 'Daily',
    hours: 'Daily 09:00 - 20:30 (Night visits 21:00 - 23:00)',
    notes: 'Antoni Gaudí’s modernist civic masterpiece, celebrated for its undulating rough-hewn stone facade, wrought-iron balconies, catenary attic arches, and the surreal Warrior Chimney rooftop sculptures overlooking Passeig de Gràcia.',
    visitDate: '',
    photoUrl: 'images/spots/barcelona-la-pedrera.jpg'
  },
  // --- ROME ---,
  {
    id: "rome-vatican-museums",
    name: "Vatican Museums",
    city: "Rome",
    neighborhood: "Viale Vaticano",
    category: "museums_art",
    status: 'wishlist',
    favorite: true,
    lat: 41.906488,
    lng: 12.453641,
    daysOpen: "Mon - Sat",
    hours: "Mon - Sat 08:00 - 19:00",
    notes: "The papal art collections spanning centuries of classical statuary and Renaissance masterpieces, featuring Bramante\u2019s spiral staircase, Raphael\u2019s Rooms, and the Gallery of Maps.",
    visitDate: '',
    photoUrl: "images/spots/rome-vatican-museums.jpg"
  },
  {
    id: "rome-sistine-chapel",
    name: "Sistine Chapel",
    city: "Rome",
    neighborhood: "Vatican City",
    category: "museums_art",
    status: 'wishlist',
    favorite: true,
    lat: 41.902947,
    lng: 12.454483,
    daysOpen: "Mon - Sat",
    hours: "Mon - Sat 08:00 - 19:00",
    notes: "Michelangelo\u2019s crowning Renaissance masterpiece within the Apostolic Palace, featuring The Creation of Adam on the vault ceiling and The Last Judgment across the altar wall.",
    visitDate: '',
    photoUrl: "images/spots/rome-sistine-chapel.jpg"
  },
  {
    id: "rome-trevi-fountain",
    name: "Trevi Fountain (Fontana di Trevi)",
    city: "Rome",
    neighborhood: "Piazza di Trevi",
    category: "parks_nature",
    status: 'wishlist',
    favorite: true,
    lat: 41.900932,
    lng: 12.483313,
    daysOpen: "Daily",
    hours: "24 hours",
    notes: "Nicola Salvi\u2019s monumental Baroque fountain set against the Palazzo Poli, centered on Oceanus atop a triumphal chariot flanked by Tritons and cascading turquoise waters.",
    visitDate: '',
    photoUrl: "images/spots/rome-trevi-fountain.jpg"
  },
  {
    id: "rome-spanish-steps",
    name: "Spanish Steps (Scalinata di Trinit\u00e0 dei Monti)",
    city: "Rome",
    neighborhood: "Piazza di Spagna",
    category: "parks_nature",
    status: 'wishlist',
    favorite: true,
    lat: 41.90599,
    lng: 12.482775,
    daysOpen: "Daily",
    hours: "24 hours",
    notes: "The sweeping 135-step Baroque stairway linking the Piazza di Spagna and Bernini\u2019s Fontana della Barcaccia to the twin-towered Trinit\u00e0 dei Monti church above.",
    visitDate: '',
    photoUrl: "images/spots/rome-spanish-steps.jpg"
  },
  {
    id: "rome-roman-forum",
    name: "Roman Forum (Foro Romano)",
    city: "Rome",
    neighborhood: "Piazza Santa Maria Nova",
    category: "museums_art",
    status: 'wishlist',
    favorite: true,
    lat: 41.892462,
    lng: 12.485325,
    daysOpen: "Daily",
    hours: "Daily 09:00 - 19:15",
    notes: "The civic, religious, and political nucleus of ancient Rome, featuring the surviving colonnades of the Temple of Saturn, the Arch of Septimius Severus, and the Curia Julia.",
    visitDate: '',
    photoUrl: "images/spots/rome-roman-forum.jpg"
  },
  // --- FLORENCE ---,
  {
    id: "florence-palazzo-pitti",
    name: "Palazzo Pitti",
    city: "Florence",
    neighborhood: "Oltrarno",
    category: "museums_art",
    status: 'wishlist',
    favorite: true,
    lat: 43.76517,
    lng: 11.250005,
    daysOpen: "Tue - Sun",
    hours: "Tue - Sun 08:15 - 18:30 (Closed Mon)",
    notes: "Vast Renaissance palace of the Medici grand dukes across the Arno, home to the Palatine Gallery with masterpieces by Raphael and Titian, and the grand Royal Apartments.",
    visitDate: '',
    photoUrl: "images/spots/florence-palazzo-pitti.jpg"
  },
  {
    id: "florence-duomo",
    name: "Cathedral of Santa Maria del Fiore (Il Duomo)",
    city: "Florence",
    neighborhood: "Piazza del Duomo",
    category: "museums_art",
    status: 'wishlist',
    favorite: true,
    lat: 43.773145,
    lng: 11.25596,
    daysOpen: "Mon - Sat",
    hours: "Mon - Sat 10:15 - 16:45",
    notes: "Brunelleschi\u2019s revolutionary 15th-century octagonal masonry dome rising above polychrome green, white, and pink Tuscan marble, with Giotto\u2019s Campanile and the Baptistery.",
    visitDate: '',
    photoUrl: "images/spots/florence-duomo.jpg"
  },
  {
    id: "florence-piazza-della-signoria",
    name: "Piazza della Signoria",
    city: "Florence",
    neighborhood: "Centro Storico",
    category: "parks_nature",
    status: 'wishlist',
    favorite: true,
    lat: 43.76956,
    lng: 11.255814,
    daysOpen: "Daily",
    hours: "24 hours",
    notes: "Florence\u2019s historical political heart, anchored by the fortress-like Palazzo Vecchio, the open-air sculpture terrace of Loggia dei Lanzi, and Ammannati\u2019s Fountain of Neptune.",
    visitDate: '',
    photoUrl: "images/spots/florence-piazza-della-signoria.jpg"
  },
  {
    id: "florence-museo-san-marco",
    name: "Museo di San Marco",
    city: "Florence",
    neighborhood: "Piazza San Marco",
    category: "museums_art",
    status: 'wishlist',
    favorite: true,
    lat: 43.77844,
    lng: 11.25883,
    daysOpen: "Tue - Sun",
    hours: "Tue - Sat 08:15 - 13:50, Sun 08:15 - 17:30",
    notes: "15th-century Dominican convent designed by Michelozzo, immortalized by Fra Angelico\u2019s serene Annunciation and contemplative devotional frescoes in every friar\u2019s cell.",
    visitDate: '',
    photoUrl: "images/spots/florence-museo-san-marco.jpg"
  },
  {
    id: "florence-galleria-accademia",
    name: "Galleria dell'Accademia di Firenze",
    city: "Florence",
    neighborhood: "San Marco",
    category: "museums_art",
    status: 'wishlist',
    favorite: true,
    lat: 43.776944,
    lng: 11.258611,
    daysOpen: "Tue - Sun",
    hours: "Tue - Sun 08:15 - 18:50 (Closed Mon)",
    notes: "World-famous museum centered beneath the sky-lit tribune housing Michelangelo\u2019s colossal marble David (1504), alongside his powerful unfinished Slaves (Prigioni).",
    visitDate: '',
    photoUrl: "images/spots/florence-galleria-accademia.jpg"
  },
  // --- ITALIAN COUNTRYSIDE ---,
  {
    id: "tuscany-siena-cathedral",
    name: "Siena Cathedral (Duomo di Santa Maria Assunta)",
    city: "Tuscany",
    neighborhood: "Piazza del Duomo, Siena",
    category: "museums_art",
    status: 'wishlist',
    favorite: true,
    lat: 43.317696,
    lng: 11.328766,
    daysOpen: "Daily",
    hours: "Mon - Sat 10:30 - 18:00, Sun 13:30 - 18:00",
    notes: "Striking Gothic cathedral of black-and-white banded marble, famous for its intricate marble inlaid pavement, the Piccolomini Library with Pinturicchio frescoes, and Pisano\u2019s pulpit.",
    visitDate: '',
    photoUrl: "images/spots/tuscany-siena-cathedral.jpg"
  },
  {
    id: "tuscany-palazzo-pubblico-siena",
    name: "Palazzo Pubblico & Piazza del Campo",
    city: "Tuscany",
    neighborhood: "Piazza del Campo, Siena",
    category: "museums_art",
    status: 'wishlist',
    favorite: true,
    lat: 43.31835,
    lng: 11.33156,
    daysOpen: "Daily",
    hours: "Daily 10:00 - 19:00",
    notes: "13th-century Sienese Gothic town hall presiding over the scallop-shaped Piazza del Campo, adorned with Ambrogio Lorenzetti\u2019s Allegory of Good and Bad Government and the 88m Torre del Mangia.",
    visitDate: '',
    photoUrl: "images/spots/tuscany-palazzo-pubblico-siena.jpg"
  },
  {
    id: "tuscany-guinigi-tower",
    name: "Guinigi Tower (Torre Guinigi)",
    city: "Tuscany",
    neighborhood: "Lucca",
    category: "museums_art",
    status: 'wishlist',
    favorite: true,
    lat: 43.8437,
    lng: 10.5065,
    daysOpen: "Daily",
    hours: "Daily 09:30 - 18:30",
    notes: "Iconic 14th-century red-brick Romanesque-Gothic defense tower in Lucca, topped by a roof garden crowned with ancient holm oaks offering sweeping views across Tuscan rooftops and hills.",
    visitDate: '',
    photoUrl: "images/spots/tuscany-guinigi-tower.jpg"
  },
  {
    id: "tuscany-mura-di-lucca",
    name: "Mura di Lucca (Walls of Lucca)",
    city: "Tuscany",
    neighborhood: "Lucca",
    category: "parks_nature",
    status: 'wishlist',
    favorite: true,
    lat: 43.8415,
    lng: 10.502,
    daysOpen: "Daily",
    hours: "24 hours",
    notes: "Spectacular 4.2-kilometer continuous Renaissance defensive ramparts, fully preserved and converted into a wide tree-lined elevated pedestrian and cycling promenade encircling the medieval town.",
    visitDate: '',
    photoUrl: "images/spots/tuscany-mura-di-lucca.jpg"
  },
  // --- VENICE ---,
  {
    id: "venice-doges-palace",
    name: "Doge's Palace (Palazzo Ducale)",
    city: "Venice",
    neighborhood: "Piazza San Marco",
    category: "museums_art",
    status: 'wishlist',
    favorite: true,
    lat: 45.433722,
    lng: 12.340389,
    daysOpen: "Daily",
    hours: "Daily 09:00 - 19:00",
    notes: "Venetian Gothic landmark presiding over the lagoon and Piazza San Marco, featuring delicate marble arcades, Tintoretto\u2019s monumental Paradise canvas, and the historic Bridge of Sighs.",
    visitDate: '',
    photoUrl: "images/spots/venice-doges-palace.jpg"
  },
  {
    id: "venice-gallerie-accademia",
    name: "Gallerie dell'Accademia",
    city: "Venice",
    neighborhood: "Dorsoduro",
    category: "museums_art",
    status: 'wishlist',
    favorite: true,
    lat: 45.431389,
    lng: 12.328333,
    daysOpen: "Mon - Sun",
    hours: "Mon 08:15 - 14:00, Tue - Sun 08:15 - 19:15",
    notes: "The definitive museum of pre-19th-century Venetian painting on the Grand Canal, showcasing masterworks by Bellini, Giorgione, Titian, Veronese, Tintoretto, and Canaletto.",
    visitDate: '',
    photoUrl: "images/spots/venice-gallerie-accademia.jpg"
  },
  {
    id: "venice-hotel-danieli",
    name: "Hotel Danieli",
    city: "Venice",
    neighborhood: "Riva degli Schiavoni, San Marco",
    category: "hotels_stays",
    status: 'wishlist',
    favorite: true,
    lat: 45.43422,
    lng: 12.34215,
    daysOpen: "Daily",
    hours: "24 hours",
    notes: "Legendary Venetian luxury hotel set in the 14th-century Palazzo Dandolo overlooking the lagoon, renowned for its dramatic Gothic multi-tiered atrium, Murano chandeliers, and rooftop terrace.",
    visitDate: '',
    photoUrl: "images/spots/venice-hotel-danieli.jpg"
  },
  {
    id: "italian-riviera-chiesa-san-giorgio",
    name: "Chiesa di San Giorgio",
    city: "Italian Riviera",
    neighborhood: "Salita San Giorgio, Portofino",
    category: "museums_art",
    status: 'wishlist',
    favorite: true,
    lat: 44.30217,
    lng: 9.21235,
    daysOpen: "Daily",
    hours: "Daily 09:00 - 19:00",
    notes: "Historic church perched high on the Portofino isthmus promontory, dedicated to the town\u2019s patron saint and offering legendary views over Portofino\u2019s pastel harbor and the open Ligurian Sea.",
    visitDate: '',
    photoUrl: "images/spots/italian-riviera-chiesa-san-giorgio.jpg"
  },
  {
    id: "italian-riviera-castello-brown",
    name: "Castello Brown",
    city: "Italian Riviera",
    neighborhood: "Via alla Penisola, Portofino",
    category: "museums_art",
    status: 'wishlist',
    favorite: true,
    lat: 44.3019,
    lng: 9.2155,
    daysOpen: "Daily",
    hours: "Daily 10:00 - 18:00",
    notes: "15th-century cliffside fortress castle set within Mediterranean pine gardens high above Portofino harbor, featuring ancient cannons, marble terraces, and wisteria-covered pergolas.",
    visitDate: '',
    photoUrl: "images/spots/italian-riviera-castello-brown.jpg"
  },
  {
    id: "italian-riviera-villa-durazzo",
    name: "Villa Durazzo",
    city: "Italian Riviera",
    neighborhood: "Santa Margherita Ligure",
    category: "parks_nature",
    status: 'wishlist',
    favorite: true,
    lat: 44.3315,
    lng: 9.2128,
    daysOpen: "Daily",
    hours: "Daily 09:00 - 18:30",
    notes: "Magnificent 17th-century seaside estate with Genoese frescoed salons and a terraced Italianate park with ancient camellias, statues, cycads, and sweeping panoramic views across the Gulf of Tigullio.",
    visitDate: '',
    photoUrl: "images/spots/italian-riviera-villa-durazzo.jpg"
  },
  // --- VERSAILLES ---,
  {
    id: "paris-palace-of-versailles",
    name: "Palace of Versailles (Ch\u00e2teau de Versailles)",
    city: "Versailles",
    neighborhood: "Versailles, \u00cele-de-France",
    category: "museums_art",
    status: 'wishlist',
    favorite: true,
    lat: 48.804865,
    lng: 2.120355,
    daysOpen: "Tue - Sun",
    hours: "Tue - Sun 09:00 - 17:30 (Closed Mon)",
    notes: "Louis XIV\u2019s opulent royal residence and symbol of French absolute monarchy, celebrated for the 73-meter Hall of Mirrors, the King's State Apartment, and Andr\u00e9 Le N\u00f4tre\u2019s vast formal gardens.",
    visitDate: '',
    photoUrl: "images/spots/paris-palace-of-versailles.jpg"
  },
  {
    id: "paris-petit-trianon",
    name: "Petit Trianon & Queen's Hamlet",
    city: "Versailles",
    neighborhood: "Versailles, \u00cele-de-France",
    category: "museums_art",
    status: 'wishlist',
    favorite: true,
    lat: 48.8152,
    lng: 2.1098,
    daysOpen: "Tue - Sun",
    hours: "Tue - Sun 12:00 - 17:30 (Closed Mon)",
    notes: "Ange-Jacques Gabriel\u2019s neoclassical jewel built for Madame de Pompadour and famously used by Queen Marie Antoinette as her private pastoral retreat and model rustic hamlet (Hameau de la Reine).",
    visitDate: '',
    photoUrl: "images/spots/paris-petit-trianon.jpg"
  },
  {
    id: "paris-airelles-versailles",
    name: "Airelles Ch\u00e2teau de Versailles, Le Grand Contr\u00f4le",
    city: "Versailles",
    neighborhood: "12 Rue de l'Ind\u00e9pendance Am\u00e9ricaine, Versailles",
    category: "hotels_stays",
    status: 'wishlist',
    favorite: true,
    lat: 48.80235,
    lng: 2.12285,
    daysOpen: "Daily",
    hours: "24 hours",
    notes: "Ultra-luxury 14-key hotel occupying Jules Hardouin-Mansart\u2019s 1681 building within the gates of the Palace of Versailles, featuring Alain Ducasse dining, restored 18th-century salons, and private after-hours access to the Hall of Mirrors.",
    visitDate: '',
    photoUrl: "images/spots/paris-airelles-versailles.jpg"
  },
  // --- PARIS ---,
  {
    id: "paris-tuileries-garden",
    name: "Tuileries Garden (Jardin des Tuileries)",
    city: "Paris",
    neighborhood: "1er Arrondissement",
    category: "parks_nature",
    status: 'wishlist',
    favorite: true,
    lat: 48.8637,
    lng: 2.3275,
    daysOpen: "Daily",
    hours: "Daily 07:00 - 21:00",
    notes: "Iconic 16th-century formal public garden stretching between the Louvre Museum and Place de la Concorde, framed by gravel promenades, grand octagonal basins, and Maillol bronze sculptures.",
    visitDate: '',
    photoUrl: "images/spots/paris-tuileries-garden.jpg"
  },
  // --- FRENCH COUNTRYSIDE ---,
  {
    id: "french-countryside-gordes",
    name: "Gordes Village & Viewpoint",
    city: "Provence",
    neighborhood: "Vaucluse, Provence",
    category: "parks_nature",
    status: 'wishlist',
    favorite: true,
    lat: 43.9114,
    lng: 5.2003,
    daysOpen: "Daily",
    hours: "24 hours",
    notes: "One of France\u2019s most celebrated hilltop villages, perched on a dramatic limestone escarpment in the Luberon with dry-stone terraced houses, a 16th-century Renaissance castle, and panoramic valley views.",
    visitDate: '',
    photoUrl: "images/spots/french-countryside-gordes.jpg"
  },
  // --- LONDON ---,
  {
    id: "london-hampton-court-palace",
    name: "Hampton Court Palace",
    city: "London",
    neighborhood: "East Molesey / Richmond",
    category: "museums_art",
    status: 'wishlist',
    favorite: true,
    lat: 51.403611,
    lng: -0.337778,
    daysOpen: "Wed - Sun",
    hours: "Wed - Sun 10:00 - 16:00",
    notes: "King Henry VIII\u2019s magnificent Tudor palace on the Thames, blended with Sir Christopher Wren\u2019s Baroque palace facade, featuring Tudor kitchens, the Great Hall, and the famous hedge maze.",
    visitDate: '',
    photoUrl: "images/spots/london-hampton-court-palace.jpg"
  },
  {
    id: "london-regents-park",
    name: "The Regent's Park",
    city: "London",
    neighborhood: "Marylebone / Camden",
    category: "parks_nature",
    status: 'wishlist',
    favorite: true,
    lat: 51.531111,
    lng: -0.156944,
    daysOpen: "Daily",
    hours: "Daily 05:00 to dusk",
    notes: "John Nash\u2019s grand Royal Park featuring Queen Mary\u2019s Gardens with over 12,000 blooming roses, a boating lake, open-air theatre, and tree-lined avenues framed by neoclassical stucco terraces.",
    visitDate: '',
    photoUrl: "images/spots/london-regents-park.jpg"
  },
  // --- ENGLISH COUNTRYSIDE ---,
  {
    id: "english-countryside-prior-park",
    name: "Prior Park Landscape Garden",
    city: "English Countryside",
    neighborhood: "Ralph Allen Drive, Bath, Somerset",
    category: "parks_nature",
    status: 'wishlist',
    favorite: true,
    lat: 51.3672,
    lng: -2.3486,
    daysOpen: "Daily",
    hours: "Daily 10:00 - 17:00",
    notes: "Poetic 18th-century landscaped valley garden created by entrepreneur Ralph Allen with advice from Capability Brown, featuring one of only four surviving Palladian bridges in the world.",
    visitDate: '',
    photoUrl: "images/spots/english-countryside-prior-park.jpg"
  },
  {
    id: "english-countryside-pashley-manor",
    name: "Pashley Manor Gardens",
    city: "English Countryside",
    neighborhood: "Ticehurst, East Sussex",
    category: "parks_nature",
    status: 'wishlist',
    favorite: true,
    lat: 51.0506,
    lng: 0.4078,
    daysOpen: "Tue - Sat",
    hours: "Tue - Sat 10:00 - 17:00",
    notes: "Romantic 11-acre country garden surrounding a timber-framed Tudor manor house with Queen Anne additions, celebrated for its legendary spring Tulip Festival and walled rose garden.",
    visitDate: '',
    photoUrl: "images/spots/english-countryside-pashley-manor.jpg"
  },
  {
    id: "english-countryside-daffodil-hotel",
    name: "The Daffodil Hotel & Spa",
    city: "English Countryside",
    neighborhood: "Keswick Road, Grasmere, Lake District",
    category: "hotels_stays",
    status: 'wishlist',
    favorite: true,
    lat: 54.4533,
    lng: -3.0185,
    daysOpen: "Daily",
    hours: "24 hours",
    notes: "Contemporary luxury lakeside hotel situated directly on the tranquil shores of Grasmere in the Lake District, just steps from William Wordsworth\u2019s Dove Cottage.",
    visitDate: '',
    photoUrl: "images/spots/english-countryside-daffodil-hotel.jpg"
  },
  {
    id: "english-countryside-ashdown-park-hotel",
    name: "Ashdown Park Hotel & Country Club",
    city: "English Countryside",
    neighborhood: "Wych Cross, Forest Row, East Sussex",
    category: "hotels_stays",
    status: 'wishlist',
    favorite: true,
    lat: 51.0825,
    lng: 0.0416,
    daysOpen: "Daily",
    hours: "24 hours",
    notes: "Stately 186-acre country estate hotel nestled in the heart of Ashdown Forest, featuring a converted 19th-century Neo-Gothic chapel, manicured grounds, and roaming wild deer.",
    visitDate: '',
    photoUrl: "images/spots/english-countryside-ashdown-park-hotel.jpg"
  },
  // --- IRISH COUNTRYSIDE ---,
  {
    id: "irish-countryside-dingle-skellig",
    name: "Dingle Skellig Hotel",
    city: "Irish Countryside",
    neighborhood: "Eask, Dingle, County Kerry",
    category: "hotels_stays",
    status: 'wishlist',
    favorite: true,
    lat: 52.1388,
    lng: -10.2589,
    daysOpen: "Daily",
    hours: "24 hours",
    notes: "Premier waterfront retreat situated along Dingle Bay with panoramic coastal views, a luxury peninsula spa, and immediate access to the Slea Head Drive.",
    visitDate: '',
    photoUrl: "images/spots/irish-countryside-dingle-skellig.jpg"
  },
  // --- COPENHAGEN ---,
  {
    id: "copenhagen-tivoli-gardens",
    name: "Tivoli Gardens",
    city: "Copenhagen",
    neighborhood: "Vesterbrogade, Downtown",
    category: "parks_nature",
    status: 'wishlist',
    favorite: true,
    lat: 55.673611,
    lng: 12.568333,
    daysOpen: "Daily",
    hours: "Daily 11:00 - 23:00 (Seasonal)",
    notes: "Opened in 1843, Tivoli is one of the world\u2019s oldest amusement parks and pleasure gardens, enchanted by Moorish palaces, open-air pantomime theatre, and illuminated historic pavilions.",
    visitDate: '',
    photoUrl: "images/spots/copenhagen-tivoli-gardens.jpg"
  },
  // --- PORTO ---,
  {
    id: "porto-chapel-of-souls",
    name: "Chapel of Souls (Capela das Almas)",
    city: "Porto",
    neighborhood: "Rua de Santa Catarina, Bolh\u00e3o",
    category: "museums_art",
    status: 'wishlist',
    favorite: true,
    lat: 41.1495,
    lng: -8.6056,
    daysOpen: "Daily",
    hours: "Mon - Fri 07:30 - 19:00, Sat - Sun 07:30 - 12:45, 18:00 - 19:00",
    notes: "Stunning 18th-century church whose exterior is entirely covered in nearly 16,000 blue-and-white glazed ceramic azulejo tiles depicting scenes from the lives of Saint Francis and Saint Catherine.",
    visitDate: '',
    photoUrl: "images/spots/porto-chapel-of-souls.jpg"
  },
  {
    id: "porto-jardins-palacio-de-cristal",
    name: "Jardins do Pal\u00e1cio de Cristal",
    city: "Porto",
    neighborhood: "Massarelos",
    category: "parks_nature",
    status: 'wishlist',
    favorite: true,
    lat: 41.1486,
    lng: -8.6258,
    daysOpen: "Daily",
    hours: "Daily 08:00 - 19:00",
    notes: "Romantic 19th-century landscaped botanical gardens designed by \u00c9mile David, famous for peacocks roaming amongst chestnut trees, camellia alleys, and dramatic vistas over the Douro River.",
    visitDate: '',
    photoUrl: "images/spots/porto-jardins-palacio-de-cristal.jpg"
  },
  // --- ICELAND ---,
  {
    id: "iceland-reykjanes-lighthouse",
    name: "Reykjanes Lighthouse (Reykjanesviti)",
    city: "Iceland",
    neighborhood: "Reykjanes Peninsula",
    category: "parks_nature",
    status: 'wishlist',
    favorite: true,
    lat: 63.8153,
    lng: -22.7058,
    daysOpen: "Daily",
    hours: "24 hours",
    notes: "Iceland\u2019s oldest lighthouse, an elegant 31-meter white concrete tower built in 1929 atop the B\u00e6jarfell volcanic hill amidst steaming thermal vents and rugged Atlantic cliffs.",
    visitDate: '',
    photoUrl: "images/spots/iceland-reykjanes-lighthouse.jpg"
  },
  {
    id: "iceland-seljalandsfoss",
    name: "Seljalandsfoss Waterfall",
    city: "Iceland",
    neighborhood: "South Coast, Rang\u00e1r\u00feing eystra",
    category: "parks_nature",
    status: 'wishlist',
    favorite: true,
    lat: 63.6156,
    lng: -19.9886,
    daysOpen: "Daily",
    hours: "24 hours",
    notes: "Iconic 60-meter South Coast waterfall fed by Eyjafjallaj\u00f6kull glacier meltwater, uniquely famous for the recessed cavern path allowing visitors to walk entirely behind the roaring veil.",
    visitDate: '',
    photoUrl: "images/spots/iceland-seljalandsfoss.jpg"
  },
  {
    id: "iceland-kvernufoss",
    name: "Kvernufoss Waterfall",
    city: "Iceland",
    neighborhood: "Sk\u00f3gar, South Coast",
    category: "parks_nature",
    status: 'wishlist',
    favorite: true,
    lat: 63.5283,
    lng: -19.4811,
    daysOpen: "Daily",
    hours: "24 hours",
    notes: "Secluded 30-meter waterfall tucked into a mossy, dramatic gorge behind the Sk\u00f3gar Folk Museum, offering a peaceful, less-crowded alternative with a trail behind the falls.",
    visitDate: '',
    photoUrl: "images/spots/iceland-kvernufoss.jpg"
  },
  {
    id: "iceland-dyrholaey-lighthouse",
    name: "Dyrh\u00f3laey Lighthouse & Arch",
    city: "Iceland",
    neighborhood: "V\u00edk \u00ed M\u00fdrdal, South Coast",
    category: "parks_nature",
    status: 'wishlist',
    favorite: true,
    lat: 63.4022,
    lng: -19.1289,
    daysOpen: "Daily",
    hours: "24 hours",
    notes: "Castle-style 1927 lighthouse perched atop a 120-meter volcanic promontory overlooking a massive black lava sea arch, puffin nesting cliffs, and the endless black sand coast.",
    visitDate: '',
    photoUrl: "images/spots/iceland-dyrholaey-lighthouse.jpg"
  },
  {
    id: "iceland-stjornarfoss",
    name: "Stj\u00f3rnarfoss Waterfall",
    city: "Iceland",
    neighborhood: "Kirkjub\u00e6jarklaustur, South Coast",
    category: "parks_nature",
    status: 'wishlist',
    favorite: true,
    lat: 63.7997,
    lng: -18.0583,
    daysOpen: "Daily",
    hours: "24 hours",
    notes: "Picturesque dome-shaped symmetrical waterfall cascading gracefully over mossy basalt columns into a calm pool near Kirkjub\u00e6jarklaustur, ideal for serene nature photography.",
    visitDate: '',
    photoUrl: "images/spots/iceland-stjornarfoss.jpg"
  },
  {
    id: "iceland-fjadrargljufur",
    name: "Fja\u00f0r\u00e1rglj\u00fafur Canyon",
    city: "Iceland",
    neighborhood: "Kirkjub\u00e6jarklaustur, South Coast",
    category: "parks_nature",
    status: 'wishlist',
    favorite: true,
    lat: 63.7713,
    lng: -18.1718,
    daysOpen: "Daily",
    hours: "24 hours",
    notes: "Breathtaking 100-meter-deep, 2-kilometer-long serpentine river canyon carved out by glacial runoff at the end of the last Ice Age, flanked by sheer emerald-green mossy walls.",
    visitDate: '',
    photoUrl: "images/spots/iceland-fjadrargljufur.jpg"
  },
  {
    id: "iceland-solheimajokull",
    name: "S\u00f3lheimaj\u00f6kull Glacier Tongue",
    city: "Iceland",
    neighborhood: "M\u00fdrdalsj\u00f6kull, South Coast",
    category: "parks_nature",
    status: 'wishlist',
    favorite: true,
    lat: 63.5303,
    lng: -19.3703,
    daysOpen: "Daily",
    hours: "24 hours",
    notes: "Dramatic outlet glacier tongue extending from the massive M\u00fdrdalsj\u00f6kull ice cap, renowned for guided glacier walks showcasing vivid blue ice crevasses, sinkholes, and volcanic ash veins.",
    visitDate: '',
    photoUrl: "images/spots/iceland-solheimajokull.jpg"
  },
  {
    id: "iceland-ellidaardalur",
    name: "Elli\u00f0a\u00e1rdalur Valley",
    city: "Iceland",
    neighborhood: "Reykjav\u00edk",
    category: "parks_nature",
    status: 'wishlist',
    favorite: true,
    lat: 64.1203,
    lng: -21.8417,
    daysOpen: "Daily",
    hours: "24 hours",
    notes: "Lush recreational river valley sanctuary in the heart of Reykjav\u00edk, featuring tranquil pine groves, walking paths, historic hydroelectric stations, and wild salmon leaping over waterfalls.",
    visitDate: '',
    photoUrl: "images/spots/iceland-ellidaardalur.jpg"
  },
  {
    id: "iceland-raudholar",
    name: "Rau\u00f0h\u00f3lar (Red Hills)",
    city: "Iceland",
    neighborhood: "Hei\u00f0m\u00f6rk Nature Reserve, Reykjav\u00edk",
    category: "parks_nature",
    status: 'wishlist',
    favorite: true,
    lat: 64.0958,
    lng: -21.7583,
    daysOpen: "Daily",
    hours: "24 hours",
    notes: "Striking 5,200-year-old cluster of rusty red and black scoria pseudocraters located within the Hei\u00f0m\u00f6rk nature reserve just outside Reykjav\u00edk, surrounded by dramatic hiking trails.",
    visitDate: '',
    photoUrl: "images/spots/iceland-raudholar.jpg"
  },
  {
    id: "iceland-hallgrimskirkja",
    name: "Hallgr\u00edmskirkja",
    city: "Iceland",
    neighborhood: "Hallgr\u00edmstorg, 101 Reykjav\u00edk",
    category: "museums_art",
    status: 'wishlist',
    favorite: true,
    lat: 64.141795,
    lng: -21.92671,
    daysOpen: "Daily",
    hours: "Daily 09:00 - 20:00 (Tower 09:00 - 19:45)",
    notes: "Gu\u00f0j\u00f3n Sam\u00faelsson\u2019s monumental 74.5-meter expressionist basalt-column church dominating Reykjav\u00edk\u2019s skyline, featuring a 5,275-pipe concert organ and an open-air observation deck with 360\u00b0 panoramas over colorful rooftops, mountains, and Faxafl\u00f3i Bay.",
    visitDate: '',
    photoUrl: "images/spots/iceland-hallgrimskirkja.jpg"
  },
  {
    id: "iceland-bakabaka",
    name: "BakaBaka",
    city: "Iceland",
    neighborhood: "Bankastr\u00e6ti 2, Downtown Reykjav\u00edk",
    category: "pastry_bakery",
    status: 'wishlist',
    favorite: true,
    lat: 64.146759,
    lng: -21.935677,
    daysOpen: "Daily",
    hours: "Daily 08:00 - 23:00",
    notes: "Iconic two-story downtown bakery and caf\u00e9 housed in one of Reykjav\u00edk\u2019s oldest historic timber buildings (Bernh\u00f6ftsbakar\u00ed, 1834). Celebrated for artisanal sourdough, cinnamon rolls, cardamom twists, specialty coffee, and natural wine with sourdough pizza in the evenings.",
    visitDate: '',
    photoUrl: "images/spots/iceland-bakabaka.jpg"
  },
  {
    id: "iceland-eyrarbakki-beach",
    name: "Eyrarbakki Beach",
    city: "Iceland",
    neighborhood: "Eyrarbakki, South Coast",
    category: "parks_nature",
    status: 'wishlist',
    favorite: true,
    lat: 63.863012,
    lng: -21.148141,
    daysOpen: "Daily",
    hours: "24 hours",
    notes: "Atmospheric volcanic black sand and pebble coastline stretching along the historic fishing village of Eyrarbakki, framed by traditional turf and timber fishermen cottages, driftwood, and pounding North Atlantic surf.",
    visitDate: '',
    photoUrl: "images/spots/iceland-eyrarbakki-beach.jpg"
  },
  {
    id: "iceland-braud-and-co",
    name: "Brau\u00f0 & Co",
    city: "Iceland",
    neighborhood: "Frakkast\u00edgur 16, 101 Reykjav\u00edk",
    category: "pastry_bakery",
    status: 'wishlist',
    favorite: true,
    lat: 64.144018,
    lng: -21.926097,
    daysOpen: "Daily",
    hours: "Daily 06:30 - 18:00",
    notes: "Celebrated artisanal organic sourdough bakery instantly recognizable by its wild psychedelic graffitied facade. Famous for fresh-from-the-oven warm cinnamon and cardamom rolls (sn\u00fa\u00f0ar), flaky croissants, pretzels, and dark rye bread.",
    visitDate: '',
    photoUrl: "images/spots/iceland-braud-and-co.jpg"
  },
  {
    id: "iceland-arnardrangur",
    name: "Arnardrangur (Eagle Rock)",
    city: "Iceland",
    neighborhood: "Reynisfjara Beach, V\u00edk \u00ed M\u00fdrdal",
    category: "parks_nature",
    status: 'wishlist',
    favorite: true,
    lat: 63.4048,
    lng: -19.0485,
    daysOpen: "Daily",
    hours: "24 hours",
    notes: "Dramatic 14-meter solitary basalt sea stack rising abruptly from the jet-black sands of Reynisfjara beach, named after the sea eagles that historically nested in its rocky crevices.",
    visitDate: '',
    photoUrl: "images/spots/iceland-arnardrangur.jpg"
  },
  {
    id: "iceland-knarraros-lighthouse",
    name: "Knarrar\u00f3s Lighthouse (Knarrar\u00f3sviti)",
    city: "Iceland",
    neighborhood: "Knarrar\u00f3s, near Stokkseyri, South Coast",
    category: "parks_nature",
    status: 'wishlist',
    favorite: true,
    lat: 63.823333,
    lng: -20.975667,
    daysOpen: "Daily",
    hours: "24 hours",
    notes: "Iceland\u2019s first reinforced concrete lighthouse, an imposing 26.2-meter two-tiered white square tower designed by Gu\u00f0j\u00f3n Sam\u00faelsson and Axel Sveinsson (1938\u20131939), blending functionalism with Art Nouveau elegance along the dramatic South Coast shore.",
    visitDate: '',
    photoUrl: "images/spots/iceland-knarraros-lighthouse.jpg"
  },

  // --- Additional Curated European Landmarks & Parks ---
  {
    id: 'kml-1793758830834-3dbr6y',
    name: 'Chelsea Physic Garden',
    city: 'London',
    neighborhood: 'Chelsea',
    category: 'parks_nature',
    status: 'visited',
    favorite: false,
    lat: 51.4849172,
    lng: -0.1627774,
    daysOpen: 'Daily',
    hours: '10:00 - 17:00',
    notes: 'London\'s oldest botanical garden, founded in 1673 by apothecaries to cultivate medicinal plants behind sheltered microclimate walls.',
    visitDate: '2026-11-04',
    photoUrl: 'images/spots/kml-1793758830834-3dbr6y.jpg'
  },
  {
    id: 'kml-1793758830834-cpuj1x',
    name: 'Hyde Park',
    city: 'London',
    neighborhood: 'Westminster',
    category: 'parks_nature',
    status: 'visited',
    favorite: false,
    lat: 51.5073638,
    lng: -0.1641135,
    daysOpen: 'Daily',
    hours: '05:00 - 24:00',
    notes: 'One of London\'s great Royal Parks, home to the Serpentine Lake, Diana Memorial Fountain, and wide tree-lined boulevards.',
    visitDate: '2026-11-04',
    photoUrl: 'images/spots/kml-1793758830834-cpuj1x.jpg'
  },
  {
    id: 'kml-1793758830834-csj63w',
    name: 'The Hill Garden and Pergola',
    city: 'London',
    neighborhood: 'Hampstead Heath',
    category: 'parks_nature',
    status: 'visited',
    favorite: false,
    lat: 51.5652385,
    lng: -0.1836857,
    daysOpen: 'Daily',
    hours: '08:30 - Dusk',
    notes: 'Dreamy, romantic Edwardian pergola overgrown with wisteria, vines, and climbing roses overlooking tranquil sunken gardens.',
    visitDate: '2026-11-04',
    photoUrl: 'images/spots/kml-1793758830834-csj63w.jpg'
  },
  {
    id: 'kml-1793758830834-e14bgi',
    name: 'Hampstead Heath',
    city: 'London',
    neighborhood: 'Hampstead',
    category: 'parks_nature',
    status: 'visited',
    favorite: false,
    lat: 51.5608294,
    lng: -0.1629416,
    daysOpen: 'Daily',
    hours: 'Open 24 Hours',
    notes: 'Wild, ancient London parkland spanning nearly 800 acres of meadows, swimming ponds, ancient woodlands, and Parliament Hill views.',
    visitDate: '2026-11-04',
    photoUrl: 'images/spots/kml-1793758830834-e14bgi.jpg'
  },
  {
    id: 'kml-1793758830834-m40sjk',
    name: 'St James\'s Park',
    city: 'London',
    neighborhood: 'Westminster',
    category: 'parks_nature',
    status: 'visited',
    favorite: false,
    lat: 51.502967,
    lng: -0.1339534,
    daysOpen: 'Daily',
    hours: '05:00 - 24:00',
    notes: 'Royal park famed for its resident pelicans, flower borders, and lake view of Buckingham Palace framed by weeping willows.',
    visitDate: '2026-11-04',
    photoUrl: 'images/spots/kml-1793758830834-m40sjk.jpg'
  },
  {
    id: 'spot-1793762849606',
    name: 'The King\'s Garden (Kongens Have)',
    city: 'Copenhagen',
    neighborhood: 'Indre By',
    category: 'parks_nature',
    status: 'visited',
    favorite: false,
    lat: 55.685078,
    lng: 12.579981,
    daysOpen: 'Daily',
    hours: '07:00 - 20:00',
    notes: 'Denmark\'s oldest royal garden, laid out in Renaissance style around Rosenborg Castle. Manicured rose avenues, herbaceous borders, and sunny lawns.',
    visitDate: '2026-11-04',
    photoUrl: 'images/spots/spot-1793762849606.jpg'
  },
  {
    id: 'spot-1793763207374',
    name: 'Frederiksberg Have',
    city: 'Copenhagen',
    neighborhood: 'Frederiksberg',
    category: 'parks_nature',
    status: 'visited',
    favorite: false,
    lat: 55.674706,
    lng: 12.52502,
    daysOpen: 'Daily',
    hours: '07:00 - 21:00',
    notes: 'Romantic English-style landscape pleasure garden dating to 1703, with winding canals, weeping willows, a Chinese pavilion, and palace views.',
    visitDate: '2026-11-04',
    photoUrl: 'images/spots/spot-1793763207374.jpg'
  },
  {
    id: 'spot-1793763762314',
    name: 'Louisiana Museum of Modern Art',
    city: 'Copenhagen',
    neighborhood: 'Humlebæk',
    category: 'museums_art',
    status: 'visited',
    favorite: false,
    lat: 55.969352,
    lng: 12.543157,
    daysOpen: 'Daily',
    hours: '11:00 - 22:00',
    notes: 'Idyllic seaside modern art sanctuary on the Øresund coast. World-class sculpture garden (Calder, Moore) integrated with Danish modernist glass pavilions.',
    visitDate: '2026-11-04',
    photoUrl: 'images/spots/spot-1793763762314.jpg'
  },
  {
    id: 'spot-1793764496629',
    name: 'Botanical Garden of Lisbon (Jardim Botânico)',
    city: 'Lisbon',
    neighborhood: 'Príncipe Real',
    category: 'parks_nature',
    status: 'visited',
    favorite: false,
    lat: 38.718534,
    lng: -9.148856,
    daysOpen: 'Daily',
    hours: '09:00 - 20:00',
    notes: 'Jardim Botânico da Universidade de Lisboa. 19th-century subtropical wonderland with towering ancient cycads, giant palms, and quiet shaded alleys.',
    visitDate: '2026-11-04',
    photoUrl: 'images/spots/spot-1793764496629.jpg'
  },
  {
    id: 'spot-1793764771009',
    name: 'Miradouro de São Pedro de Alcântara',
    city: 'Lisbon',
    neighborhood: 'Bairro Alto',
    category: 'parks_nature',
    status: 'visited',
    favorite: false,
    lat: 38.715458,
    lng: -9.144037,
    daysOpen: 'Daily',
    hours: 'Open 24 Hours',
    notes: 'Landscaped two-tiered garden lookout with neoclassical statues, fountain basins, and breathtaking panoramic views across Lisbon\'s red roofs to São Jorge Castle.',
    visitDate: '2026-11-04',
    photoUrl: 'images/spots/spot-1793764771009.jpg'
  },
  {
    id: 'spot-1793846555889',
    name: 'V&A East Storehouse',
    city: 'London',
    neighborhood: 'East Wick',
    category: 'museums_art',
    status: 'visited',
    favorite: false,
    lat: 51.546437,
    lng: -0.021183,
    daysOpen: 'Daily',
    hours: 'Daily',
    notes: 'Visionary open-access museum storehouse offering unprecedented public access behind the scenes of world-class design collections.',
    visitDate: '2026-11-05',
    photoUrl: 'images/spots/spot-1793846555889.jpg'
  },
  {
    id: 'spot-1793849818128',
    name: 'Rosendals Trädgård',
    city: 'Stockholm',
    neighborhood: 'Djurgården',
    category: 'parks_nature',
    status: 'visited',
    favorite: false,
    lat: 59.327468,
    lng: 18.114835,
    daysOpen: 'Daily',
    hours: 'Daily',
    notes: 'Biodynamic garden sanctuary featuring lush orchards, rose nurseries, glasshouses, and peaceful walking trails.',
    visitDate: '2026-11-05',
    photoUrl: 'images/spots/spot-1793849818128.jpg'
  },
  {
    id: 'spot-1793850019511',
    name: 'Burggarten',
    city: 'Vienna',
    neighborhood: 'Katastralgemeinde Innere Stadt',
    category: 'parks_nature',
    status: 'visited',
    favorite: false,
    lat: 48.204384,
    lng: 16.365932,
    daysOpen: 'Daily',
    hours: 'Daily',
    notes: 'Historic imperial garden featuring the famous Mozart monument, a regal palm glasshouse, and peaceful grassy lawns.',
    visitDate: '2026-11-05',
    photoUrl: 'images/spots/spot-1793850019511.jpg'
  },
  {
    id: 'spot-1794432728315-07240',
    name: 'Boboli Gardens (Giardino di Boboli)',
    city: 'Florence',
    neighborhood: 'Oltrarno',
    category: 'parks_nature',
    status: 'visited',
    favorite: true,
    lat: 43.7634,
    lng: 11.2501,
    daysOpen: 'Daily',
    hours: 'Daily 09:00 - 18:30',
    notes: 'Medici grand ducal terraced gardens behind Pitti Palace, featuring Buontalenti\'s grotto, Renaissance marble statuary, and Bardini\'s famed wisteria pergola framing views of the Duomo.',
    visitDate: '2026-11-12',
    photoUrl: 'images/spots/spot-1794432728315-07240.jpg'
  },
  {
    id: 'spot-1794432728361-74484',
    name: 'Skógafoss Waterfall',
    city: 'Iceland',
    neighborhood: 'Skógar, South Coast',
    category: 'parks_nature',
    status: 'visited',
    favorite: false,
    lat: 63.5321,
    lng: -19.5112,
    daysOpen: 'Daily',
    hours: 'Daily 24/7',
    notes: 'Thunderous 60-meter waterfall plunging over former sea cliffs along the Skógá river, producing vibrant single and double rainbows on sunny Arctic afternoons.',
    visitDate: '2026-11-12',
    photoUrl: 'images/spots/spot-1794432728361-74484.jpg'
  },
  {
    id: 'spot-santa-fe-taos',
    name: "Taos (Historic Plaza & Taos Pueblo)",
    city: "Santa Fe",
    neighborhood: "Taos / Northern New Mexico",
    category: 'museums_art',
    status: 'visited',
    favorite: true,
    lat: 36.4389,
    lng: -105.5458,
    daysOpen: 'Daily',
    hours: "Thu - Mon 09:00 - 16:00",
    notes: "Storied multi-storied adobe pueblo and historic artist colony north of Santa Fe. Continuously inhabited for over a millennium, showcasing vibrant indigenous craft, adobe galleries, and dramatic Sangre de Cristo mountain vistas.",
    visitDate: '2026-11-10',
    photoUrl: 'images/spots/spot-santa-fe-taos.jpg'
  },
  {
    id: 'spot-santa-fe-la-boca',
    name: "La Boca",
    city: "Santa Fe",
    neighborhood: "Downtown / Historic Plaza",
    category: 'wine_small_plates',
    status: 'visited',
    favorite: false,
    lat: 35.6888,
    lng: -105.9388,
    daysOpen: 'Daily',
    hours: "Daily 17:00 - 21:00",
    notes: "Intimate Spanish tapas and natural wine bar by Chef James Campbell Caruso, steps from Santa Fe Plaza. Celebrated for artisan Iberian cheeses, grilled octopus, jam\u00f3n ib\u00e9rico, and Spanish sherry flights.",
    visitDate: '2026-11-10',
    photoUrl: 'images/spots/spot-santa-fe-la-boca.jpg'
  },
  {
    id: 'spot-sedona-enchantment-resort',
    name: "Enchantment Resort",
    city: "Sedona",
    neighborhood: "Boynton Canyon",
    category: 'hotels_stays',
    status: 'visited',
    favorite: true,
    lat: 34.9125,
    lng: -111.8542,
    daysOpen: 'Daily',
    hours: "Open 24 hours",
    notes: "Secluded luxury adobe sanctuary tucked into the dramatic red-rock amphitheater of Boynton Canyon. Home to the legendary Mii amo destination spa, scenic canyon trails, and starlit courtyard firepits.",
    visitDate: '2026-11-10',
    photoUrl: 'images/spots/spot-sedona-enchantment-resort.jpg'
  },
  {
    id: 'spot-palm-springs-la-quinta-resort',
    name: "La Quinta Resort & Club",
    city: "Palm Springs",
    neighborhood: "La Quinta / Coachella Valley",
    category: 'hotels_stays',
    status: 'visited',
    favorite: true,
    lat: 33.6931,
    lng: -116.3106,
    daysOpen: 'Daily',
    hours: "Open 24 hours",
    notes: "Iconic 1926 Spanish hacienda resort framed by citrus groves and the Santa Rosa Mountains. Legendary Hollywood hideaway featuring 41 secluded pools, historic whitewashed casitas, and championship tennis courts.",
    visitDate: '2026-11-10',
    photoUrl: 'images/spots/spot-palm-springs-la-quinta-resort.jpg'
  },
  {
    id: 'spot-palm-springs-coachella-festival',
    name: "Coachella Festival (Empire Polo Club)",
    city: "Palm Springs",
    neighborhood: "Empire Polo Club / Indio",
    category: 'theater_cinema',
    status: 'visited',
    favorite: false,
    lat: 33.6803,
    lng: -116.2369,
    daysOpen: 'Daily',
    hours: "Annual spring festival",
    notes: "World-renowned music and arts festival staged across the immaculate polo fields of Indio, famous for monumental interactive sculptural installations, twilight palm-tree panoramas, and iconic global headline stages.",
    visitDate: '2026-11-10',
    photoUrl: 'images/spots/spot-palm-springs-coachella-festival.jpg'
  },
  {
    id: 'spot-grand-canyon-south-rim',
    name: "Grand Canyon National Park (South Rim)",
    city: "Grand Canyon",
    neighborhood: "South Rim / Grand Canyon Village",
    category: 'parks_nature',
    status: 'visited',
    favorite: true,
    lat: 36.0544,
    lng: -112.1401,
    daysOpen: 'Daily',
    hours: "Open 24 hours",
    notes: "Monumental geological wonder carved by the Colorado River across billions of years of strata. Dramatic overlooks from Mather Point and Rim Trail, with historic architecture by Mary Colter.",
    visitDate: '2026-11-10',
    photoUrl: 'images/spots/spot-grand-canyon-south-rim.jpg'
  },
  {
    id: 'spot-phoenix-sugar-bowl',
    name: "Sugar Bowl",
    city: "Phoenix",
    neighborhood: "Old Town Scottsdale",
    category: 'sweets_bakery',
    status: 'visited',
    favorite: false,
    lat: 33.4938,
    lng: -111.9261,
    daysOpen: 'Daily',
    hours: "Daily 11:00 - 21:00",
    notes: "Beloved retro pink soda fountain and ice cream parlor operating in Old Town Scottsdale since 1958. Famed for classic banana splits, floats, sundaes, and nostalgia illustrated in Bil Keane's Family Circus comics.",
    visitDate: '2026-11-10',
    photoUrl: 'images/spots/spot-phoenix-sugar-bowl.jpg'
  },
  {
    id: 'spot-quebec-city-chateau-frontenac',
    name: "Fairmont Le Ch\u00e2teau Frontenac",
    city: "Quebec City",
    neighborhood: "Old Quebec (Vieux-Qu\u00e9bec)",
    category: 'hotels_stays',
    status: 'visited',
    favorite: true,
    lat: 46.812,
    lng: -71.205,
    daysOpen: 'Daily',
    hours: "Open 24 hours",
    notes: "The world's most photographed grand railway hotel, soaring majestically over the St. Lawrence River from Cap Diamant. An iconic turreted castle anchoring the historic UNESCO walled citadel of Old Quebec.",
    visitDate: '2026-11-10',
    photoUrl: 'images/spots/spot-quebec-city-chateau-frontenac.jpg'
  },
  {
    id: 'spot-banff-fairmont-banff-springs',
    name: "Fairmont Banff Springs",
    city: "Banff",
    neighborhood: "Banff National Park / Spray Valley",
    category: 'hotels_stays',
    status: 'visited',
    favorite: true,
    lat: 51.1643,
    lng: -115.5619,
    daysOpen: 'Daily',
    hours: "Open 24 hours",
    notes: "Known as the 'Castle in the Rockies', this grand 1888 Scottish Baronial railway hotel sits amidst pine forests and glacial peaks in Banff National Park, featuring panoramic mountain terraces and mineral thermal springs.",
    visitDate: '2026-11-10',
    photoUrl: 'images/spots/spot-banff-fairmont-banff-springs.jpg'
  },
  {
    id: 'spot-monterey-aquarium',
    name: "Monterey Bay Aquarium",
    city: "Monterey",
    neighborhood: "Cannery Row",
    category: 'museums_art',
    status: 'visited',
    favorite: true,
    lat: 36.6181,
    lng: -121.9015,
    daysOpen: 'Daily',
    hours: "Daily 10:00 - 17:00",
    notes: "Pioneering non-profit public oceanarium on historic Cannery Row, celebrated for its soaring 28-foot living kelp forest canopy, hypnotic jellyfish galleries, and open-ocean tuna and sea turtle exhibits.",
    visitDate: '2026-11-10',
    photoUrl: 'images/spots/spot-monterey-aquarium.jpg'
  },
  {
    id: 'spot-ojai-barts-books',
    name: "Bart's Books",
    city: "Ojai",
    neighborhood: "Downtown Ojai",
    category: 'books',
    status: 'visited',
    favorite: true,
    lat: 34.4481,
    lng: -119.2514,
    daysOpen: 'Daily',
    hours: "Tue - Sun 10:00 - 18:00",
    notes: "The world's largest outdoor independent bookstore, founded in 1964. Sun-drenched open-air book stalls, tranquil grapefruit courtyard patios, and an iconic street-side honor-system coin drop.",
    visitDate: '2026-11-10',
    photoUrl: 'images/spots/spot-ojai-barts-books.jpg'
  },
  {
    id: 'spot-ojai-rorys-place',
    name: "Rory's Place",
    city: "Ojai",
    neighborhood: "Downtown Ojai",
    category: 'wine_small_plates',
    status: 'visited',
    favorite: false,
    lat: 34.448,
    lng: -119.2447,
    daysOpen: 'Daily',
    hours: "Wed - Sun 17:00 - 21:30",
    notes: "Lively sister-owned Ojai bistro and natural wine bar centered around a live-wood hearth. Spotlighting freshly shucked Pacific oysters, hyper-seasonal Ventura County produce, and low-intervention natural wines.",
    visitDate: '2026-11-10',
    photoUrl: 'images/spots/spot-ojai-rorys-place.jpg'
  },
  {
    id: 'spot-south-bay-zareens-palo-alto',
    name: "Zareen's",
    city: "South Bay Area",
    neighborhood: "Palo Alto / California Ave",
    category: 'food_dining',
    status: 'visited',
    favorite: false,
    lat: 37.4262,
    lng: -122.1437,
    daysOpen: 'Daily',
    hours: "Daily 11:00 - 21:00",
    notes: "Michelin Bib Gourmand casual Pakistani and Indian kitchen on California Avenue. Renowned for succulent Gola kabab burgers, chicken tikka masala, garlic naan fresh from the tandoor, and complimentary cardamom chai.",
    visitDate: '2026-11-10',
    photoUrl: 'images/spots/spot-south-bay-zareens-palo-alto.jpg'
  },
  {
    id: 'spot-south-bay-filoli-gardens',
    name: "Filoli Historic House & Garden",
    city: "South Bay Area",
    neighborhood: "Woodside",
    category: 'parks_nature',
    status: 'visited',
    favorite: true,
    lat: 37.4704,
    lng: -122.3108,
    daysOpen: 'Daily',
    hours: "Daily 10:00 - 17:00",
    notes: "Exquisite 654-acre historic country estate nestled along the Santa Cruz Mountains. Features 16 acres of formal English Renaissance gardens, century-old fruit orchards, and a Georgian Revival manor.",
    visitDate: '2026-11-10',
    photoUrl: 'images/spots/spot-south-bay-filoli-gardens.jpg'
  },
  {
    id: 'spot-south-bay-half-moon-bay-books',
    name: "Half Moon Bay Books",
    city: "South Bay Area",
    neighborhood: "Half Moon Bay / Main Street",
    category: 'books',
    status: 'visited',
    favorite: false,
    lat: 37.4647,
    lng: -122.4287,
    daysOpen: 'Daily',
    hours: "Daily 10:00 - 18:00",
    notes: "Charming independent coastal bookshop on historic Main Street with well-curated fiction, nature writing, local Pacific maritime history, and cozy reading corners.",
    visitDate: '2026-11-10',
    photoUrl: 'images/spots/spot-south-bay-half-moon-bay-books.jpg'
  },
  {
    id: 'spot-south-bay-mountain-view-farmers-market',
    name: "Mountain View Farmers Market",
    city: "South Bay Area",
    neighborhood: "Mountain View / Caltrain Station",
    category: 'shops_retail',
    status: 'visited',
    favorite: false,
    lat: 37.3942,
    lng: -122.0766,
    daysOpen: 'Daily',
    hours: "Sun 09:00 - 13:00",
    notes: "One of Northern California's premier Sunday certified farmers markets at the Caltrain depot, featuring 80+ organic Central Valley farms, seasonal stone fruit, artisan bread, and fresh street food stalls.",
    visitDate: '2026-11-10',
    photoUrl: 'images/spots/spot-south-bay-mountain-view-farmers-market.jpg'
  },
  {
    id: 'spot-south-bay-half-moon-bay-beach',
    name: "Half Moon Bay State Beach",
    city: "South Bay Area",
    neighborhood: "Half Moon Bay",
    category: 'parks_nature',
    status: 'visited',
    favorite: false,
    lat: 37.4673,
    lng: -122.4468,
    daysOpen: 'Daily',
    hours: "Daily 08:00 - Sunset",
    notes: "Sweeping four-mile crescent of Pacific sandy beach backed by dramatic coastal bluffs. Ideal for breezy shoreline walks, coastal birdwatching, and sunset strolls along the Coastside Trail.",
    visitDate: '2026-11-10',
    photoUrl: 'images/spots/spot-south-bay-half-moon-bay-beach.jpg'
  },
  {
    id: 'spot-marin-country-mart',
    name: "Marin Country Mart",
    city: "Marin",
    neighborhood: "Larkspur Landing",
    category: 'shops_retail',
    status: 'visited',
    favorite: false,
    lat: 37.945,
    lng: -122.5085,
    daysOpen: 'Daily',
    hours: "Daily 10:00 - 18:00",
    notes: "Chic open-air village square across from the Larkspur Ferry Terminal, featuring curated indie boutiques, farm-to-table organic eateries, Saturday farmers markets, and alfresco firepit seating.",
    visitDate: '2026-11-10',
    photoUrl: 'images/spots/spot-marin-country-mart.jpg'
  },
  {
    id: 'spot-marin-mill-valley-library',
    name: "Mill Valley Public Library",
    city: "Marin",
    neighborhood: "Mill Valley / Old Mill Park",
    category: 'books',
    status: 'visited',
    favorite: true,
    lat: 37.9064,
    lng: -122.5516,
    daysOpen: 'Daily',
    hours: "Mon - Thu 10:00 - 21:00, Fri - Sat 10:00 - 17:00",
    notes: "Architectural marvel immersed in a tranquil redwood forest next to Old Mill Creek. Boasting high open-timber ceiling trusses, stone fireplaces, and soaring glass walls overlooking ancient redwoods.",
    visitDate: '2026-11-10',
    photoUrl: 'images/spots/spot-marin-mill-valley-library.jpg'
  },
  {
    id: 'spot-marin-civic-center',
    name: "Marin County Civic Center",
    city: "Marin",
    neighborhood: "San Rafael",
    category: 'museums_art',
    status: 'visited',
    favorite: true,
    lat: 37.9977,
    lng: -122.5312,
    daysOpen: 'Daily',
    hours: "Mon - Fri 08:00 - 17:00",
    notes: "Frank Lloyd Wright's last and largest commissioned masterwork, spanning across low rolling hills with sky-blue barrel-vaulted roofs, sculpted golden spires, circular archways, and a sunlit 80-foot rotunda.",
    visitDate: '2026-11-10',
    photoUrl: 'images/spots/spot-marin-civic-center.jpg'
  },
  {
    id: 'paris-musee-de-lorangerie',
    name: "Musée de l'Orangerie",
    city: 'Paris',
    neighborhood: '1er Arrondissement',
    category: 'museums_art',
    status: 'visited',
    favorite: true,
    lat: 48.8638,
    lng: 2.3227,
    daysOpen: 'Wed-Mon',
    hours: '09:00 - 18:00 (Closed Tue)',
    notes: 'Intimate impressionist sanctuary in the western corner of the Tuileries Garden, renowned for its two custom oval galleries housing Claude Monet’s monumental Water Lilies (Nymphéas) cycle.',
    visitDate: '2025-05-18',
    photoUrl: 'images/spots/paris-musee-de-lorangerie.jpg'
  },
  {
    id: 'sf-ferry-building',
    name: 'Ferry Building',
    city: 'San Francisco',
    neighborhood: 'Embarcadero',
    category: 'food_dining',
    status: 'visited',
    favorite: true,
    lat: 37.7955,
    lng: -122.3937,
    daysOpen: 'Daily',
    hours: '07:00 - 20:00',
    notes: 'Historic 1898 Beaux-Arts waterfront ferry terminal with an iconic 245-foot clock tower. World-class food hall housing Acme Bread, Blue Bottle Coffee, Hog Island Oyster Co., and California artisan purveyors.',
    visitDate: '2025-06-20',
    photoUrl: 'images/spots/sf-ferry-building.jpg'
  },
  {
    id: 'rome-colosseum',
    name: 'The Colosseum',
    city: 'Rome',
    neighborhood: 'Piazza del Colosseo',
    category: 'museums_art',
    status: 'visited',
    favorite: true,
    lat: 41.8902,
    lng: 12.4922,
    daysOpen: 'Daily',
    hours: '09:00 - 19:15',
    notes: 'The monumental Flavian Amphitheatre completed in 80 AD, the largest amphitheater of the ancient world. Grand travertine exterior arches, subterranean hypogeum staging chambers, and tiered arena standing adjacent to the Roman Forum.',
    visitDate: '2025-05-22',
    photoUrl: 'images/spots/rome-colosseum.jpg'
  },
  {
    id: 'rome-pantheon',
    name: 'The Pantheon',
    city: 'Rome',
    neighborhood: 'Piazza della Rotonda',
    category: 'museums_art',
    status: 'visited',
    favorite: true,
    lat: 41.8986,
    lng: 12.4769,
    daysOpen: 'Daily',
    hours: '09:00 - 19:00',
    notes: 'Remarkably preserved ancient Roman temple commissioned by Marcus Agrippa and rebuilt by Hadrian c. 126 AD. Famed for its monumental unreinforced concrete dome with a 9-meter open oculus and the tomb of Raphael.',
    visitDate: '2025-05-22',
    photoUrl: 'images/spots/rome-pantheon.jpg'
  },
  {
    id: 'florence-ponte-vecchio',
    name: 'Ponte Vecchio',
    city: 'Florence',
    neighborhood: 'Centro Storico / Oltrarno',
    category: 'parks_nature',
    status: 'visited',
    favorite: true,
    lat: 43.7680,
    lng: 11.2532,
    daysOpen: 'Daily',
    hours: 'Open 24 hours',
    notes: "Iconic 1345 medieval stone segmental arch bridge spanning the Arno River. Packed with traditional goldsmiths and jewelers, connecting the Uffizi Gallery to Palazzo Pitti beneath Vasari's elevated corridor.",
    visitDate: '2025-05-24',
    photoUrl: 'images/spots/florence-ponte-vecchio.jpg'
  },

  // --- MEXICO CITY (Dua Lipa / Service95 Curated Highlights) ---
  {
    id: 'cdmx-maximo',
    name: 'Máximo',
    city: 'Mexico City',
    neighborhood: 'Roma Norte',
    category: 'food_wine',
    status: 'wishlist',
    favorite: true,
    lat: 19.4189482,
    lng: -99.1580841,
    daysOpen: 'Tue - Sun',
    hours: 'Tue - Sat 13:00 - 23:00, Sun 13:00 - 18:00 (Closed Mon)',
    notes: 'Chef Eduardo "Lalo" García\'s Michelin-starred temple to seasonal Mexican farm-to-table cuisine in a sunlit former timber warehouse on Álvaro Obregón. Dua Lipa pick: "The cooking here is technically brilliant but it never feels cold or distant. Farm-to-table done with personality. The bone marrow preparation alone is worth it."',
    visitDate: '',
    photoUrl: 'images/spots/cdmx-maximo.jpg'
  },
  {
    id: 'cdmx-em',
    name: 'Em',
    city: 'Mexico City',
    neighborhood: 'Roma Norte',
    category: 'food_wine',
    status: 'wishlist',
    favorite: true,
    lat: 19.4140838,
    lng: -99.1699997,
    daysOpen: 'Tue - Sat',
    hours: 'Tue - Sat 18:00 - 23:00 (Closed Sun - Mon)',
    notes: 'Chef Lucho Martínez\'s Michelin-starred omakase-style dining room on Tonalá, celebrated for hyper-inventive vegetable courses and wood-fired Mexican craft. Dua Lipa pick: "Em is Lucho Martínez doing what he does best, which is taking Mexican ingredients seriously and making something completely original from them. It’s probably the most exciting cooking with vegetables I have experienced."',
    visitDate: '',
    photoUrl: 'images/spots/cdmx-em.jpg'
  },
  {
    id: 'cdmx-hanky-panky',
    name: 'Hanky Panky Cocktail Bar',
    city: 'Mexico City',
    neighborhood: 'Juárez',
    category: 'bars_nightlife',
    status: 'wishlist',
    favorite: true,
    lat: 19.427017,
    lng: -99.1556652,
    daysOpen: 'Tue - Sun',
    hours: 'Tue - Sun 18:00 - 02:00 (Closed Mon)',
    notes: 'World\'s 50 Best clandestine speakeasy concealed behind a modest street-food fonda in Colonia Juárez, featuring a long marble bar and plush crimson leather. Dua Lipa pick: "A speakeasy-style cocktail bar that is absolutely worth the slight effort of getting through the door. The mezcal cocktails are some of the best I\'ve had anywhere. Small, intimate and very much a place for later on in the night."',
    visitDate: '',
    photoUrl: 'images/spots/cdmx-hanky-panky.jpg'
  },
  {
    id: 'cdmx-le-tachinomi-desu',
    name: 'Le Tachinomi Desu',
    city: 'Mexico City',
    neighborhood: 'Cuauhtémoc',
    category: 'bars_nightlife',
    status: 'wishlist',
    favorite: true,
    lat: 19.4295628,
    lng: -99.1696231,
    daysOpen: 'Mon - Sat',
    hours: 'Mon - Sat 18:00 - 00:00 (Closed Sun)',
    notes: 'Edo Kobayashi\'s 20-person minimalist Japanese standing bar hidden behind a discreet sliding cedar door on Río Pánuco, serving rare artisanal sakes, natural wines, and Japanese whiskies. Dua Lipa pick: "A Japanese standing bar in the middle of Mexico City, which sounds unusual, but it works. Excellent sake and really good snacks – one of those perfect little surprises that CDMX always delivers."',
    visitDate: '',
    photoUrl: 'images/spots/cdmx-le-tachinomi-desu.jpg'
  },
  {
    id: 'cdmx-club-san-luis',
    name: 'Club San Luis',
    city: 'Mexico City',
    neighborhood: 'Roma Norte',
    category: 'bars_nightlife',
    status: 'wishlist',
    favorite: true,
    lat: 19.4146421,
    lng: -99.1558177,
    daysOpen: 'Tue - Sat',
    hours: 'Tue - Sat 21:00 - 04:00 (Closed Sun - Mon)',
    notes: 'Iconic, time-capsule tropical cabaret and ballroom operating since the 1940s on San Luis Potosí, with crimson lighting, dark mirrors, tuxedoed servers, and live salsa and cumbia orchestras. Dua Lipa pick: "Club San Luis is exactly where I want to end a night in Mexico City. It’s a proper club. The music gets good, the crowd is there for it and there’s this specific energy in the room that\'s hard to describe – you just have to feel it."',
    visitDate: '',
    photoUrl: 'images/spots/cdmx-club-san-luis.jpg'
  },
  {
    id: 'cdmx-contramar',
    name: 'Contramar',
    city: 'Mexico City',
    neighborhood: 'Roma Norte',
    category: 'food_wine',
    status: 'wishlist',
    favorite: true,
    lat: 19.4195793,
    lng: -99.1671526,
    daysOpen: 'Daily',
    hours: 'Sun - Thu 12:00 - 20:00, Fri - Sat 12:00 - 20:30',
    notes: 'Chef Gabriela Cámara\'s world-famous palapa-inspired seafood temple on Calle Durango, legendary for tuna tostadas with chipotle mayo and crispy leeks, and red-and-green pescado a la talla. Dua Lipa pick: "I get straight off the plane and go straight to Contramar. I love the aguachile, the tuna tostada, a mezcalita de jamaica, the vibe – just everything. Start there and build the rest of the day around it. Everything else in Mexico City makes more sense after being in Contramar."',
    visitDate: '',
    photoUrl: 'images/spots/cdmx-contramar.jpg'
  },
  // --- NEW USER WISHLIST DESTINATIONS ---
  {
    id: 'spot-marrakesh-dar-el-bacha',
    name: 'Bacha Coffee (Dar el Bacha)',
    city: 'Marrakesh',
    neighborhood: 'Medina / Mouassine',
    category: 'matcha_coffee',
    status: 'wishlist',
    favorite: true,
    lat: 31.6318,
    lng: -7.9934,
    daysOpen: 'Tue - Sun',
    hours: '10:00 - 18:00 (Closed Mon)',
    notes: 'Housed within the 1910 palace of the Pasha of Marrakech. Soaring carved cedar ceilings, geometric zellij tilework, and over 200 rare 100% Arabica origins poured from gooseneck pots with fresh vanilla bean grinders and chantilly cream.',
    visitDate: '',
    photoUrl: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/3/3a/Dar_El_Bacha.jpg/1280px-Dar_El_Bacha.jpg'
  },
  {
    id: 'spot-istanbul-museum-of-innocence',
    name: 'The Museum of Innocence (Masumiyet Müzesi)',
    city: 'Istanbul',
    neighborhood: 'Çukurcuma / Beyoğlu',
    category: 'museums_art',
    status: 'wishlist',
    favorite: true,
    lat: 41.0310,
    lng: 28.9796,
    daysOpen: 'Tue - Sun',
    hours: '10:00 - 18:00 (Closed Mon)',
    notes: 'Nobel laureate Orhan Pamuk\'s physical novel-museum nestled in the cobblestone lanes of Çukurcuma. An obsessive, poetic archive of 1970s Istanbul life preserved across backlit wooden vitrines of vintage ephemera, cinema tickets, and porcelain teacups.',
    visitDate: '',
    photoUrl: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/2/23/The_Museum_of_Innocence.jpg/1280px-The_Museum_of_Innocence.jpg'
  },
  {
    id: 'spot-granada-carmen-de-los-martires',
    name: 'Carmen de los Mártires',
    city: 'Granada',
    neighborhood: 'Alhambra / Realejo',
    category: 'parks_nature',
    status: 'wishlist',
    favorite: true,
    lat: 37.1725,
    lng: -3.5861,
    daysOpen: 'Daily',
    hours: 'Daily 10:00 - 18:00',
    notes: 'Secluded 19th-century romantic estate perched on the south slope of the Mauror hill beside the Alhambra. Peacocks wandering through baroque fountains, shaded cedar and myrtle groves, tranquil stone aqueducts, and panoramic vistas over the Vega and Sierra Nevada.',
    visitDate: '',
    photoUrl: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d1/Jard%C3%ADn_de_El_Carmen_de_los_M%C3%A1rtires_%28Granada%29.jpg/1280px-Jard%C3%ADn_de_El_Carmen_de_los_M%C3%A1rtires_%28Granada%29.jpg'
  },
  {
    id: 'spot-sevilla-palacio-de-las-duenas',
    name: 'Palacio de las Dueñas',
    city: 'Sevilla',
    neighborhood: 'San Julián / Centro',
    category: 'museums_art',
    status: 'wishlist',
    favorite: true,
    lat: 37.3949,
    lng: -5.9902,
    daysOpen: 'Daily',
    hours: 'Daily 10:00 - 18:00',
    notes: 'Poetic 15th-century residence where poet Antonio Machado spent his childhood. Sun-drenched courtyards draped in climbing bougainvillea, fragrant Seville bitter-orange groves, Mudejar plasterwork, Gothic arcades, and an exquisite private library archive.',
    visitDate: '',
    photoUrl: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/1/13/Yeser%C3%ADas%2C_Palacio_de_las_Due%C3%B1as_%28Sevilla%29.jpg/1280px-Yeser%C3%ADas%2C_Palacio_de_las_Due%C3%B1as_%28Sevilla%29.jpg'
  },
  {
    id: 'spot-madrid-cine-dore',
    name: 'Cine Doré (Filmoteca Española)',
    city: 'Madrid',
    neighborhood: 'Lavapiés / Antón Martín',
    category: 'theater_cinema',
    status: 'wishlist',
    favorite: true,
    lat: 40.4124,
    lng: -3.6991,
    daysOpen: 'Tue - Sun',
    hours: 'Tue - Sun 16:30 - 22:30 (Closed Mon)',
    notes: 'Historic 1923 modernist picture house with an iconic salmon-and-cream stucco facade and curved art deco balcony. Home to the Spanish Film Archive, projecting 35mm classics beneath gilded plaster ceilings, with an intimate sunlit lobby cafe and film bookshop.',
    visitDate: '',
    photoUrl: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/0/0c/Cine-Dore-Madrid-April-2024.jpg/1280px-Cine-Dore-Madrid-April-2024.jpg'
  },
  {
    id: 'spot-biarritz-cote-des-basques',
    name: 'Plage de la Côte des Basques',
    city: 'Biarritz',
    neighborhood: 'Côte des Basques',
    category: 'surf_movement',
    status: 'wishlist',
    favorite: true,
    lat: 43.4795,
    lng: -1.5679,
    daysOpen: 'Daily',
    hours: 'Open 24 hours',
    notes: 'The legendary birthplace of European surfing in 1957, framed by dramatic sandstone sea cliffs and the medieval turrets of Villa Belza. A sweeping Atlantic promenade perfect for golden hour sunset walks when the low tide reveals expansive wet sands and rolling longboard waves.',
    visitDate: '',
    photoUrl: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/62/Biarritz-Plage-de-la-Cote-des-Basques-Sauveteurs-byRundvald.jpg/1280px-Biarritz-Plage-de-la-Cote-des-Basques-Sauveteurs-byRundvald.jpg'
  },
  {
    id: 'spot-cordoba-palacio-de-viana',
    name: 'Palacio de Viana',
    city: 'Cordoba',
    neighborhood: 'Santa Marina',
    category: 'parks_nature',
    status: 'wishlist',
    favorite: true,
    lat: 37.8897,
    lng: -4.7745,
    daysOpen: 'Tue - Sun',
    hours: 'Tue - Sun 10:00 - 19:00 (Closed Mon)',
    notes: 'Renaissance palace renowned as the Museum of Patios, interconnecting 12 whitewashed Andalusian courtyards spanning five centuries of garden architecture. Filled with vibrant indigo flowerpots, blooming star jasmine, gurgling stone fountains, and ancient citrus trees.',
    visitDate: '',
    photoUrl: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/8/8b/C%C3%B3rdoba_-_Palacio_de_Viana_-_01.jpg/1280px-C%C3%B3rdoba_-_Palacio_de_Viana_-_01.jpg'
  },
  {
    id: 'spot-salerno-giardino-della-minerva',
    name: 'Giardino della Minerva',
    city: 'Salerno',
    neighborhood: 'Centro Storico',
    category: 'parks_nature',
    status: 'wishlist',
    favorite: true,
    lat: 40.6806,
    lng: 14.7558,
    daysOpen: 'Tue - Sun',
    hours: 'Tue - Sun 09:30 - 17:00 (Closed Mon)',
    notes: 'First recorded botanical garden in Europe, terraced on the steep medieval slopes above Salerno by the 14th-century physician Matthaeus Platearius. Tiered irrigation waterways, aromatic medicinal herbs, lime trees, and an open-air tisana tea room with panoramic vistas across the Gulf of Salerno.',
    visitDate: '',
    photoUrl: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b9/Giardino_della_Minerva_Salerno_43.JPG/1280px-Giardino_della_Minerva_Salerno_43.JPG'
  },
  {
    id: 'spot-monte-carlo-villa-paloma',
    name: 'Villa Paloma (Nouveau Musée National de Monaco)',
    city: 'Monte Carlo',
    neighborhood: 'Jardin Exotique',
    category: 'museums_art',
    status: 'wishlist',
    favorite: true,
    lat: 43.7314,
    lng: 7.4147,
    daysOpen: 'Daily',
    hours: 'Daily 10:00 - 18:00',
    notes: 'Immaculately restored Belle Époque patrician villa overlooking the Mediterranean, housing thought-provoking contemporary art and architectural exhibitions. Peaceful terraced Italianate gardens shaded by olive and cypress trees high above the harbor.',
    visitDate: '',
    photoUrl: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/0/06/Nouveau_mus%C3%A9e_national_de_Monaco_%28novembre_2021%29.jpg/1280px-Nouveau_mus%C3%A9e_national_de_Monaco_%28novembre_2021%29.jpg'
  },
  {
    id: 'spot-zurich-cafe-schober',
    name: 'Café Schober',
    city: 'Zurich',
    neighborhood: 'Niederdorf / Altstadt',
    category: 'pastry_bakery',
    status: 'wishlist',
    favorite: true,
    lat: 47.3712,
    lng: 8.5445,
    daysOpen: 'Daily',
    hours: 'Daily 08:00 - 19:00',
    notes: 'Enchanting 19th-century salon de thé on cobblestoned Napfgasse, famous for baroque red-velvet banquettes, gilded moldings, and handcrafted Swiss patisserie. Order their legendary thick artisanal hot chocolate topped with freshly whipped double cream.',
    visitDate: '',
    photoUrl: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/65/7445_-_Z%C3%BCrich_-_Caf%C3%A9_Schober_-_Hot_Chocolate.JPG/1280px-7445_-_Z%C3%BCrich_-_Caf%C3%A9_Schober_-_Hot_Chocolate.JPG'
  },
  {
    id: 'spot-munich-museum-brandhorst',
    name: 'Museum Brandhorst',
    city: 'Munich',
    neighborhood: 'Maxvorstadt / Kunstareal',
    category: 'museums_art',
    status: 'wishlist',
    favorite: true,
    lat: 48.1498,
    lng: 11.5742,
    daysOpen: 'Tue - Sun',
    hours: 'Tue - Sun 10:00 - 18:00 (Closed Mon)',
    notes: 'Architectural gem by Sauerbruch Hutton clad in 36,000 multi-colored glazed ceramic louvers. Bathed in diffused natural daylight, housing the largest Cy Twombly collection outside the US—including the monumental 12-canvas Lepanto cycle—and postwar art monographs.',
    visitDate: '',
    photoUrl: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/5/5c/Museum_Brandhorst_June_2014_01.JPG/1280px-Museum_Brandhorst_June_2014_01.JPG'
  },
  {
    id: 'spot-berlin-do-you-read-me',
    name: 'Do You Read Me?!',
    city: 'Berlin',
    neighborhood: 'Mitte / Auguststraße',
    category: 'books',
    status: 'wishlist',
    favorite: true,
    lat: 52.5276,
    lng: 13.3962,
    daysOpen: 'Mon - Sat',
    hours: 'Mon - Sat 11:00 - 19:00 (Closed Sun)',
    notes: 'The gold standard for contemporary print culture on gallery-lined Auguststraße. A sleek black-and-wood storefront curating rare international architecture journals, photography monographs, indie zines, and literary quarterlies from Tokyo, London, and New York.',
    visitDate: '',
    photoUrl: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/a/af/Auguststra%C3%9Fe%2C_Berlin_%2820251220-P1074703%29.jpg/1280px-Auguststra%C3%9Fe%2C_Berlin_%2820251220-P1074703%29.jpg'
  },
  {
    id: 'spot-geneva-bains-des-paquis',
    name: 'Bains des Pâquis',
    city: 'Geneva',
    neighborhood: 'Pâquis / Lake Geneva',
    category: 'surf_movement',
    status: 'wishlist',
    favorite: true,
    lat: 46.2105,
    lng: 6.1558,
    daysOpen: 'Daily',
    hours: 'Daily 07:00 - 23:00',
    notes: 'Beloved 1930s open-air bathhouse stretching out on a yellow jetty into Lake Geneva. The quintessential local ritual for morning lake swims with unobstructed views of the Jet d\'Eau, followed by warm spiced mint tea, artisanal muesli, and sunset Gruyère fondue on wooden boardwalks.',
    visitDate: '',
    photoUrl: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b3/Bains_des_paquis_Gen%C3%A8ve.jpg/1280px-Bains_des_paquis_Gen%C3%A8ve.jpg'
  },
  {
    id: 'spot-austin-barton-springs',
    name: 'Barton Springs Pool',
    city: 'Austin',
    neighborhood: 'Zilker / South Congress',
    category: 'surf_movement',
    status: 'wishlist',
    favorite: true,
    lat: 30.2638,
    lng: -97.7711,
    daysOpen: 'Fri - Wed',
    hours: 'Fri - Wed 05:00 - 22:00 (Closed Thu)',
    notes: 'Natural three-acre limestone swimming pool fed by underground artesian springs, maintaining a refreshing 68°F year-round. Flanked by grassy shaded pecan slopes, where swimmers gather for meditative early morning laps and twilight stargazing swims.',
    visitDate: '',
    photoUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/af/Aerial_image_of_Barton_springs_pool_in_Austin%2C_TX.jpg/1280px-Aerial_image_of_Barton_springs_pool_in_Austin%2C_TX.jpg'
  },
  {
    id: 'spot-toronto-distillery-soma',
    name: 'Soma Chocolatemaker & Distillery Historic District',
    city: 'Toronto',
    neighborhood: 'Distillery District',
    category: 'pastry_bakery',
    status: 'wishlist',
    favorite: true,
    lat: 43.6502,
    lng: -79.3592,
    daysOpen: 'Daily',
    hours: 'Daily 10:00 - 19:00',
    notes: 'Pioneering small-batch bean-to-bar chocolate atelier and espresso bar housed in a 19th-century Victorian brick-and-beam whiskey distillery. Sip thick spicy Mayan hot chocolates and single-origin cortados while watching micro-batch cacao winnowing in their open glass laboratory.',
    visitDate: '',
    photoUrl: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/8/86/Distillery_District%2C_Toronto%2C_Canada%2C_2006.jpg/1280px-Distillery_District%2C_Toronto%2C_Canada%2C_2006.jpg'
  },
  {
    id: 'spot-denver-larimer-crema',
    name: 'Larimer Square & Crema Micro-Roasters',
    city: 'Denver',
    neighborhood: 'RiNo Art District / LoDo',
    category: 'matcha_coffee',
    status: 'wishlist',
    favorite: true,
    lat: 39.7538,
    lng: -104.9982,
    daysOpen: 'Daily',
    hours: 'Daily 07:00 - 17:00',
    notes: 'Exposed red-brick specialty espresso sanctuary nestled amongst the murals of Denver\'s creative core. Pulling rotating single-origin roasts from North American micro-roasters, paired with house-made cardamom sweet potato waffles and cold-pressed botanical tonics.',
    visitDate: '',
    photoUrl: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/2/2c/LarimerSquareDenver.JPG/1280px-LarimerSquareDenver.JPG'
  },
  {
    id: 'spot-new-orleans-faulkner-house',
    name: 'Faulkner House Books',
    city: 'New Orleans',
    neighborhood: 'French Quarter / Pirate\'s Alley',
    category: 'books',
    status: 'wishlist',
    favorite: true,
    lat: 29.9576,
    lng: -90.0637,
    daysOpen: 'Daily',
    hours: 'Daily 10:00 - 17:00',
    notes: 'The sanctum where William Faulkner rented rooms in 1925 to write his first novel, Soldier\'s Pay. Tucked down shaded stone-paved Pirate\'s Alley behind St. Louis Cathedral, with floor-to-ceiling dark walnut bookcases stocked with rare first editions, Southern literature, and poetry.',
    visitDate: '',
    photoUrl: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/c/cd/Pirates_Alley_1955_New_Orleans.jpg/1280px-Pirates_Alley_1955_New_Orleans.jpg'
  },
  {
    id: 'spot-charleston-harken-french-quarter',
    name: 'Harken Café & Bakery (French Quarter)',
    city: 'Charleston',
    neighborhood: 'French Quarter / Queen St',
    category: 'pastry_bakery',
    status: 'wishlist',
    favorite: true,
    lat: 32.7774,
    lng: -79.9298,
    daysOpen: 'Wed - Mon',
    hours: 'Wed - Mon 07:00 - 15:00 (Closed Tue)',
    notes: 'Intimate hearth bakery tucked into an 18th-century storefront on historic Queen Street. Weathered heart-pine floors, antique botanical presses, and marble pastry counters laden with sourdough hand-pies, seasonal lavender honey tarts, and velvet pour-over coffees.',
    visitDate: '',
    photoUrl: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d9/Broad_Street%2C_French_Quarter%2C_Charleston%2C_SC_%2849431795963%29.jpg/1280px-Broad_Street%2C_French_Quarter%2C_Charleston%2C_SC_%2849431795963%29.jpg'
  },
  {
    id: 'spot-portland-maine-tandem-old-port',
    name: 'Tandem Coffee & Bakery (Old Port & West End)',
    city: 'Portland, Maine',
    neighborhood: 'West End / Congress St',
    category: 'pastry_bakery',
    status: 'wishlist',
    favorite: true,
    lat: 43.6521,
    lng: -70.2748,
    daysOpen: 'Thu - Mon',
    hours: 'Thu - Mon 08:00 - 14:00 (Closed Tue - Wed)',
    notes: 'Beloved 1960s mid-century converted service station in Portland\'s tree-lined West End. Renowned for James Beard-nominated baker Briana Holt\'s legendary loaded sea-salt butter biscuits, miso sourdough cookies, and immaculately balanced seasonal light-roast espresso.',
    visitDate: '',
    photoUrl: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/8/83/Old_Port_%28Portland%2C_Maine%29_-_IMG_8081.JPG/1280px-Old_Port_%28Portland%2C_Maine%29_-_IMG_8081.JPG'
  },
  {
    id: 'spot-oaxaca-jardin-etnobotanico',
    name: 'Jardín Etnobotánico de Oaxaca',
    city: 'Oaxaca',
    neighborhood: 'Centro Histórico',
    category: 'parks_nature',
    status: 'wishlist',
    favorite: true,
    lat: 17.0664,
    lng: -96.7226,
    daysOpen: 'Mon - Sat',
    hours: 'Mon - Sat 10:00 - 17:00 (Closed Sun)',
    notes: 'Sculptural living museum designed by master artist Francisco Toledo inside the former 16th-century monastery grounds of Santo Domingo. Features towering organ-pipe cacti, endemic agaves, and geometric limestone water mirrors reflecting Oaxaca\'s golden highland light.',
    visitDate: '',
    photoUrl: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d0/Jard%C3%ADn_etnobot%C3%A1nico_de_Oaxaca1.jpg/1280px-Jard%C3%ADn_etnobot%C3%A1nico_de_Oaxaca1.jpg'
  },
  {
    id: 'spot-osaka-nakanoshima-wad',
    name: 'Nakanoshima Museum of Art & Wad Ceramic Cafe',
    city: 'Osaka',
    neighborhood: 'Nakanoshima / Chuo-ku',
    category: 'museums_art',
    status: 'wishlist',
    favorite: true,
    lat: 34.6926,
    lng: 135.4912,
    daysOpen: 'Tue - Sun',
    hours: 'Tue - Sun 10:00 - 17:00 (Closed Mon)',
    notes: 'Striking black-clad minimalist cube on Nakanoshima island surrounded by riverside promenades. Showcases modern Kansai painting, gutai movement masters, and Japanese industrial design; pairs effortlessly with an afternoon ceremonial matcha whisked in handmade kintsugi ceramic bowls.',
    visitDate: '',
    photoUrl: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/3/34/Nakanoshima_Museum_of_Art%2C_Osaka.jpg/1280px-Nakanoshima_Museum_of_Art%2C_Osaka.jpg'
  },
  {
    id: 'spot-seoul-onion-bukchon',
    name: 'Onion Anguk & Bukchon Hanok Craft Village',
    city: 'Seoul',
    neighborhood: 'Jongno-gu / Bukchon',
    category: 'pastry_bakery',
    status: 'wishlist',
    favorite: true,
    lat: 37.5794,
    lng: 126.9866,
    daysOpen: 'Daily',
    hours: 'Daily 07:00 - 22:00',
    notes: 'Restored traditional Korean hanok featuring exposed timber rafters, paper screens, and a gravel courtyard. Guests sit on floor cushions overlooking stone tile eaves while savoring Pandoro iced with powdered sugar, injeolmi pastries, and single-origin pour overs.',
    visitDate: '',
    photoUrl: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/4/41/Bukchon-ro_11-gil_street_with_hanok_houses_at_blue_hour_in_Bukchon_Hanok_Village_Seoul.jpg/1280px-Bukchon-ro_11-gil_street_with_hanok_houses_at_blue_hour_in_Bukchon_Hanok_Village_Seoul.jpg'
  },
  {
    id: 'spot-1793763867948',
    name: 'Amanda Manda',
    city: 'Mexico City',
    neighborhood: 'Condesa',
    category: 'food_dining',
    status: 'visited',
    favorite: false,
    lat: 19.420567,
    lng: -99.174572,
    daysOpen: 'Daily',
    hours: '11:00 - 19:00',
    notes: 'Intimate neighborhood restaurant and daytime cafe created by chef Amanda Mariano. Specializes in comforting, soulful Mexican home cooking: house-made chilaquiles with cochinita pibil, tlacoyos, fresh heirloom corn tacos, and daily pan dulce, served on artisanal Mexican ceramics.',
    visitDate: '2026-11-04',
    photoUrl: 'https://images.squarespace-cdn.com/content/v1/5d4a5dd14395b30001c20a44/d4f74523-6297-4ede-a901-6bced347316f/Amanda+Manda+interior.jpg?format=1500w'
  },
  {
    id: 'kml-1793762656196-d7trd4',
    name: 'Gem Home',
    city: 'New York',
    neighborhood: 'Lower East Side',
    category: 'matcha_coffee',
    status: 'visited',
    favorite: false,
    lat: 40.7206977,
    lng: -73.996087,
    daysOpen: 'Daily',
    hours: '11:00 - 19:00',
    notes: 'Chef Flynn McGarry\'s charming Nolita hybrid cafe and design shop, operating mostly as an intimate neighborhood daytime cafe. Serves exceptional coffee, house-baked cardamom buns, sourdough breads, and seasonal breakfast plates, surrounded by curated handmade ceramics, pantry goods, and vintage tableware for purchase.',
    visitDate: '2026-11-04',
    photoUrl: 'https://images.squarespace-cdn.com/content/v1/6761938d21d7a73b046e2f4f/ddbf3e18-c350-40ae-b6b9-bfe707ddc19d/seandavidson_gemhome_60.jpg?format=1500w'
  }
];


// --- js/day-loop.js ---
// Day Loop & Walking Distance Utilities (Pure client-side math, zero APIs)

// Earth's radius in kilometers
const R = 6371;

/**
 * Calculates Haversine distance between two [lat, lng] points in kilometers
 */
function calculateDistanceKm(lat1, lon1, lat2, lon2) {
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

/**
 * Estimates walking time in minutes based on average 4.8 km/h (12.5 min per km)
 */
function estimateWalkMinutes(distanceKm) {
  return Math.round(distanceKm * 12.5);
}

/**
 * Formats distance in readable string (e.g., "450 m · 6 min walk" or "2.3 km · 28 min walk")
 */
function formatDistanceAndWalk(distanceKm) {
  if (distanceKm < 1) {
    const meters = Math.round(distanceKm * 1000);
    const mins = Math.max(1, estimateWalkMinutes(distanceKm));
    return `${meters} m · ${mins} min walk`;
  } else {
    const km = distanceKm.toFixed(1);
    const mins = estimateWalkMinutes(distanceKm);
    return `${km} km · ${mins} min walk`;
  }
}

/**
 * Generates an optimized sequence of spots (Nearest Neighbor TSP heuristic)
 */
function sequenceDayLoop(spots, startSpotId = null) {
  if (!spots || spots.length <= 1) return spots || [];

  const unvisited = [...spots];
  const ordered = [];

  // Determine starting spot
  let currentIndex = 0;
  if (startSpotId) {
    const foundIdx = unvisited.findIndex(s => s.id === startSpotId);
    if (foundIdx !== -1) currentIndex = foundIdx;
  }

  let current = unvisited.splice(currentIndex, 1)[0];
  ordered.push(current);

  while (unvisited.length > 0) {
    let nearestIdx = 0;
    let shortestDist = Infinity;

    for (let i = 0; i < unvisited.length; i++) {
      const dist = calculateDistanceKm(current.lat, current.lng, unvisited[i].lat, unvisited[i].lng);
      if (dist < shortestDist) {
        shortestDist = dist;
        nearestIdx = i;
      }
    }

    current = unvisited.splice(nearestIdx, 1)[0];
    ordered.push(current);
  }

  return ordered;
}

/**
 * Calculates total loop walk distance and time
 */
function calculateLoopStats(orderedSpots) {
  if (!orderedSpots || orderedSpots.length < 2) {
    return { totalDistanceKm: 0, totalMinutes: 0, legs: [] };
  }

  let totalDist = 0;
  const legs = [];

  for (let i = 0; i < orderedSpots.length - 1; i++) {
    const from = orderedSpots[i];
    const to = orderedSpots[i + 1];
    const legDist = calculateDistanceKm(from.lat, from.lng, to.lat, to.lng);
    totalDist += legDist;
    legs.push({
      fromName: from.name,
      toName: to.name,
      distanceKm: legDist,
      minutes: Math.max(1, estimateWalkMinutes(legDist))
    });
  }

  return {
    totalDistanceKm: totalDist,
    totalMinutes: estimateWalkMinutes(totalDist),
    legs
  };
}

/**
 * Generates universal multi-waypoint walking route link for phone navigation
 */
function generateMultiWaypointUrl(orderedSpots, preferApple = false) {
  if (!orderedSpots || orderedSpots.length === 0) return '#';

  if (orderedSpots.length === 1) {
    return generateSingleNavigationUrl(orderedSpots[0].lat, orderedSpots[0].lng, preferApple);
  }

  const start = orderedSpots[0];
  const end = orderedSpots[orderedSpots.length - 1];
  const waypoints = orderedSpots.slice(1, orderedSpots.length - 1);

  if (preferApple) {
    // Apple Maps route (start to end)
    return `https://maps.apple.com/?saddr=${start.lat},${start.lng}&daddr=${end.lat},${end.lng}&dirflg=w`;
  } else {
    // Google Maps multi-waypoint walking directions URL
    let url = `https://www.google.com/maps/dir/?api=1&origin=${start.lat},${start.lng}&destination=${end.lat},${end.lng}&travelmode=walking`;
    if (waypoints.length > 0) {
      const waypointsParam = waypoints.map(w => `${w.lat},${w.lng}`).join('|');
      url += `&waypoints=${encodeURIComponent(waypointsParam)}`;
    }
    return url;
  }
}

/**
 * Generates a Google Maps Place Search URL using spot name + location so Google Maps
 * opens the live business listing (hours, reviews, photos, Save button, and directions)
 * instead of a raw coordinate pin.
 */
function generateGoogleMapsPlaceUrl(spot) {
  if (!spot) return '#';

  const parts = [];
  const addPart = (val) => {
    const trimmed = typeof val === 'string' ? val.trim() : '';
    if (!trimmed) return;
    const lower = trimmed.toLowerCase();
    if (parts.some(p => p.toLowerCase().includes(lower))) return;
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

/**
 * Generates single-spot navigation link
 */
function generateSingleNavigationUrl(lat, lng, preferApple = false) {
  if (preferApple) {
    return `https://maps.apple.com/?daddr=${lat},${lng}&dirflg=w`;
  }
  return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}&travelmode=walking`;
}


// --- js/kml-parser.js ---
// Parser for Google MyMaps KML files

function parseKML(kmlText, targetCity = '') {
  const parser = new DOMParser();
  const xmlDoc = parser.parseFromString(kmlText, 'text/xml');
  
  // Check for parse errors
  const parseError = xmlDoc.querySelector('parsererror');
  if (parseError) {
    throw new Error('Invalid KML format: ' + parseError.textContent);
  }

  const placemarks = xmlDoc.querySelectorAll('Placemark');
  const extractedSpots = [];

  placemarks.forEach((pm, idx) => {
    const nameEl = pm.querySelector('name');
    const name = nameEl ? nameEl.textContent.trim() : `Imported Spot #${idx + 1}`;

    const descEl = pm.querySelector('description');
    let rawDesc = descEl ? descEl.textContent.trim() : '';

    // Extract photo URL if present in HTML description or extended data
    let photoUrl = '';
    const imgMatch = rawDesc.match(/<img[^>]+src=["']([^"']+)["']/i);
    if (imgMatch) {
      photoUrl = imgMatch[1];
    } else {
      const mediaEl = pm.querySelector('Data[name="gx_media_links"] value') ||
                      pm.querySelector('SimpleData[name="photo"]') ||
                      pm.querySelector('SimpleData[name="gx_media_links"]');
      if (mediaEl && mediaEl.textContent.trim().startsWith('http')) {
        photoUrl = mediaEl.textContent.trim();
      }
    }

    // Strip HTML tags from description if present
    const cleanDesc = rawDesc.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();

    // Coordinates: lon,lat,alt
    const coordEl = pm.querySelector('Point > coordinates') || pm.querySelector('coordinates');
    if (!coordEl) return;

    const coordParts = coordEl.textContent.trim().split(/[\s,]+/);
    if (coordParts.length < 2) return;

    const lng = parseFloat(coordParts[0]);
    const lat = parseFloat(coordParts[1]);

    if (isNaN(lat) || isNaN(lng)) return;

    // Detect category from name or description keywords
    const lowerText = (name + ' ' + cleanDesc).toLowerCase();
    let category = 'other';

    if (/matcha|coffee|cafe|espresso|roaster|tea/.test(lowerText)) {
      category = 'matcha_coffee';
    } else if (/ceramic|pottery|clay|craft|atelier|vessel/.test(lowerText)) {
      category = 'ceramics_craft';
    } else if (/bakery|pastry|croissant|bread|boulangerie|cake|patisserie/.test(lowerText)) {
      category = 'pastry_bakery';
    } else if (/museum|gallery|exhibition|art|sculpture|palais|bourse|foundation|fondation/.test(lowerText)) {
      category = 'museums_art';
    } else if (/concert|venue|music|orchestra|jazz|live|gig|ballroom|auditorium|listening/.test(lowerText)) {
      category = 'concerts_music';
    } else if (/vintage|shop|boutique|clothing|apparel|store|goods|market|flea/.test(lowerText)) {
      category = 'shops_retail';
    } else if (/cinema|film|theatre|theater|repertory|movie|screening|cinémathèque|cinematheque/.test(lowerText)) {
      category = 'theater_cinema';
    } else if (/book|bookstore|library|monograph|zines|press|livraria|libreria/.test(lowerText)) {
      category = 'books';
    } else if (/hotel|hostel|inn\b|ryokan|guesthouse|residence|lodging|suites\b/.test(lowerText)) {
      category = 'hotels_stays';
    } else if (/cocktail|cocktails|speakeasy|listening bar|pub\b|tavern|taproom|saloon|bar\b/.test(lowerText)) {
      category = 'cocktails_nightlife';
    } else if (/wine bar|natural wine|vins\b|enoteca|bodega/.test(lowerText)) {
      category = 'wine_small_plates';
    } else if (/brunch|lunch|sandwich|deli\b|bagel|bagels|diner|restaurant|bistro|dining|dinner|ramen|trattoria|izakaya|tacos?|pizza|sushi|pasta/.test(lowerText)) {
      category = 'food_dining';
    } else if (/park|garden|botanical|square|walk|trail|forest|nature|jardin/.test(lowerText)) {
      category = 'parks_nature';
    } else if (/surf|beach|wave|pilates|yoga|movement/.test(lowerText)) {
      category = 'surf_movement';
    }

    extractedSpots.push({
      id: 'kml-' + Date.now() + '-' + Math.random().toString(36).substr(2, 6),
      name: name,
      city: targetCity || 'Imported Trip',
      neighborhood: '',
      category: category,
      status: 'wishlist',
      favorite: false,
      lat: lat,
      lng: lng,
      daysOpen: '',
      hours: '',
      notes: cleanDesc,
      visitDate: '',
      photoUrl: photoUrl
    });
  });

  return extractedSpots;
}


// --- js/map.js ---
// Leaflet Map Controller for Flâneur




let mapInstance = null;
let markersLayer = null;
let userLocationMarker = null;
let loopPolyline = null;
let onMapClickCallback = null;
let onSpotSelectCallback = null;
let onSpotSelectMarkerCallback = null;
let onSpotUnfocusCallback = null;
let isProgrammaticFocusing = false;
let isPopupAutoPanning = false;
let autoPanTimer = null;
let isClearingMarkers = false;
let currentMapRenderToken = 0;
let allSpotsCache = [];
let activeSpotIdCache = null;
let mapMoveDebounceTimer = null;
const markerMap = new Map();

/**
 * Safely opens a marker popup with autoPan guard to prevent recursive moveend loops
 */
function openMarkerPopupSafely(marker) {
  if (!marker || marker.isPopupOpen()) return;
  isPopupAutoPanning = true;
  clearTimeout(autoPanTimer);
  autoPanTimer = setTimeout(() => {
    isPopupAutoPanning = false;
  }, 450);
  marker.openPopup();
}

/**
 * Creates custom styled HTML marker for Leaflet with category icons
 */
function createMarkerIcon(category, isFavorite, isVisited, isActive = false) {
  const cat = CATEGORY_MAP.get(category) || { code: '·', color: '#0047ab' };
  const badgeClass = isVisited ? 'pin-visited' : 'pin-wishlist';
  const activeClass = isActive ? 'pin-active-focus' : '';
  const favDot = isFavorite ? '<span class="pin-star" title="starred"></span>' : '';
  const iconHtml = cat.iconSvg ? `<span class="pin-icon">${cat.iconSvg}</span>` : `<span class="pin-glyph">${cat.code || '·'}</span>`;

  return L.divIcon({
    className: `custom-flaneur-marker ${isActive ? 'custom-marker-active' : ''}`,
    html: `
      <div class="pin-container ${badgeClass} ${activeClass}" data-cat="${category}">
        ${iconHtml}
        ${favDot}
      </div>
    `,
    iconSize: isActive ? [34, 34] : [28, 28],
    iconAnchor: isActive ? [17, 17] : [14, 14],
    popupAnchor: [0, -18]
  });
}

const KNOWN_CITY_COORDS = {
  'orange county': [33.7175, -117.8311],
  'french countryside': [48.3000, 0.3000],
  'english countryside': [51.9294, -1.8236],
  'scottish countryside': [57.1497, -4.6780],
  'irish countryside': [53.4862, -9.6644],
  'iceland': [64.1466, -21.9426],
  'boston': [42.3601, -71.0589],
  'barcelona': [41.3879, 2.1699],
  'seattle': [47.6062, -122.3321],
  'portland': [45.5152, -122.6784],
  'santa fe': [35.6870, -105.9378],
  'phoenix': [33.4484, -112.0740],
  'chicago': [41.8781, -87.6298],
  'vancouver': [49.2827, -123.1207],
  'quebec city': [46.8139, -71.2080],
  'nice': [43.7102, 7.2620],
  'rome': [41.9028, 12.4964],
  'venice': [45.4408, 12.3155],
  'florence': [43.7696, 11.2558],
  'dublin': [53.3498, -6.2603],
  'costa mesa': [33.6411, -117.9187],
  'newport beach': [33.6189, -117.9289],
  'laguna beach': [33.5427, -117.7854],
  'san diego': [32.7157, -117.1611],
  'joshua tree': [34.1347, -116.3131],
  'san francisco': [37.7749, -122.4194],
  'london': [51.5074, -0.1278],
  'copenhagen': [55.6761, 12.5683],
  'lisbon': [38.7223, -9.1393],
  'prague': [50.0755, 14.4378],
  'edinburgh': [55.9533, -3.1883],
  'vienna': [48.2082, 16.3738],
  'budapest': [47.4979, 19.0402],
  'stockholm': [59.3293, 18.0686],
  'mexico city': [19.4326, -99.1332],
  'los angeles': [34.0522, -118.2437],
  'santa ana': [33.7455, -117.8677],
  'orange': [33.7879, -117.8531],
  'huntington beach': [33.6595, -117.9988],
  'helsinki': [60.1699, 24.9384],
  'encinitas': [33.0370, -117.2920],
  'new york': [40.7128, -74.0060],
  'paris': [48.8566, 2.3522],
  'amsterdam': [52.3676, 4.9041],
  'montreal': [45.5017, -73.5673],
  'oslo': [59.9139, 10.7522],
  'melbourne': [-37.8136, 144.9631],
  'sydney': [-33.8688, 151.2093],
  'kyoto': [35.0116, 135.7681],
  'tokyo': [35.6762, 139.6503]
};

/**
 * Centers the map on a given city and fits all its spots smoothly
 */
function centerCityOnMap(cityName, allSpots = []) {
  if (!mapInstance) return;

  if (!cityName || cityName === 'all') {
    // Instant global overview with zero animated fitBounds thrash on 900+ points
    mapInstance.setView([28, 0], 2, { animate: false });
    return;
  }

  // Find spots in this city
  const citySpots = (allSpots || []).filter(s =>
    s.city && s.city.trim().toLowerCase() === cityName.trim().toLowerCase() &&
    typeof s.lat === 'number' && typeof s.lng === 'number'
  );

  if (citySpots.length === 1) {
    mapInstance.setView([citySpots[0].lat, citySpots[0].lng], 13, { animate: true });
    return;
  }

  if (citySpots.length > 1) {
    try {
      const lats = citySpots.map(s => s.lat);
      const lngs = citySpots.map(s => s.lng);
      const latSpan = Math.max(...lats) - Math.min(...lats);
      const lngSpan = Math.max(...lngs) - Math.min(...lngs);

      // Prevent over-zooming on tightly clustered spots (Item 4)
      let targetMaxZoom = 13;
      if (latSpan > 0.35 || lngSpan > 0.35) {
        targetMaxZoom = 11;
      } else if (latSpan > 0.15 || lngSpan > 0.15) {
        targetMaxZoom = 12;
      }

      const bounds = citySpots.map(s => [s.lat, s.lng]);
      mapInstance.fitBounds(bounds, { padding: [48, 48], maxZoom: targetMaxZoom, animate: true });
      return;
    } catch (e) {
      // ignore
    }
  }

  // Fallback to known city center coordinates if 0 spots yet
  const lower = cityName.trim().toLowerCase();
  if (KNOWN_CITY_COORDS[lower]) {
    mapInstance.setView(KNOWN_CITY_COORDS[lower], 13, { animate: true });
  }
}

/**
 * Initializes Leaflet map with CartoDB Positron tiles, world copy jump, and bounded polar constraints
 */
function initMap(elementId, initialCenter = [33.6411, -117.9187], initialZoom = 13) {
  if (mapInstance) {
    mapInstance.remove();
  }

  // Base map container with worldCopyJump (Item 5) & polar constraints (Item 6)
  mapInstance = L.map(elementId, {
    zoomControl: false,
    attributionControl: false,
    worldCopyJump: true,
    minZoom: 2,
    maxBounds: [[-82, -Infinity], [84, Infinity]],
    maxBoundsViscosity: 1.0
  }).setView(initialCenter, initialZoom);

  // Add custom zoom control in bottom right
  L.control.zoom({ position: 'bottomright' }).addTo(mapInstance);

  // OpenStreetMap standard tiles (100% free, zero API key) with automatic HOT fallback
  const osmLayer = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
  });

  osmLayer.on('tileerror', () => {
    if (!mapInstance._hasFallenBackTileLayer) {
      mapInstance._hasFallenBackTileLayer = true;
      mapInstance.removeLayer(osmLayer);
      L.tileLayer('https://{s}.tile.openstreetmap.fr/hot/{z}/{x}/{y}.png', {
        subdomains: 'abc',
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors, Tiles style by <a href="https://www.hotosm.org/">Humanitarian OpenStreetMap Team</a>'
      }).addTo(mapInstance);
    }
  });

  osmLayer.addTo(mapInstance);

  markersLayer = L.layerGroup().addTo(mapInstance);

  // Viewport-based marker virtualization when panning or zooming on large collections
  mapInstance.on('moveend', () => {
    if (isProgrammaticFocusing || isPopupAutoPanning) return;
    if (allSpotsCache && allSpotsCache.length > 80) {
      clearTimeout(mapMoveDebounceTimer);
      mapMoveDebounceTimer = setTimeout(updateVisibleMarkers, 80);
    }
  });

  // Map click for unfocusing active selection and smooth navigation
  mapInstance.on('click', (e) => {
    mapInstance.closePopup();
    if (activeSpotIdCache && !isProgrammaticFocusing) {
      const prevSpotId = activeSpotIdCache;
      activeSpotIdCache = null;
      if (markerMap.has(prevSpotId)) {
        const prevMarker = markerMap.get(prevSpotId);
        const prevSpot = allSpotsCache.find(s => s.id === prevSpotId);
        if (prevMarker && prevSpot) {
          prevMarker._flaneurIsActive = false;
          prevMarker.setIcon(createMarkerIcon(prevSpot.category, prevSpot.favorite, prevSpot.status === 'visited', false));
          prevMarker.setZIndexOffset(prevSpot.favorite ? 50 : 0);
          prevMarker.closePopup();
        }
      }
      if (onSpotUnfocusCallback) {
        onSpotUnfocusCallback();
      }
      return;
    }
    if (onMapClickCallback) {
      onMapClickCallback(e.latlng.lat, e.latlng.lng);
    }
  });

  return mapInstance;
}

function setOnMapClickListener(cb) {
  onMapClickCallback = cb;
}

function setOnSpotSelectListener(cb) {
  onSpotSelectCallback = cb;
}

function setOnSpotSelectMarkerListener(cb) {
  onSpotSelectMarkerCallback = cb;
}

function setOnSpotUnfocusListener(cb) {
  onSpotUnfocusCallback = cb;
}

/**
 * Handles selecting a spot from its map pin (with z-index elevation and popup display)
 */
function handleMarkerSelection(spot) {
  if (!spot) return;
  const currentMarker = markerMap.get(spot.id);
  if (activeSpotIdCache === spot.id && currentMarker && currentMarker._flaneurIsActive && currentMarker.isPopupOpen()) {
    return;
  }

  const prevSpotId = activeSpotIdCache;

  if (prevSpotId && prevSpotId !== spot.id && markerMap.has(prevSpotId)) {
    const prevMarker = markerMap.get(prevSpotId);
    const prevSpot = allSpotsCache.find(s => s.id === prevSpotId);
    if (prevMarker && prevSpot) {
      prevMarker._flaneurIsActive = false;
      prevMarker.setIcon(createMarkerIcon(prevSpot.category, prevSpot.favorite, prevSpot.status === 'visited', false));
      prevMarker.setZIndexOffset(prevSpot.favorite ? 50 : 0);
      if (prevMarker.isPopupOpen()) {
        prevMarker.closePopup();
      }
    }
  }

  if (mapInstance && (!currentMarker || !currentMarker.isPopupOpen())) {
    mapInstance.closePopup();
  }

  activeSpotIdCache = spot.id;

  if (currentMarker) {
    currentMarker._flaneurIsActive = true;
    currentMarker.setIcon(createMarkerIcon(spot.category, spot.favorite, spot.status === 'visited', true));
    currentMarker.setZIndexOffset(2500);
    if (!currentMarker.isPopupOpen()) {
      openMarkerPopupSafely(currentMarker);
    }
  }

  if (onSpotSelectMarkerCallback) {
    onSpotSelectMarkerCallback(spot);
  }
}

/**
 * Generates spot popup DOM on-demand (lazy allocation to avoid locking the thread on 900+ spots)
 */
function createSpotPopupElement(spot) {
  const cat = CATEGORY_MAP.get(spot.category) || { label: 'Spot', code: '·' };
  const mapsUrl = generateGoogleMapsPlaceUrl(spot);
  const popupContent = document.createElement('div');
  popupContent.className = 'flaneur-popup';
  popupContent.innerHTML = `
    ${spot.photoUrl ? `
      <div class="popup-photo-wrap">
        <img src="${escapeHtml(spot.photoUrl)}" alt="${escapeHtml(spot.name)}" class="popup-photo" loading="lazy" referrerpolicy="no-referrer" onerror="this.parentElement.style.display='none';">
      </div>
    ` : ''}
    <div class="popup-body">
      <div class="popup-header">
        <span class="popup-category">${cat.iconSvg ? `<span class="popup-cat-icon">${cat.iconSvg}</span>` : ''}${escapeHtml(cat.label.toLowerCase())}</span>
        <span class="popup-status ${spot.status}">${spot.status === 'visited' ? 'visited' : 'wishlist'}</span>
      </div>
      <h3 class="popup-title">${escapeHtml(spot.name.toLowerCase())}</h3>
      ${spot.neighborhood ? `<div class="popup-neighborhood">${escapeHtml(spot.neighborhood.toLowerCase())}</div>` : ''}
      ${spot.notes ? `<p class="popup-notes">${escapeHtml(spot.notes)}</p>` : ''}
      <div class="popup-actions">
        <a href="${mapsUrl}" target="_blank" rel="noopener noreferrer" class="popup-btn-nav" title="View hours, reviews, and directions on Google Maps">
          view on maps ↗
        </a>
        <button type="button" class="popup-btn-detail" data-id="${escapeHtml(String(spot.id))}">
          edit
        </button>
      </div>
    </div>
  `;

  const detailBtn = popupContent.querySelector('.popup-btn-detail');
  if (detailBtn) {
    detailBtn.addEventListener('click', () => {
      if (onSpotSelectCallback) {
        onSpotSelectCallback(spot);
      }
    });
  }
  return popupContent;
}

function createSingleMarker(spot, activeSpotId) {
  if (typeof spot.lat !== 'number' || typeof spot.lng !== 'number') return null;

  const isActive = Boolean(activeSpotId && spot.id === activeSpotId);
  const marker = L.marker([spot.lat, spot.lng], {
    icon: createMarkerIcon(spot.category, spot.favorite, spot.status === 'visited', isActive),
    zIndexOffset: isActive ? 2500 : (spot.favorite ? 50 : 0),
    riseOnHover: true
  });
  marker._flaneurSpotId = spot.id;
  marker._flaneurIsActive = isActive;
  marker._flaneurCategory = spot.category;
  marker._flaneurFavorite = spot.favorite;
  marker._flaneurStatus = spot.status;

  markerMap.set(spot.id, marker);

  // Lazy popup creation: DOM node is only constructed when the marker is opened
  marker.bindPopup(() => createSpotPopupElement(spot), {
    maxWidth: 280,
    minWidth: 220,
    autoPan: true,
    autoPanPadding: [30, 30]
  });

  marker.on('click', (e) => {
    L.DomEvent.stopPropagation(e);
    handleMarkerSelection(spot);
  });

  marker.on('popupopen', () => {
    if (isClearingMarkers) return;
    isPopupAutoPanning = true;
    clearTimeout(autoPanTimer);
    autoPanTimer = setTimeout(() => {
      isPopupAutoPanning = false;
    }, 450);
    if (activeSpotIdCache !== spot.id) {
      handleMarkerSelection(spot);
    }
  });

  marker.on('popupclose', () => {
    if (isClearingMarkers || isProgrammaticFocusing) return;
    if (activeSpotIdCache === spot.id) {
      activeSpotIdCache = null;
      marker._flaneurIsActive = false;
      marker.setIcon(createMarkerIcon(spot.category, spot.favorite, spot.status === 'visited', false));
      marker.setZIndexOffset(spot.favorite ? 50 : 0);
      if (onSpotUnfocusCallback) {
        onSpotUnfocusCallback(spot);
      }
    }
  });

  return marker;
}

/**
 * Updates visible map markers based on viewport and zoom level (eliminates freezes on 900+ spots)
 */
function updateVisibleMarkers() {
  if (!mapInstance || !markersLayer) return;

  currentMapRenderToken++;
  const thisToken = currentMapRenderToken;

  if (!allSpotsCache || allSpotsCache.length === 0) {
    isClearingMarkers = true;
    markersLayer.clearLayers();
    markerMap.clear();
    isClearingMarkers = false;
    return;
  }

  const validSpots = allSpotsCache.filter(s => typeof s.lat === 'number' && typeof s.lng === 'number');
  if (validSpots.length === 0) {
    isClearingMarkers = true;
    markersLayer.clearLayers();
    markerMap.clear();
    isClearingMarkers = false;
    return;
  }

  if (activeSpotIdCache && !validSpots.some(s => s.id === activeSpotIdCache)) {
    activeSpotIdCache = null;
  }

  let spotsToDisplay;
  if (validSpots.length <= 80) {
    // Single destination (e.g. Orange County, Paris, London): render all directly in 1 frame
    spotsToDisplay = [...validSpots];
  } else {
    // Large global set (e.g. All Destinations with 900+ spots):
    const zoom = mapInstance.getZoom();
    const currentBounds = mapInstance.getBounds().pad(0.35); // 35% margin for smooth panning

    if (zoom <= 3) {
      // At world zoom, rendering hundreds of overlapping pins creates an unreadable blob and lags Safari.
      // Show prioritized starred/featured spots (max 65 pins) for crystal-clear 60fps performance.
      const starred = validSpots.filter(s => s.favorite);
      const remaining = validSpots.filter(s => !s.favorite);
      spotsToDisplay = starred.slice(0, 45).concat(remaining.slice(0, 20));
    } else {
      // When zoomed into a continent, country or city: strictly render markers within the viewport
      spotsToDisplay = validSpots.filter(s => currentBounds.contains([s.lat, s.lng]));
    }
  }

  // CRITICAL: Always ensure active spot's pin is present, regardless of zoom or bounds!
  if (activeSpotIdCache) {
    const activeSpot = validSpots.find(s => s.id === activeSpotIdCache);
    if (activeSpot && !spotsToDisplay.some(s => s.id === activeSpotIdCache)) {
      spotsToDisplay.push(activeSpot);
    }
  }

  const newSpotIds = new Set(spotsToDisplay.map(s => s.id));

  // 1. Remove markers that are no longer in spotsToDisplay (preserve active spot marker)
  for (const [id, marker] of markerMap.entries()) {
    if (!newSpotIds.has(id) && id !== activeSpotIdCache) {
      if (marker.isPopupOpen()) {
        marker.closePopup();
      }
      markersLayer.removeLayer(marker);
      markerMap.delete(id);
    }
  }

  // 2. Add new markers or update existing markers in place
  spotsToDisplay.forEach(s => {
    if (thisToken !== currentMapRenderToken) return;
    const isActive = Boolean(activeSpotIdCache && s.id === activeSpotIdCache);
    let marker = markerMap.get(s.id);
    if (!marker) {
      marker = createSingleMarker(s, activeSpotIdCache);
      if (marker) {
        marker.addTo(markersLayer);
      }
    } else {
      // Marker already exists in DOM: update icon and popup if category/favorite/status/active changed
      const categoryChanged = marker._flaneurCategory !== s.category;
      const favChanged = marker._flaneurFavorite !== s.favorite;
      const statusChanged = marker._flaneurStatus !== s.status;
      const activeChanged = marker._flaneurIsActive !== isActive;

      if (categoryChanged || favChanged || statusChanged || activeChanged) {
        marker._flaneurIsActive = isActive;
        marker._flaneurCategory = s.category;
        marker._flaneurFavorite = s.favorite;
        marker._flaneurStatus = s.status;
        marker.setIcon(createMarkerIcon(s.category, s.favorite, s.status === 'visited', isActive));
        marker.setZIndexOffset(isActive ? 2500 : (s.favorite ? 50 : 0));
        marker.setPopupContent(() => createSpotPopupElement(s));
      }
    }
  });

  // 3. Keep popup open for active spot if not mid-flight and not auto-panning
  if (activeSpotIdCache && !isProgrammaticFocusing && !isPopupAutoPanning) {
    const activeMarker = markerMap.get(activeSpotIdCache);
    if (activeMarker && !activeMarker.isPopupOpen()) {
      openMarkerPopupSafely(activeMarker);
    }
  }
}

/**
 * Renders spots on the map with viewport virtualization and lazy popups
 */
function renderMapSpots(spots, activeSpotId = null, shouldFitBounds = false) {
  allSpotsCache = spots || [];
  activeSpotIdCache = activeSpotId;

  if (mapInstance && shouldFitBounds && !activeSpotId) {
    const validSpots = allSpotsCache.filter(s => typeof s.lat === 'number' && typeof s.lng === 'number');
    if (validSpots.length > 0 && validSpots.length <= 80) {
      try {
        const bounds = validSpots.map(s => [s.lat, s.lng]);
        mapInstance.fitBounds(bounds, { padding: [48, 48], maxZoom: 13, animate: true });
      } catch (e) {
        // ignore
      }
    }
  }

  updateVisibleMarkers();
}

/**
 * Clears active spot selection and resets all markers to default styling
 */
function clearActiveSpot() {
  if (mapInstance) {
    mapInstance.closePopup();
  }
  if (activeSpotIdCache && markerMap.has(activeSpotIdCache)) {
    const prevMarker = markerMap.get(activeSpotIdCache);
    const prevSpot = allSpotsCache.find(s => s.id === activeSpotIdCache);
    if (prevMarker && prevSpot) {
      prevMarker._flaneurIsActive = false;
      prevMarker.setIcon(createMarkerIcon(prevSpot.category, prevSpot.favorite, prevSpot.status === 'visited', false));
      prevMarker.setZIndexOffset(prevSpot.favorite ? 50 : 0);
      prevMarker.closePopup();
    }
  }
  activeSpotIdCache = null;
  if (onSpotUnfocusCallback) {
    onSpotUnfocusCallback();
  }
}

/**
 * Highlights, elevates, and centers a specific spot on the map (even from world/zoomed-out views)
 */
function focusSpot(spot) {
  if (!mapInstance || !spot || typeof spot.lat !== 'number' || typeof spot.lng !== 'number') return;

  const prevSpotId = activeSpotIdCache;

  if (prevSpotId && prevSpotId !== spot.id && markerMap.has(prevSpotId)) {
    const prevMarker = markerMap.get(prevSpotId);
    const prevSpot = allSpotsCache.find(s => s.id === prevSpotId);
    if (prevMarker && prevSpot) {
      prevMarker._flaneurIsActive = false;
      prevMarker.setIcon(createMarkerIcon(prevSpot.category, prevSpot.favorite, prevSpot.status === 'visited', false));
      prevMarker.setZIndexOffset(prevSpot.favorite ? 50 : 0);
      if (prevMarker.isPopupOpen()) {
        prevMarker.closePopup();
      }
    }
  }

  if (mapInstance && prevSpotId !== spot.id) {
    mapInstance.closePopup();
  }

  activeSpotIdCache = spot.id;

  const currentCenter = mapInstance.getCenter();
  const currentZoom = mapInstance.getZoom();
  const targetZoom = Math.max(currentZoom, 16);
  const distance = currentCenter.distanceTo([spot.lat, spot.lng]);

  // If already at the spot and at target zoom level:
  if (distance < 25 && currentZoom >= 15) {
    updateVisibleMarkers();
    const marker = markerMap.get(spot.id);
    if (marker) {
      marker._flaneurIsActive = true;
      marker.setIcon(createMarkerIcon(spot.category, spot.favorite, spot.status === 'visited', true));
      marker.setZIndexOffset(2500);
      openMarkerPopupSafely(marker);
    }
    return;
  }

  // Programmatic flight: ignore intermediate zoom/moveend events until flight completes
  isProgrammaticFocusing = true;
  clearTimeout(mapMoveDebounceTimer);

  const onArrival = () => {
    mapInstance.off('moveend', onArrival);
    isProgrammaticFocusing = false;
    updateVisibleMarkers();
    const marker = markerMap.get(spot.id);
    if (marker) {
      marker._flaneurIsActive = true;
      marker.setIcon(createMarkerIcon(spot.category, spot.favorite, spot.status === 'visited', true));
      marker.setZIndexOffset(2500);
      openMarkerPopupSafely(marker);
    }
  };

  mapInstance.on('moveend', onArrival);
  mapInstance.flyTo([spot.lat, spot.lng], targetZoom, {
    duration: 0.9,
    easeLinearity: 0.3
  });
}

/**
 * Shows user's live position with a pulsing blue dot
 */
function setUserLocation(lat, lng) {
  if (!mapInstance) return;

  if (userLocationMarker) {
    userLocationMarker.setLatLng([lat, lng]);
  } else {
    const userIcon = L.divIcon({
      className: 'user-pulse-marker',
      html: `
        <div class="user-pulse-outer">
          <div class="user-pulse-inner"></div>
        </div>
      `,
      iconSize: [24, 24],
      iconAnchor: [12, 12]
    });

    userLocationMarker = L.marker([lat, lng], { icon: userIcon, zIndexOffset: 1000 }).addTo(mapInstance);
    userLocationMarker.bindTooltip('You are here', { permanent: false, direction: 'top' });
  }

  mapInstance.setView([lat, lng], 15, { animate: true });
}

/**
 * Draws or clears the Day Loop walking path polyline
 */
function drawLoopPolyline(orderedSpots) {
  if (!mapInstance) return;

  if (loopPolyline) {
    mapInstance.removeLayer(loopPolyline);
    loopPolyline = null;
  }

  if (!orderedSpots || orderedSpots.length < 2) return;

  const latlngs = orderedSpots.map(s => [s.lat, s.lng]);

  loopPolyline = L.polyline(latlngs, {
    color: '#0047ab',
    weight: 2,
    opacity: 0.9,
    dashArray: '6, 6',
    lineCap: 'round',
    lineJoin: 'round'
  }).addTo(mapInstance);

  try {
    mapInstance.fitBounds(loopPolyline.getBounds(), { padding: [60, 60] });
  } catch (e) {
    // ignore
  }
}

function clearLoopPolyline() {
  if (mapInstance && loopPolyline) {
    mapInstance.removeLayer(loopPolyline);
    loopPolyline = null;
  }
}

function invalidateMapSize(delay = 0) {
  if (!mapInstance) return;
  if (delay > 0) {
    setTimeout(() => {
      if (mapInstance) mapInstance.invalidateSize();
    }, delay);
  } else {
    requestAnimationFrame(() => {
      if (mapInstance) mapInstance.invalidateSize();
    });
  }
}


// --- js/supabase.js ---
// Supabase Real-time Sync Client for Archival Field Guide

const SUPABASE_URL = 'https://oaqzbymmhusbhvscfcrp.supabase.co';
const SUPABASE_KEY = 'sb_publishable_Y8hY9if-e5PdwcmCKALzsQ_bzUpYVHp';
const SPOTS_TABLE = 'spots';
const CITIES_TABLE = 'field_guide_cities';

let supabaseClient = null;

function getSupabase() {
  if (supabaseClient) return supabaseClient;
  if (typeof window !== 'undefined' && window.supabase && window.supabase.createClient) {
    try {
      supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true
        }
      });
    } catch (e) {
      console.warn('Could not initialize Supabase client:', e);
    }
  }
  return supabaseClient;
}

/**
 * Retrieve the current Supabase Auth session, if signed in
 */
async function getAuthSession() {
  const sb = getSupabase();
  if (!sb || !sb.auth) return null;
  try {
    const { data, error } = await sb.auth.getSession();
    if (error) return null;
    return data?.session || null;
  } catch (e) {
    return null;
  }
}

async function hasAuthenticatedSession() {
  const session = await getAuthSession();
  return Boolean(session && session.access_token);
}

async function signInWithEmail(email, password) {
  const sb = getSupabase();
  if (!sb || !sb.auth) {
    return { error: new Error('Supabase client unavailable') };
  }
  return await sb.auth.signInWithPassword({ email, password });
}

async function signOut() {
  const sb = getSupabase();
  if (!sb || !sb.auth) return { error: null };
  return await sb.auth.signOut();
}

function onAuthStateChange(callback) {
  const sb = getSupabase();
  if (!sb || !sb.auth || !sb.auth.onAuthStateChange) return null;
  const { data } = sb.auth.onAuthStateChange((event, session) => {
    if (callback) callback(event, session);
  });
  return data?.subscription || null;
}

async function getAuthHeaders(extra = {}) {
  const session = await getAuthSession();
  if (!session || !session.access_token) return null;
  return {
    'apikey': SUPABASE_KEY,
    'Authorization': `Bearer ${session.access_token}`,
    ...extra
  };
}

/**
 * Fetch all spots from remote Supabase table
 */
async function fetchRemoteSpots() {
  const sb = getSupabase();
  if (sb) {
    try {
      let allRows = [];
      let page = 0;
      const pageSize = 1000;
      let hasMore = true;
      while (hasMore) {
        const from = page * pageSize;
        const to = from + pageSize - 1;
        const { data, error } = await sb.from(SPOTS_TABLE).select('*').order('name', { ascending: true }).range(from, to);
        if (error) throw error;
        if (data && data.length > 0) {
          allRows.push(...data);
          if (data.length < pageSize) {
            hasMore = false;
          } else {
            page++;
          }
        } else {
          hasMore = false;
        }
      }
      return allRows.map(mapRowToSpot);
    } catch (e) {
      console.warn('Supabase JS fetch failed, falling back to REST:', e);
    }
  }

  // REST fallback
  try {
    let allRows = [];
    let page = 0;
    const pageSize = 1000;
    let hasMore = true;
    while (hasMore) {
      const from = page * pageSize;
      const to = from + pageSize - 1;
      const res = await fetch(`${SUPABASE_URL}/rest/v1/${SPOTS_TABLE}?select=*&order=name.asc`, {
        headers: {
          'apikey': SUPABASE_KEY,
          'Authorization': `Bearer ${SUPABASE_KEY}`,
          'Range': `${from}-${to}`
        }
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (Array.isArray(data) && data.length > 0) {
        allRows.push(...data);
        if (data.length < pageSize) {
          hasMore = false;
        } else {
          page++;
        }
      } else {
        hasMore = false;
      }
    }
    return allRows.map(mapRowToSpot);
  } catch (err) {
    console.warn('Remote fetch failed:', err);
    return null;
  }
}

/**
 * Fetch dedicated cities list from remote Supabase table
 */
async function fetchRemoteCities() {
  const sb = getSupabase();
  if (sb) {
    try {
      const { data, error } = await sb.from(CITIES_TABLE).select('name').order('name');
      if (error) throw error;
      if (Array.isArray(data) && data.length > 0) {
        return data.map(r => r.name);
      }
    } catch (e) {
      console.warn('Supabase JS fetchRemoteCities failed, falling back to REST:', e);
    }
  }

  // REST fallback
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/${CITIES_TABLE}?select=name&order=name.asc`, {
      headers: {
        'apikey': SUPABASE_KEY,
        'Authorization': `Bearer ${SUPABASE_KEY}`
      }
    });
    if (res.ok) {
      const data = await res.json();
      return (data || []).map(r => r.name);
    }
  } catch (err) {
    console.warn('REST fetchRemoteCities failed:', err);
  }
  return null;
}

/**
 * Upsert a city into dedicated field_guide_cities table
 */
async function upsertRemoteCity(cityName) {
  if (!cityName) return false;
  if (!(await hasAuthenticatedSession())) return false;
  const sb = getSupabase();
  if (sb) {
    try {
      const { error } = await sb.from(CITIES_TABLE).upsert({ name: cityName });
      if (!error) return true;
    } catch (e) {}
  }
  const headers = await getAuthHeaders({
    'Content-Type': 'application/json',
    'Prefer': 'resolution=merge-duplicates'
  });
  if (!headers) return false;
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/${CITIES_TABLE}`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ name: cityName })
    });
    return res.ok;
  } catch (e) {
    return false;
  }
}

/**
 * Delete a city from dedicated field_guide_cities table
 */
async function deleteRemoteCity(cityName) {
  if (!cityName) return false;
  if (!(await hasAuthenticatedSession())) return false;
  const sb = getSupabase();
  if (sb) {
    try {
      const { error } = await sb.from(CITIES_TABLE).delete().eq('name', cityName);
      if (!error) return true;
    } catch (e) {}
  }
  const headers = await getAuthHeaders();
  if (!headers) return false;
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/${CITIES_TABLE}?name=eq.${encodeURIComponent(cityName)}`, {
      method: 'DELETE',
      headers
    });
    return res.ok;
  } catch (e) {
    return false;
  }
}

/**
 * Upsert a spot to remote Supabase table
 */
async function upsertRemoteSpot(spot) {
  if (!(await hasAuthenticatedSession())) return false;
  const row = mapSpotToRow(spot);
  const sb = getSupabase();
  if (sb) {
    try {
      const { error } = await sb.from(SPOTS_TABLE).upsert(row);
      if (error) throw error;
      return true;
    } catch (e) {
      console.warn('Supabase upsert failed, trying REST:', e);
    }
  }

  const headers = await getAuthHeaders({
    'Content-Type': 'application/json',
    'Prefer': 'resolution=merge-duplicates'
  });
  if (!headers) return false;
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/${SPOTS_TABLE}`, {
      method: 'POST',
      keepalive: true,
      headers,
      body: JSON.stringify(row)
    });
    return res.ok;
  } catch (e) {
    console.warn('Remote upsert failed:', e);
    return false;
  }
}

/**
 * Delete a spot from remote Supabase table
 */
async function deleteRemoteSpot(id) {
  if (!(await hasAuthenticatedSession())) return false;
  const sb = getSupabase();
  if (sb) {
    try {
      const { error } = await sb.from(SPOTS_TABLE).delete().eq('id', id);
      if (error) throw error;
      return true;
    } catch (e) {
      console.warn('Supabase delete failed, trying REST:', e);
    }
  }

  const headers = await getAuthHeaders();
  if (!headers) return false;
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/${SPOTS_TABLE}?id=eq.${encodeURIComponent(id)}`, {
      method: 'DELETE',
      keepalive: true,
      headers
    });
    return res.ok;
  } catch (e) {
    console.warn('Remote delete failed:', e);
    return false;
  }
}

/**
 * Seed initial spots if remote table is empty
 */
async function seedRemoteSpotsIfEmpty(localSpots) {
  if (!(await hasAuthenticatedSession())) return false;
  try {
    const existing = await fetchRemoteSpots();
    if (existing && existing.length === 0 && localSpots && localSpots.length > 0) {
      console.log('Seeding Supabase spots table with initial curated spots...');
      return await pushSpotsToRemote(localSpots);
    }
  } catch (e) {
    console.warn('Failed to seed Supabase table:', e);
  }
  return false;
}

/**
 * Subscribe to realtime changes from other devices (laptop <-> phone)
 */
function subscribeToRemoteChanges(callback) {
  const sb = getSupabase();
  if (!sb || !sb.channel) return null;

  try {
    const channel = sb.channel(`public:${SPOTS_TABLE}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: SPOTS_TABLE }, (payload) => {
        if (callback) callback(payload);
      })
      .subscribe();
    return channel;
  } catch (e) {
    console.warn('Realtime subscription failed:', e);
    return null;
  }
}

/**
 * Push an array of spots to remote Supabase table (batch upsert)
 */
async function pushSpotsToRemote(spotsArray) {
  if (!spotsArray || spotsArray.length === 0) return true;
  if (!(await hasAuthenticatedSession())) return false;
  const rows = spotsArray.map(mapSpotToRow);

  const sb = getSupabase();
  if (sb) {
    try {
      const { error } = await sb.from(SPOTS_TABLE).upsert(rows);
      if (error) throw error;
      return true;
    } catch (e) {
      console.warn('Supabase JS batch upsert failed, trying REST:', e);
    }
  }

  // REST fallback
  const headers = await getAuthHeaders({
    'Content-Type': 'application/json',
    'Prefer': 'resolution=merge-duplicates'
  });
  if (!headers) return false;
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/${SPOTS_TABLE}`, {
      method: 'POST',
      headers,
      body: JSON.stringify(rows)
    });
    return res.ok;
  } catch (err) {
    console.error('REST batch upsert failed:', err);
    return false;
  }
}

function mapSpotToRow(spot) {
  const lat = typeof spot.lat === 'number' ? spot.lat : parseFloat(spot.lat);
  const lng = typeof spot.lng === 'number' ? spot.lng : parseFloat(spot.lng);
  return {
    id: String(spot.id || ('spot-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7))),
    name: spot.name || 'Untitled Spot',
    city: spot.city || 'Tokyo',
    neighborhood: spot.neighborhood || null,
    category: spot.category || 'other',
    status: spot.status || 'wishlist',
    favorite: !!spot.favorite,
    lat: isNaN(lat) ? 0 : lat,
    lng: isNaN(lng) ? 0 : lng,
    hours: spot.hours || null,
    notes: spot.notes || null,
    visit_date: spot.visitDate || null,
    photo_url: spot.photoUrl || null,
    updated_at: new Date().toISOString()
  };
}

function mapRowToSpot(row) {
  let category = row.category;
  if (category === 'books_cinema') {
    const text = `${row.name || ''} ${row.notes || ''}`.toLowerCase();
    category = /cinema|film|theatre|theater|repertory|movie|screening/.test(text) ? 'theater_cinema' : 'books';
  } else if (category === 'brunch_lunch') {
    category = 'food_dining';
  } else if (category === 'bars_nightlife') {
    category = 'cocktails_nightlife';
  } else if (category === 'food_wine') {
    const text = `${row.name || ''} ${row.notes || ''}`.toLowerCase();
    const isWineBar = /\b(wine bar|natural wine|vins\b|enoteca|bodega|cellar|tasting room)\b/.test(text) &&
      !/\b(seafood bar|raw bar|oyster bar|noodle bar|tacos?|ramen|pasta|trattoria|crêperie|creperie|inn\b)\b/.test(text);
    category = isWineBar ? 'wine_small_plates' : 'food_dining';
  }
  return {
    id: row.id,
    name: row.name,
    city: row.city,
    neighborhood: row.neighborhood || '',
    category: category,
    status: row.status || 'wishlist',
    favorite: !!row.favorite,
    lat: row.lat,
    lng: row.lng,
    hours: row.hours || '',
    notes: row.notes || '',
    visitDate: row.visit_date || '',
    photoUrl: row.photo_url || ''
  };
}


// --- js/photon.js ---
// Photon by Komoot - Free OpenStreetMap-based Search-As-You-Type Autocomplete
// Zero API keys required, free global geocoding service.

let activeAbortController = null;
let photonUnavailableUntil = 0; // Timestamp when Photon circuit-breaker expires

/**
 * Intelligent mapping from OpenStreetMap tags to Field Guide categories
 */
function mapOsmTagToCategory(props = {}, name = '') {
  const osmKey = (props.osm_key || '').toLowerCase();
  const osmValue = (props.osm_value || '').toLowerCase();
  const lowerName = (name || props.name || '').toLowerCase();

  // 1. Direct tag matching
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
  if (['wine'].includes(osmValue) || /wine bar|natural wine|vins\b|enoteca|bodega/.test(lowerName)) {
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

/**
 * Extract clean neighborhood from Photon or Nominatim properties
 */
function extractNeighborhood(props = {}) {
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

/**
 * Extract city name from Photon or Nominatim properties
 */
function extractCity(props = {}) {
  let c = props.city || props.town || props.municipality || props.village || props.county || props.state || '';
  // Normalize common city variants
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

/**
 * Fallback geocoder using OpenStreetMap Nominatim when Photon is unreachable
 */
async function searchNominatimPlaces(trimmed, biasCoords, signal) {
  let url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(trimmed)}&format=json&addressdetails=1&limit=6`;
  if (biasCoords && typeof biasCoords.lat === 'number' && typeof biasCoords.lng === 'number') {
    url += `&viewbox=${biasCoords.lng - 0.5},${biasCoords.lat + 0.5},${biasCoords.lng + 0.5},${biasCoords.lat - 0.5}&bounded=0`;
  }

  try {
    const res = await fetch(url, { signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const items = await res.json();
    if (!Array.isArray(items)) return [];

    return items.map(item => {
      const addr = item.address || {};
      const lat = parseFloat(item.lat) || 0;
      const lng = parseFloat(item.lon) || 0;
      const name = item.name || (item.display_name ? item.display_name.split(',')[0].trim() : trimmed);

      const props = {
        osm_key: item.class || '',
        osm_value: item.type || '',
        name,
        ...addr
      };

      const city = extractCity(props);
      const neighborhood = extractNeighborhood(props);
      const category = mapOsmTagToCategory(props, name);

      // Build address subtitle
      const addressParts = [];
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
        formattedAddress: addressParts.join(', ')
      };
    });
  } catch (err) {
    if (err.name === 'AbortError') return [];
    console.warn('Nominatim fallback also failed:', err);
    return [];
  }
}

/**
 * Query Photon Komoot API with location biasing, with automatic fallback to Nominatim
 */
async function searchPhotonPlaces(query, biasCoords = null) {
  const trimmed = (query || '').trim();
  if (!trimmed || trimmed.length < 2) return [];

  // Cancel prior request if still in flight
  if (activeAbortController) {
    activeAbortController.abort();
  }
  activeAbortController = new AbortController();
  const signal = activeAbortController.signal;

  // Circuit breaker: if Photon failed recently, route directly to Nominatim
  if (Date.now() < photonUnavailableUntil) {
    return searchNominatimPlaces(trimmed, biasCoords, signal);
  }

  let url = `https://photon.komoot.io/api/?q=${encodeURIComponent(trimmed)}&limit=6`;
  if (biasCoords && typeof biasCoords.lat === 'number' && typeof biasCoords.lng === 'number') {
    url += `&lat=${biasCoords.lat}&lon=${biasCoords.lng}`;
  }

  try {
    // 2.5s timeout for Photon
    const timeoutId = setTimeout(() => {
      // Don't abort the global controller, just trip the circuit breaker
    }, 2500);

    const res = await fetch(url, { signal });
    clearTimeout(timeoutId);

    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    const features = data.features || [];

    return features.map(feat => {
      const p = feat.properties || {};
      const coords = feat.geometry && feat.geometry.coordinates ? feat.geometry.coordinates : [0, 0];
      const lng = coords[0];
      const lat = coords[1];
      const name = p.name || trimmed;
      const city = extractCity(p);
      const neighborhood = extractNeighborhood(p);
      const category = mapOsmTagToCategory(p, name);

      // Build address subtitle
      const addressParts = [];
      if (neighborhood && neighborhood.toLowerCase() !== name.toLowerCase()) addressParts.push(neighborhood);
      if (p.street && p.street.toLowerCase() !== neighborhood.toLowerCase()) addressParts.push(p.street + (p.housenumber ? ` ${p.housenumber}` : ''));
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
        formattedAddress: addressParts.join(', ')
      };
    });
  } catch (err) {
    if (err.name === 'AbortError') return [];
    
    // Mark Photon unavailable for 5 minutes so subsequent keystrokes don't hang
    photonUnavailableUntil = Date.now() + 5 * 60 * 1000;
    console.warn('Photon autocomplete failed (server down/refused). Seamlessly falling back to OpenStreetMap Nominatim:', err.message || err);
    
    return searchNominatimPlaces(trimmed, biasCoords, signal);
  }
}

/**
 * Parse coordinates and place name if user pastes a Google Maps URL
 */
function parseGoogleMapsUrl(input = '') {
  if (!input || typeof input !== 'string') return null;
  const str = input.trim();
  if (!str.includes('google.com/maps') && !str.includes('maps.app.goo.gl')) return null;

  // Pattern 1: /place/Name/@lat,lng,zoom
  const placeMatch = str.match(/\/place\/([^/@]+)\/@(-?\d+\.\d+),(-?\d+\.\d+)/);
  if (placeMatch) {
    return {
      name: decodeURIComponent(placeMatch[1].replace(/\+/g, ' ')),
      lat: parseFloat(placeMatch[2]),
      lng: parseFloat(placeMatch[3])
    };
  }

  // Pattern 2: ?q=lat,lng or &ll=lat,lng
  const coordMatch = str.match(/[?&](?:q|ll)=(-?\d+\.\d+),(-?\d+\.\d+)/);
  if (coordMatch) {
    return {
      name: '',
      lat: parseFloat(coordMatch[1]),
      lng: parseFloat(coordMatch[2])
    };
  }

  return null;
}


// --- js/app.js ---
// Main Application Controller for Archival Field Guide









// Application State
let spots = [];
let cities = [];
let activeCity = 'Costa Mesa';
let activeStatus = 'all';
let activeCategory = 'all';
let searchQuery = '';
let userCoords = null; // { lat, lng }
let isNearMeSorted = false;
let pendingKmlSpots = [];
let editingSpotId = null;
let atlasActiveTab = 'active'; // 'active' (with spots) | 'all'
let atlasActiveRegion = 'overview'; // 'overview' | 'americas' | 'europe' | 'asia_pacific' | 'all'
let atlasActiveType = 'all'; // 'all' | 'city' | 'county' | 'area'
let atlasViewMode = localStorage.getItem('flaneur_atlas_view') || 'compact'; // 'compact' | 'cards'
let atlasSearchQuery = '';
let isReadOnlyGuide = false;

// Progressive Loading & Feed Pagination (prevents UI freeze on large collections like All Destinations)
const SPOTS_PAGE_SIZE = 30;
let currentVisibleSpotsCount = SPOTS_PAGE_SIZE;
let currentFilteredSpotsCache = [];
let spotsIntersectionObserver = null;
let searchDebounceTimer = null;

const REGION_DEFINITIONS = [
  {
    id: 'americas',
    name: 'Americas',
    code: 'AME',
    description: 'North, Central & South America'
  },
  {
    id: 'europe',
    name: 'Europe',
    code: 'EUR',
    description: 'Western, Southern & Northern Europe'
  },
  {
    id: 'africa_middle_east',
    name: 'Africa & Middle East',
    code: 'MEA',
    description: 'North Africa, Sub-Saharan Africa & Middle East'
  },
  {
    id: 'asia_pacific',
    name: 'Asia & Pacific',
    code: 'APAC',
    description: 'East Asia, Southeast Asia & Oceania'
  }
];

// DOM Elements
const btnCityAtlasTrigger = document.getElementById('btn-city-atlas-trigger');
const citySelect = document.getElementById('city-select');
const searchInput = document.getElementById('search-input');
const statusTabs = document.querySelectorAll('.status-tab');
const spotsListContainer = document.getElementById('spots-list-container');
const spotsCountLabel = document.getElementById('spots-count-label');
const distanceSortIndicator = document.getElementById('distance-sort-indicator');

// Atlas Controls
const atlasSearchInput = document.getElementById('atlas-search-input');
const atlasTabActive = document.getElementById('atlas-tab-active');
const atlasTabAll = document.getElementById('atlas-tab-all');
const atlasActiveCountEl = document.getElementById('atlas-active-count');
const atlasAllCountEl = document.getElementById('atlas-all-count');
const atlasQuickStrip = document.getElementById('atlas-quick-strip');
const atlasRegionPills = document.querySelectorAll('.atlas-pill');
const atlasViewCompact = document.getElementById('atlas-view-compact');
const atlasViewCards = document.getElementById('atlas-view-cards');

// Read-Only Banner & Share Guide
const readonlyGuideBanner = document.getElementById('readonly-guide-banner');
const readonlyCityName = document.getElementById('readonly-city-name');
const btnShareGuide = document.getElementById('btn-share-guide');
const modalShare = document.getElementById('modal-share');
const shareUrlInput = document.getElementById('share-url-input');
const btnCopyShareUrl = document.getElementById('btn-copy-share-url');
const shareLinkToast = document.getElementById('share-link-toast');
const shareTextPreview = document.getElementById('share-text-preview');
const btnCopyShareText = document.getElementById('btn-copy-share-text');
const shareTextToast = document.getElementById('share-text-toast');

// View Mode and Photos
const viewModeVisual = document.getElementById('view-mode-visual');
const viewModeCompact = document.getElementById('view-mode-compact');
const spotPhotoUrlInput = document.getElementById('spot-photo-url');
const spotPhotoFileInput = document.getElementById('spot-photo-file');
const photoPreviewWrap = document.getElementById('photo-preview-wrap');
const photoPreviewImg = document.getElementById('photo-preview-img');
const btnRemovePhoto = document.getElementById('btn-remove-photo');
let currentViewMode = localStorage.getItem('flaneur_view_mode') || 'visual';

// Counts
const countAllEl = document.getElementById('count-all');
const countWishlistEl = document.getElementById('count-wishlist');
const countVisitedEl = document.getElementById('count-visited');

// Buttons
const btnNearMe = document.getElementById('btn-near-me');
const btnDayLoop = document.getElementById('btn-day-loop');
const btnImportKml = document.getElementById('btn-import-kml');
const btnAddSpot = document.getElementById('btn-add-spot');
const btnDeleteSpot = document.getElementById('btn-delete-spot');
const btnExportBackup = document.getElementById('btn-export-backup');
const btnManageCities = document.getElementById('btn-manage-cities');

// Modals & Drawers
const modalSpot = document.getElementById('modal-spot');
const modalKml = document.getElementById('modal-kml');
const modalLoop = document.getElementById('modal-loop');
const modalCities = document.getElementById('modal-cities');
const drawerExport = document.getElementById('drawer-export');
const exportCitySelect = document.getElementById('export-city-select');
const exportStatusPills = document.getElementById('export-status-pills');
const exportSpotsList = document.getElementById('export-spots-list');
const exportProgressLabel = document.getElementById('export-progress-label');
const exportProgressFill = document.getElementById('export-progress-fill');
const btnResetExportChecks = document.getElementById('btn-reset-export-checks');
const btnCloseExportDrawer = document.getElementById('btn-close-export-drawer');
const btnDoneExportDrawer = document.getElementById('btn-done-export-drawer');
const btnExportJsonDownload = document.getElementById('btn-export-json-download');
const exportCountWishlist = document.getElementById('export-count-wishlist');
const exportCountAll = document.getElementById('export-count-all');
const exportCountVisited = document.getElementById('export-count-visited');

// Forms & Inputs
const formSpot = document.getElementById('form-spot');
const spotIdInput = document.getElementById('spot-id');
const spotNameInput = document.getElementById('spot-name');
const spotCitySelect = document.getElementById('spot-city');
const spotNeighborhoodInput = document.getElementById('spot-neighborhood');
const spotCategorySelect = document.getElementById('spot-category');
const spotStatusSelect = document.getElementById('spot-status');
const spotLatInput = document.getElementById('spot-lat');
const spotLngInput = document.getElementById('spot-lng');
const spotHoursInput = document.getElementById('spot-hours');
const spotFavoriteCheckbox = document.getElementById('spot-favorite');
const spotNotesInput = document.getElementById('spot-notes');
const spotSearchAddr = document.getElementById('spot-search-addr');
const btnGeocodeSearch = document.getElementById('btn-geocode-search');
const geocodeStatus = document.getElementById('geocode-status');
const spotAutocompleteInput = document.getElementById('spot-autocomplete-input');
const autocompleteDropdown = document.getElementById('autocomplete-dropdown');
const autocompleteSpinner = document.getElementById('autocomplete-spinner');
const advancedCoordsDetails = document.getElementById('advanced-coords-details');

// KML Elements
const kmlDropzone = document.getElementById('kml-dropzone');
const kmlFileInput = document.getElementById('kml-file-input');
const kmlTargetCity = document.getElementById('kml-target-city');
const kmlPreview = document.getElementById('kml-preview');
const kmlPreviewCount = document.getElementById('kml-preview-count');
const kmlPreviewList = document.getElementById('kml-preview-list');
const btnConfirmKmlImport = document.getElementById('btn-confirm-kml-import');

// Loop Elements
const loopStartSpot = document.getElementById('loop-start-spot');
const loopMaxStops = document.getElementById('loop-max-stops');
const loopTotalDist = document.getElementById('loop-total-dist');
const loopTotalTime = document.getElementById('loop-total-time');
const loopStopCount = document.getElementById('loop-stop-count');
const loopTimeline = document.getElementById('loop-timeline');
const btnDrawLoopMap = document.getElementById('btn-draw-loop-map');
const btnLaunchNavLoop = document.getElementById('btn-launch-nav-loop');

// Mobile View Toggles
const appContainer = document.getElementById('app-container');
const mobileToggleList = document.getElementById('mobile-toggle-list');
const mobileToggleMap = document.getElementById('mobile-toggle-map');

/**
 * Initialization
 */
function init() {
  // Load stored data or default
  const storedCities = getStoredCities();
  let storedSpots = getStoredSpots();
  if (storedSpots && storedSpots.length > 0) {
    let spotsMigrated = false;
    const legacySpotCityMap = {
      'provence-pont-saint-benezet': 'Provence',
      'provence-collection-lambert': 'Provence',
      'provence-cafe-tulipe': 'Provence',
      'spot-1794432728252-63521': 'Provence',
      'spot-1794432728255-18062': 'Provence',
      'spot-1794432728258-41131': 'Provence',
      'spot-1794432728261-55366': 'Provence',
      'french-countryside-gordes': 'Provence',
      'spot-1794432728155-07260': 'Loire Valley',
      'spot-1794432728158-82508': 'Loire Valley',
      'spot-1794432728161-69906': 'Loire Valley',
      'spot-1794432728164-06986': 'Loire Valley',
      'loire-valley-boulangerie-bigot': 'Loire Valley',
      'loire-valley-villandry': 'Loire Valley',
      'french-countryside-chateau-amboise': 'Loire Valley',
      'spot-1794432728276-62974': 'Normandy',
      'spot-1794432728279-31993': 'Normandy',
      'spot-1794432728282-57507': 'Normandy',
      'normandy-hotel-baudy': 'Normandy',
      'normandy-mont-saint-michel': 'Normandy',
      'normandy-bayeux-museum': 'Normandy',
      'paris-le-moulin-de-la-galette': 'Normandy',
      'paris-palace-of-versailles': 'Versailles',
      'paris-petit-trianon': 'Versailles',
      'paris-airelles-versailles': 'Versailles',
      'tuscany-siena-cathedral': 'Tuscany',
      'tuscany-palazzo-pubblico-siena': 'Tuscany',
      'tuscany-guinigi-tower': 'Tuscany',
      'tuscany-mura-di-lucca': 'Tuscany',
      'italian-riviera-chiesa-san-giorgio': 'Italian Riviera',
      'italian-riviera-castello-brown': 'Italian Riviera',
      'italian-riviera-villa-durazzo': 'Italian Riviera'
    };

    storedSpots.forEach(s => {
      if (legacySpotCityMap[s.id] && s.city !== legacySpotCityMap[s.id]) {
        s.city = legacySpotCityMap[s.id];
        spotsMigrated = true;
      } else if (s.city) {
        const lc = s.city.toLowerCase();
        if (lc === 'french countryside' || lc === 'avignon') {
          s.city = 'Provence';
          spotsMigrated = true;
        } else if (lc === 'giverny') {
          s.city = 'Normandy';
          spotsMigrated = true;
        } else if (lc === 'italian countryside') {
          s.city = 'Tuscany';
          spotsMigrated = true;
        } else if (lc === 'costa mesa') {
          s.city = 'Orange County';
          spotsMigrated = true;
        }
      }
    });
    if (spotsMigrated) {
      saveStoredSpots(storedSpots);
    }
    spots = storedSpots;
  } else {
    // If local storage is empty, preload SAMPLE_SPOTS so the app is never empty while awaiting cloud sync
    spots = [...SAMPLE_SPOTS];
  }

  // Sanitize stored cities: remove deprecated regions and only keep cities that are in DEFAULT_CITIES or currently have spots
  const legacyForbiddenCities = new Set(['french countryside', 'italian countryside', 'avignon', 'giverny', 'costa mesa']);
  const validDefaultSet = new Set(DEFAULT_CITIES.map(c => c.toLowerCase()));
  const spotCitySet = new Set(spots.map(s => (s.city || '').toLowerCase()).filter(c => Boolean(c) && !legacyForbiddenCities.has(c)));
  cities = storedCities.filter(c => {
    const l = c.toLowerCase();
    if (legacyForbiddenCities.has(l)) return false;
    return validDefaultSet.has(l) || spotCitySet.has(l);
  });
  // Ensure all DEFAULT_CITIES are included
  DEFAULT_CITIES.forEach(c => {
    if (!cities.some(existing => existing.toLowerCase() === c.toLowerCase())) {
      cities.push(c);
    }
  });
  cities.sort((a, b) => a.localeCompare(b));
  saveStoredCities(cities);

  // Restore active city preference if available and valid in Field Guide
  let savedActiveCity = localStorage.getItem('flaneur_active_city');
  // Auto-migrate legacy 'Costa Mesa' selection to 'Orange County'
  if (savedActiveCity && savedActiveCity.toLowerCase() === 'costa mesa') {
    savedActiveCity = 'Orange County';
    localStorage.setItem('flaneur_active_city', 'Orange County');
  }
  // Auto-migrate legacy 'French Countryside', 'Avignon', 'Giverny' to specific regions
  if (savedActiveCity && ['french countryside', 'avignon'].includes(savedActiveCity.toLowerCase())) {
    savedActiveCity = 'Provence';
    localStorage.setItem('flaneur_active_city', 'Provence');
  }
  if (savedActiveCity && savedActiveCity.toLowerCase() === 'giverny') {
    savedActiveCity = 'Normandy';
    localStorage.setItem('flaneur_active_city', 'Normandy');
  }
  // Auto-migrate legacy 'Italian Countryside' to 'Tuscany'
  if (savedActiveCity && savedActiveCity.toLowerCase() === 'italian countryside') {
    savedActiveCity = 'Tuscany';
    localStorage.setItem('flaneur_active_city', 'Tuscany');
  }

  if (savedActiveCity && (savedActiveCity === 'all' || cities.some(c => c.toLowerCase() === savedActiveCity.toLowerCase()))) {
    activeCity = savedActiveCity;
  } else if (cities.some(c => c.toLowerCase() === 'orange county')) {
    activeCity = 'Orange County';
  } else if (spots.length > 0 && spots[0].city) {
    activeCity = spots[0].city;
  } else if (cities.length > 0) {
    activeCity = cities[0];
  } else {
    activeCity = 'Orange County';
  }

  // Check URL parameters for shareable read-only guide mode
  const urlParams = new URLSearchParams(window.location.search);
  const sharedCity = urlParams.get('guide') || urlParams.get('city') || urlParams.get('share');
  if (sharedCity && sharedCity !== '1' && sharedCity !== 'true') {
    const decoded = decodeURIComponent(sharedCity).trim();
    activeCity = decoded;
    isReadOnlyGuide = true;
  } else if (urlParams.get('share') === '1' && urlParams.get('city')) {
    const decoded = decodeURIComponent(urlParams.get('city')).trim();
    activeCity = decoded;
    isReadOnlyGuide = true;
  }

  if (isReadOnlyGuide) {
    document.body.classList.add('readonly-mode');
    if (readonlyGuideBanner && readonlyCityName) {
      readonlyGuideBanner.style.display = 'flex';
      readonlyCityName.textContent = activeCity === 'all' ? 'All Destinations' : activeCity;
    }
    const authBtn = document.getElementById('btn-auth');
    if (authBtn) authBtn.style.display = 'none';
  } else {
    initAuthControls();
  }

  // Populate category chips with SVGs
  renderCategoryChips();

  // Populate category selector in modal
  renderCategoryDropdown();

  // Populate city selectors & trigger label
  renderCityDropdowns();

  // Find center for initial city
  const citySpots = spots.filter(s => s.city && s.city.trim().toLowerCase() === activeCity.trim().toLowerCase());
  const initialCenter = citySpots.length > 0
    ? [citySpots[0].lat, citySpots[0].lng]
    : (KNOWN_CITY_COORDS[activeCity.toLowerCase()] || [33.6411, -117.9187]);

  // Initialize Map
  initMap('map', initialCenter, 13);
  centerCityOnMap(activeCity, spots);

  // Set Spot click handler from popup
  setOnSpotSelectListener((spot) => {
    if (!isReadOnlyGuide) {
      openEditSpotModal(spot);
    }
  });

/**
 * Smoothly scrolls a spot card into view within the sidebar feed without thrashing or scrolling the main window/page
 */
function scrollCardIntoFeed(targetCard) {
  if (!targetCard) return;
  const feed = document.getElementById('spot-feed');
  if (!feed) return;

  const feedRect = feed.getBoundingClientRect();
  const cardRect = targetCard.getBoundingClientRect();

  // If card is already comfortably inside the visible viewport of the feed, skip scroll
  if (cardRect.top >= feedRect.top + 20 && cardRect.bottom <= feedRect.bottom - 20) {
    return;
  }

  const relativeTop = cardRect.top - feedRect.top;
  const targetScrollTop = feed.scrollTop + relativeTop - 20;

  feed.scrollTo({
    top: Math.max(0, targetScrollTop),
    behavior: 'smooth'
  });
}

  // Set Spot marker click handler (when marker on map is clicked)
  setOnSpotSelectMarkerListener((spot) => {
    if (!spot) return;

    // 1. Check if spot exists in currentFilteredSpotsCache
    let targetIdx = currentFilteredSpotsCache.findIndex(s => s.id === spot.id);

    // If spot was filtered out by active city or category/status, clear filter to make it visible
    if (targetIdx === -1) {
      if (activeCity !== 'all') {
        activeCity = 'all';
        updateCityTriggerDisplay('all');
      }
      if (searchInput && searchInput.value.trim() !== '') {
        searchInput.value = '';
        if (searchClearBtn) searchClearBtn.style.display = 'none';
      }
      if (activeStatusFilter !== 'all') {
        activeStatusFilter = 'all';
        statusFilterButtons.forEach(b => b.classList.toggle('active', b.dataset.status === 'all'));
      }
      if (activeCategory !== 'all') {
        activeCategory = 'all';
        renderCategoryChips();
      }
      applyFiltersAndRender(false, spot.id);
      targetIdx = currentFilteredSpotsCache.findIndex(s => s.id === spot.id);
    } else if (targetIdx >= currentVisibleSpotsCount) {
      // Spot is in list but beyond current pagination window: expand visible cards to render it
      currentVisibleSpotsCount = Math.max(currentVisibleSpotsCount, Math.ceil((targetIdx + 1) / SPOTS_PAGE_SIZE) * SPOTS_PAGE_SIZE);
      renderSpotCards(currentFilteredSpotsCache, currentVisibleSpotsCount);

      const visibleCount = Math.min(currentVisibleSpotsCount, currentFilteredSpotsCache.length);
      if (visibleCount < currentFilteredSpotsCache.length) {
        spotsCountLabel.textContent = `Showing ${visibleCount} of ${currentFilteredSpotsCache.length} spots`;
      } else {
        const cityFiltered = activeCity === 'all'
          ? (spots || [])
          : (spots || []).filter(s => s.city && s.city.trim().toLowerCase() === activeCity.trim().toLowerCase());
        spotsCountLabel.textContent = `Showing ${currentFilteredSpotsCache.length} of ${cityFiltered.length} spots`;
      }
    }

    // Highlight active spot in list and scroll cleanly without thrashing the page
    document.querySelectorAll('.spot-card').forEach(c => c.classList.remove('active-spot'));
    const targetCard = document.querySelector(`.spot-card[data-id="${spot.id}"]`);
    if (targetCard) {
      targetCard.classList.add('active-spot');
      scrollCardIntoFeed(targetCard);
    }
  });

  // Set Spot unfocus handler (when popup is closed or user clicks map background)
  setOnSpotUnfocusListener(() => {
    document.querySelectorAll('.spot-card').forEach(c => c.classList.remove('active-spot'));
  });

  // Setup Event Listeners
  setupEventListeners();

  // Initial Render
  applyFiltersAndRender();

  // Ensure map layout is accurately calculated after initial viewport render
  invalidateMapSize(250);

  // Initialize Supabase Cloud Sync (Phone <-> Laptop)
  initCloudSync();
}

/**
 * Supabase Two-Way Cloud Sync Engine
 */
function updateSyncStatus(state, text) {
  const syncStatusEl = document.getElementById('sync-status');
  const syncTextEl = document.getElementById('sync-status-text');
  if (syncStatusEl) {
    syncStatusEl.className = 'sync-indicator ' + (state || '');
  }
  if (syncTextEl) {
    syncTextEl.textContent = text || 'synced';
  }
}

function updatePendingOrSyncedStatus(countText = 'synced') {
  const hasPending = getPendingSpotUpserts().size > 0 || getPendingSpotDeletes().size > 0;
  if (hasPending) {
    updateSyncStatus('offline', 'pending sync');
  } else {
    updateSyncStatus('synced', countText);
  }
}

async function syncSingleSpotToRemote(spot) {
  if (!spot) return false;
  markSpotPendingUpsert(spot.id);
  updateSyncStatus('syncing', 'syncing...');
  const ok = await upsertRemoteSpot(spot);
  if (ok) {
    clearSpotPendingUpsert(spot.id);
    updatePendingOrSyncedStatus('synced');
  } else {
    updateSyncStatus('offline', 'pending sync');
  }
  return ok;
}

async function deleteSingleSpotFromRemote(id) {
  markSpotPendingDelete(id);
  updateSyncStatus('syncing', 'syncing...');
  const ok = await deleteRemoteSpot(id);
  if (ok) {
    clearSpotPendingDelete(id);
    updatePendingOrSyncedStatus('synced');
  } else {
    updateSyncStatus('offline', 'pending sync');
  }
  return ok;
}

async function syncWithSupabase(manual = false) {
  updateSyncStatus('syncing', manual ? 'syncing...' : 'syncing...');

  try {
    // 0. Flush any pending local deletions before fetching remote state
    const pendingDeletes = getPendingSpotDeletes();
    for (const delId of pendingDeletes) {
      const deleted = await deleteRemoteSpot(delId);
      if (deleted) {
        clearSpotPendingDelete(delId);
      }
    }

    // 1. Fetch current remote spots from Supabase
    const remote = await fetchRemoteSpots();

    if (remote === null) {
      updateSyncStatus('offline', 'offline');
      if (manual) alert('Could not reach Supabase. Operating in local offline mode.');
      return;
    }

    const remainingDeletes = getPendingSpotDeletes();
    let mergedRemote = remote.filter(r => !remainingDeletes.has(String(r.id)));

    // 2. Push any pending local edits/additions and newly created local spots
    const pendingUpserts = getPendingSpotUpserts();
    const remoteMap = new Map(mergedRemote.map(r => [r.id, r]));
    const spotsToPush = spots.filter(s =>
      !remainingDeletes.has(String(s.id)) &&
      (pendingUpserts.has(String(s.id)) || (!remoteMap.has(s.id) && String(s.id).startsWith('spot-')))
    );

    if (spotsToPush.length > 0) {
      console.log(`Pushing ${spotsToPush.length} pending local spot(s) to Supabase...`);
      updateSyncStatus('syncing', `uploading ${spotsToPush.length}...`);
      const pushed = await pushSpotsToRemote(spotsToPush);
      if (pushed) {
        clearSpotPendingUpsert(spotsToPush.map(s => s.id));
      }

      // Preserve local pending edits over stale remote rows
      const pushMap = new Map(spotsToPush.map(s => [s.id, s]));
      mergedRemote = mergedRemote.map(r => pushMap.get(r.id) || r);
      spotsToPush.forEach(s => {
        if (!remoteMap.has(s.id)) {
          mergedRemote.push(s);
        }
      });
    }

    const prevActiveCity = activeCity;

    spots = mergedRemote;
    saveStoredSpots(spots);

    // 4. Synchronize cities strictly from dedicated field_guide_cities and spots
    const remoteCities = await fetchRemoteCities();
    const spotCityNames = [...new Set(spots.map(s => s.city).filter(Boolean))];

    const forbiddenLegacy = new Set(['french countryside', 'italian countryside', 'avignon', 'giverny', 'costa mesa']);
    let combinedCities = (Array.isArray(remoteCities) && remoteCities.length > 0)
      ? remoteCities.filter(c => !forbiddenLegacy.has(c.toLowerCase()))
      : [...DEFAULT_CITIES];

    // Ensure any city present in spots is represented
    const citySet = new Set(combinedCities.map(c => c.toLowerCase()));
    spotCityNames.forEach(c => {
      const lc = c.toLowerCase();
      if (!forbiddenLegacy.has(lc) && !citySet.has(lc)) {
        citySet.add(lc);
        combinedCities.push(c);
      }
    });

    // Ensure all DEFAULT_CITIES are included
    DEFAULT_CITIES.forEach(c => {
      const lc = c.toLowerCase();
      if (!forbiddenLegacy.has(lc) && !citySet.has(lc)) {
        citySet.add(lc);
        combinedCities.push(c);
      }
    });

    combinedCities.sort((a, b) => a.localeCompare(b));
    cities = combinedCities;
    saveStoredCities(cities);
    renderCityDropdowns();

    // If in read-only guide mode, keep the shared city and match its canonical casing
    if (isReadOnlyGuide) {
      const match = cities.find(c => c.toLowerCase() === activeCity.toLowerCase()) ||
                    (spots.find(s => s.city && s.city.toLowerCase() === activeCity.toLowerCase()) || {}).city;
      if (match) {
        activeCity = match;
      }
      if (readonlyCityName) {
        readonlyCityName.textContent = activeCity === 'all' ? 'All Destinations' : activeCity;
      }
    } else if (activeCity.toLowerCase() === 'costa mesa') {
      activeCity = 'Orange County';
      localStorage.setItem('flaneur_active_city', activeCity);
    } else if (['french countryside', 'avignon'].includes(activeCity.toLowerCase())) {
      activeCity = 'Provence';
      localStorage.setItem('flaneur_active_city', activeCity);
    } else if (activeCity.toLowerCase() === 'giverny') {
      activeCity = 'Normandy';
      localStorage.setItem('flaneur_active_city', activeCity);
    } else if (activeCity.toLowerCase() === 'italian countryside') {
      activeCity = 'Tuscany';
      localStorage.setItem('flaneur_active_city', activeCity);
    } else if (activeCity !== 'all' && !cities.some(c => c.toLowerCase() === activeCity.toLowerCase())) {
      // If activeCity is no longer in Field Guide's cities list, fallback safely to Orange County
      activeCity = cities.find(c => c.toLowerCase() === 'orange county') || cities[0] || 'Orange County';
      localStorage.setItem('flaneur_active_city', activeCity);
    }

    updateCityTriggerButton();

    if (activeCity !== prevActiveCity) {
      centerCityOnMap(activeCity, spots);
    }
    applyFiltersAndRender(false);
    renderCityManagerList();

    updatePendingOrSyncedStatus(`synced (${spots.length})`);

    if (manual) {
      alert(`Sync complete! ${spots.length} total spots synced across cloud and device.`);
    }
  } catch (err) {
    console.error('Supabase sync error:', err);
    updateSyncStatus('offline', 'offline');
    if (manual) alert('Sync error: ' + err.message);
  }
}

async function initCloudSync() {
  await syncWithSupabase(false);

  window.addEventListener('online', () => {
    syncWithSupabase(false);
  });

  // Realtime WebSocket listener for changes from other devices (e.g. phone <-> laptop)
  subscribeToRemoteChanges((payload) => {
    console.log('Realtime change from Supabase:', payload);
    const { eventType, new: newRow, old: oldRow } = payload;
    const pendingUpserts = getPendingSpotUpserts();
    const pendingDeletes = getPendingSpotDeletes();

    if (eventType === 'INSERT' || eventType === 'UPDATE') {
      if (pendingUpserts.has(String(newRow.id)) || pendingDeletes.has(String(newRow.id))) {
        return; // Preserve pending local change until cloud sync completes
      }
      updateSyncStatus('syncing', 'syncing...');
      const updated = mapRowToSpot(newRow);
      const idx = spots.findIndex(s => s.id === updated.id);
      if (idx !== -1) {
        spots[idx] = updated;
      } else {
        spots.unshift(updated);
      }
    } else if (eventType === 'DELETE') {
      if (pendingUpserts.has(String(oldRow.id))) {
        return; // Preserve pending local edit/addition
      }
      updateSyncStatus('syncing', 'syncing...');
      spots = spots.filter(s => s.id !== oldRow.id);
    }

    saveStoredSpots(spots);
    applyFiltersAndRender(false);
    setTimeout(() => updatePendingOrSyncedStatus(`synced (${spots.length})`), 400);
  });
}

/**
 * Setup Event Listeners
 */
function setupEventListeners() {
  // City Select Change
  citySelect.addEventListener('change', (e) => {
    setActiveCity(e.target.value);
  });

  // Search Input (debounced to avoid freeze while typing)
  searchInput.addEventListener('input', (e) => {
    clearTimeout(searchDebounceTimer);
    searchDebounceTimer = setTimeout(() => {
      searchQuery = e.target.value.trim().toLowerCase();
      applyFiltersAndRender(true);
    }, 120);
  });

  // Status Tabs
  statusTabs.forEach(tab => {
    tab.addEventListener('click', () => {
      statusTabs.forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      activeStatus = tab.dataset.status;
      applyFiltersAndRender();
    });
  });

  // Near Me Toggle
  btnNearMe.addEventListener('click', handleNearMeToggle);

  // Day Loop Button
  btnDayLoop.addEventListener('click', openDayLoopModal);

  // Import KML Button
  btnImportKml.addEventListener('click', () => openModal(modalKml));

  // Add Spot Button
  btnAddSpot.addEventListener('click', () => openAddSpotModal());

  // Delete Spot in Modal Button
  if (btnDeleteSpot) {
    btnDeleteSpot.addEventListener('click', () => {
      if (editingSpotId) {
        deleteSpot(editingSpotId);
      }
    });
  }

  // Sync Status Click Trigger
  const syncStatusEl = document.getElementById('sync-status');
  if (syncStatusEl) {
    syncStatusEl.addEventListener('click', () => {
      syncWithSupabase(true);
    });
  }

  // Export Drawer (Google Maps checklist + Backup JSON)
  if (btnExportBackup) {
    btnExportBackup.addEventListener('click', openExportDrawer);
  }
  initExportDrawerListeners();

  // Manage Cities & City Atlas
  if (btnManageCities) btnManageCities.addEventListener('click', openCityManagerModal);
  if (btnCityAtlasTrigger) btnCityAtlasTrigger.addEventListener('click', openCityManagerModal);

  // Atlas Controls
  if (atlasSearchInput) {
    atlasSearchInput.addEventListener('input', (e) => {
      atlasSearchQuery = e.target.value.toLowerCase().trim();
      renderCityManagerList();
    });
  }

  if (atlasTabActive && atlasTabAll) {
    atlasTabActive.addEventListener('click', () => {
      atlasActiveTab = 'active';
      atlasTabActive.classList.add('active');
      atlasTabAll.classList.remove('active');
      renderCityManagerList();
    });
    atlasTabAll.addEventListener('click', () => {
      atlasActiveTab = 'all';
      atlasTabAll.classList.add('active');
      atlasTabActive.classList.remove('active');
      renderCityManagerList();
    });
  }

  // Atlas View Mode Toggle (Luggage Tag Compact vs Cards)
  if (atlasViewCompact && atlasViewCards) {
    if (atlasViewMode === 'compact') {
      atlasViewCompact.classList.add('active');
      atlasViewCards.classList.remove('active');
    } else {
      atlasViewCards.classList.add('active');
      atlasViewCompact.classList.remove('active');
    }

    atlasViewCompact.addEventListener('click', () => {
      atlasViewMode = 'compact';
      localStorage.setItem('flaneur_atlas_view', 'compact');
      atlasViewCompact.classList.add('active');
      atlasViewCards.classList.remove('active');
      renderCityManagerList();
    });

    atlasViewCards.addEventListener('click', () => {
      atlasViewMode = 'cards';
      localStorage.setItem('flaneur_atlas_view', 'cards');
      atlasViewCards.classList.add('active');
      atlasViewCompact.classList.remove('active');
      renderCityManagerList();
    });
  }

  // Atlas Regional Macro Filter Pills
  if (atlasRegionPills && atlasRegionPills.length > 0) {
    atlasRegionPills.forEach(pill => {
      pill.addEventListener('click', () => {
        atlasActiveRegion = pill.getAttribute('data-region') || 'overview';
        atlasRegionPills.forEach(p => p.classList.toggle('active', p === pill));
        renderCityManagerList();
      });
    });
  }

  // Atlas Destination Type Filter Pills (All Types | Cities | Counties | Areas)
  const atlasTypePills = document.querySelectorAll('.atlas-type-pill');
  if (atlasTypePills && atlasTypePills.length > 0) {
    atlasTypePills.forEach(pill => {
      pill.addEventListener('click', () => {
        atlasActiveType = pill.getAttribute('data-type') || 'all';
        atlasTypePills.forEach(p => p.classList.toggle('active', p === pill));
        renderCityManagerList();
      });
    });
  }

  // Share Guide Actions
  if (btnShareGuide) {
    btnShareGuide.addEventListener('click', openShareGuideModal);
  }
  if (btnCopyShareUrl) {
    btnCopyShareUrl.addEventListener('click', () => {
      if (shareUrlInput) {
        shareUrlInput.select();
        navigator.clipboard.writeText(shareUrlInput.value).then(() => {
          if (shareLinkToast) {
            shareLinkToast.style.display = 'block';
            setTimeout(() => { if (shareLinkToast) shareLinkToast.style.display = 'none'; }, 3000);
          }
        }).catch(() => {
          document.execCommand('copy');
          if (shareLinkToast) {
            shareLinkToast.style.display = 'block';
            setTimeout(() => { if (shareLinkToast) shareLinkToast.style.display = 'none'; }, 3000);
          }
        });
      }
    });
  }
  if (btnCopyShareText) {
    btnCopyShareText.addEventListener('click', () => {
      if (shareTextPreview) {
        shareTextPreview.select();
        navigator.clipboard.writeText(shareTextPreview.value).then(() => {
          if (shareTextToast) {
            shareTextToast.style.display = 'block';
            setTimeout(() => { if (shareTextToast) shareTextToast.style.display = 'none'; }, 3000);
          }
        }).catch(() => {
          document.execCommand('copy');
          if (shareTextToast) {
            shareTextToast.style.display = 'block';
            setTimeout(() => { if (shareTextToast) shareTextToast.style.display = 'none'; }, 3000);
          }
        });
      }
    });
  }

  const newCityInput = document.getElementById('new-city-input');
  if (newCityInput) {
    newCityInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        handleAddNewCity();
      }
    });
  }

  // Modal Closers
  document.querySelectorAll('[data-close-modal]').forEach(btn => {
    btn.addEventListener('click', () => {
      const modalId = btn.getAttribute('data-close-modal');
      closeModal(document.getElementById(modalId));
    });
  });

  // Spot Form Submission
  formSpot.addEventListener('submit', handleSpotFormSubmit);

  // Geocoding Search via OpenStreetMap
  btnGeocodeSearch.addEventListener('click', handleGeocodeSearch);

  // Photon Autocomplete Events
  if (spotAutocompleteInput) {
    spotAutocompleteInput.addEventListener('input', handleAutocompleteInput);
    spotAutocompleteInput.addEventListener('keydown', (e) => {
      if (!currentAutocompleteResults.length || autocompleteDropdown.style.display === 'none') return;
      const items = autocompleteDropdown.querySelectorAll('.autocomplete-item');

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        selectedAutocompleteIndex = (selectedAutocompleteIndex + 1) % items.length;
        items.forEach((it, i) => it.classList.toggle('selected', i === selectedAutocompleteIndex));
        if (items[selectedAutocompleteIndex]) items[selectedAutocompleteIndex].scrollIntoView({ block: 'nearest' });
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        selectedAutocompleteIndex = (selectedAutocompleteIndex - 1 + items.length) % items.length;
        items.forEach((it, i) => it.classList.toggle('selected', i === selectedAutocompleteIndex));
        if (items[selectedAutocompleteIndex]) items[selectedAutocompleteIndex].scrollIntoView({ block: 'nearest' });
      } else if (e.key === 'Enter') {
        if (selectedAutocompleteIndex >= 0 && currentAutocompleteResults[selectedAutocompleteIndex]) {
          e.preventDefault();
          selectAutocompletePlace(currentAutocompleteResults[selectedAutocompleteIndex]);
        }
      } else if (e.key === 'Escape') {
        hideAutocompleteDropdown();
      }
    });
  }

  // Dismiss dropdown when clicking outside
  document.addEventListener('click', (e) => {
    if (autocompleteDropdown && !e.target.closest('#autocomplete-group')) {
      hideAutocompleteDropdown();
    }
  });

  // KML Dropzone & File Input
  kmlDropzone.addEventListener('click', () => kmlFileInput.click());
  kmlFileInput.addEventListener('change', handleKmlFileSelected);
  kmlDropzone.addEventListener('dragover', (e) => {
    e.preventDefault();
    kmlDropzone.classList.add('dragover');
  });
  kmlDropzone.addEventListener('dragleave', () => kmlDropzone.classList.remove('dragover'));
  kmlDropzone.addEventListener('drop', (e) => {
    e.preventDefault();
    kmlDropzone.classList.remove('dragover');
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      processKmlFile(e.dataTransfer.files[0]);
    }
  });
  btnConfirmKmlImport.addEventListener('click', handleConfirmKmlImport);

  // Loop Modal changes
  loopStartSpot.addEventListener('change', updateLoopPreview);
  loopMaxStops.addEventListener('change', updateLoopPreview);
  btnDrawLoopMap.addEventListener('click', () => {
    closeModal(modalLoop);
    executeDrawLoopOnMap();
  });

  // Add New City in Manager
  document.getElementById('btn-add-new-city').addEventListener('click', handleAddNewCity);

  // Prune Empty Cities in Manager
  const btnPruneEmpty = document.getElementById('btn-prune-empty-cities');
  if (btnPruneEmpty) {
    btnPruneEmpty.addEventListener('click', () => {
      const emptyCities = cities.filter(c => !spots.some(s => s.city.toLowerCase() === c.toLowerCase()));
      if (emptyCities.length === 0) {
        alert('All destinations currently have spots. No empty cities to prune.');
        return;
      }
      if (confirm(`Remove all ${emptyCities.length} empty destinations (with 0 spots) from your list?`)) {
        emptyCities.forEach(c => deleteRemoteCity(c));
        cities = cities.filter(c => spots.some(s => s.city.toLowerCase() === c.toLowerCase()));
        if (cities.length === 0) cities = ['Costa Mesa'];
        saveStoredCities(cities);
        if (!cities.some(c => c.toLowerCase() === activeCity.toLowerCase())) {
          setActiveCity(cities[0] || 'all');
        } else {
          renderCityDropdowns();
          renderCityManagerList();
          applyFiltersAndRender();
        }
      }
    });
  }

  // Mobile View Toggles
  mobileToggleList.addEventListener('click', () => {
    mobileToggleList.classList.add('active');
    mobileToggleMap.classList.remove('active');
    appContainer.classList.remove('show-map');
  });

  mobileToggleMap.addEventListener('click', () => {
    mobileToggleMap.classList.add('active');
    mobileToggleList.classList.remove('active');
    appContainer.classList.add('show-map');
    setTimeout(() => {
      invalidateMapSize();
      centerCityOnMap(activeCity, spots);
    }, 120);
  });

  // View Mode Switcher (Visual Step Photo Cards vs Compact List)
  if (viewModeVisual && viewModeCompact) {
    const setViewMode = (mode) => {
      currentViewMode = mode;
      localStorage.setItem('flaneur_view_mode', mode);
      if (mode === 'compact') {
        viewModeCompact.classList.add('active');
        viewModeVisual.classList.remove('active');
        spotsListContainer.classList.remove('visual-mode');
        spotsListContainer.classList.add('compact-mode');
      } else {
        viewModeVisual.classList.add('active');
        viewModeCompact.classList.remove('active');
        spotsListContainer.classList.remove('compact-mode');
        spotsListContainer.classList.add('visual-mode');
      }
    };

    setViewMode(currentViewMode);

    viewModeVisual.addEventListener('click', () => setViewMode('visual'));
    viewModeCompact.addEventListener('click', () => setViewMode('compact'));
  }

  // Spot Photo Input & Preview Listeners
  if (spotPhotoUrlInput) {
    spotPhotoUrlInput.addEventListener('input', () => {
      const val = spotPhotoUrlInput.value.trim();
      if (val) {
        photoPreviewImg.src = val;
        photoPreviewWrap.style.display = 'block';
      } else {
        photoPreviewWrap.style.display = 'none';
      }
    });
  }

  if (spotPhotoFileInput) {
    spotPhotoFileInput.addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (loadEvt) => {
        const dataUrl = loadEvt.target.result;
        spotPhotoUrlInput.value = dataUrl;
        photoPreviewImg.src = dataUrl;
        photoPreviewWrap.style.display = 'block';
      };
      reader.readAsDataURL(file);
    });
  }

  if (btnRemovePhoto) {
    btnRemovePhoto.addEventListener('click', () => {
      spotPhotoUrlInput.value = '';
      if (spotPhotoFileInput) spotPhotoFileInput.value = '';
      photoPreviewImg.src = '';
      photoPreviewWrap.style.display = 'none';
    });
  }
}

/**
 * Render Category Filter Chips with inline SVG icons
 */
function renderCategoryChips() {
  const container = document.getElementById('category-chips');
  if (!container) return;
  container.innerHTML = `
    <button class="chip ${activeCategory === 'all' ? 'active' : ''}" data-cat="all">all</button>
    ${CATEGORIES.map(c => `
      <button class="chip ${activeCategory === c.id ? 'active' : ''}" data-cat="${c.id}">
        ${c.iconSvg ? `<span class="chip-icon">${c.iconSvg}</span>` : ''}
        ${c.label}
      </button>
    `).join('')}
  `;

  container.querySelectorAll('.chip').forEach(chip => {
    chip.addEventListener('click', () => {
      container.querySelectorAll('.chip').forEach(c => c.classList.remove('active'));
      chip.classList.add('active');
      activeCategory = chip.dataset.cat;
      applyFiltersAndRender();
    });
  });
}

/**
 * Populate Category Dropdown inside modal
 */
function renderCategoryDropdown(selectedCategory = null) {
  if (!spotCategorySelect) return;
  const currentVal = selectedCategory || spotCategorySelect.value;
  spotCategorySelect.innerHTML = CATEGORIES.map(c => `
    <option value="${c.id}">${escapeHtml(c.label)}</option>
  `).join('');
  if (currentVal && CATEGORIES.some(c => c.id === currentVal)) {
    spotCategorySelect.value = currentVal;
  }
}

/**
 * Filter & Render Pipeline
 */
/**
 * Filter & Render Pipeline (with progressive loading to prevent freeze on All Destinations)
 */
function applyFiltersAndRender(resetPagination = true, targetSpotId = null) {
  // Update counts across active city
  const cityFiltered = spots.filter(s => {
    if (activeCity === 'all') return true;
    return s.city.toLowerCase() === activeCity.toLowerCase();
  });

  const countAll = cityFiltered.length;
  const countWishlist = cityFiltered.filter(s => s.status === 'wishlist').length;
  const countVisited = cityFiltered.filter(s => s.status === 'visited').length;

  countAllEl.textContent = countAll;
  countWishlistEl.textContent = countWishlist;
  countVisitedEl.textContent = countVisited;

  // Filter spots
  let filtered = cityFiltered.filter(s => {
    // Status filter
    if (activeStatus !== 'all' && s.status !== activeStatus) return false;
    // Category filter
    if (activeCategory !== 'all' && s.category !== activeCategory) return false;
    // Search query
    if (searchQuery) {
      const match = (s.name + ' ' + (s.neighborhood || '') + ' ' + (s.notes || '') + ' ' + (s.city || '')).toLowerCase();
      if (!match.includes(searchQuery)) return false;
    }
    return true;
  });

  // Deterministic sorting
  if (userCoords && isNearMeSorted) {
    filtered.sort((a, b) => a.distanceKm - b.distanceKm);
    distanceSortIndicator.style.display = 'inline';
  } else {
    distanceSortIndicator.style.display = 'none';
    filtered.sort((a, b) => {
      // Starred / Priority spots first
      if (a.favorite && !b.favorite) return -1;
      if (!a.favorite && b.favorite) return 1;
      // Then alphabetical by name
      return (a.name || '').localeCompare(b.name || '', undefined, { sensitivity: 'base' });
    });
  }

  currentFilteredSpotsCache = filtered;

  if (targetSpotId) {
    const targetIdx = filtered.findIndex(s => s.id === targetSpotId);
    if (targetIdx !== -1 && targetIdx >= currentVisibleSpotsCount) {
      currentVisibleSpotsCount = Math.ceil((targetIdx + 1) / SPOTS_PAGE_SIZE) * SPOTS_PAGE_SIZE;
    }
  } else if (resetPagination) {
    currentVisibleSpotsCount = SPOTS_PAGE_SIZE;
  }

  // Update spot count label
  const visibleCount = Math.min(currentVisibleSpotsCount, filtered.length);
  if (visibleCount < filtered.length) {
    spotsCountLabel.textContent = `Showing ${visibleCount} of ${filtered.length} spots`;
  } else {
    spotsCountLabel.textContent = `Showing ${filtered.length} of ${countAll} spots`;
  }

  // Render cards progressively
  renderSpotCards(filtered, currentVisibleSpotsCount);

  // Render on Map with progressive streaming & lazy popups
  renderMapSpots(filtered);
}

/**
 * Render Spot Cards in Feed (with progressive pagination to keep mobile main thread fast)
 */
function renderSpotCards(allSpots, maxVisibleCount = SPOTS_PAGE_SIZE) {
  if (allSpots.length === 0) {
    if (spotsIntersectionObserver) spotsIntersectionObserver.disconnect();
    spotsListContainer.innerHTML = `
      <div class="empty-spots-notice" style="text-align: center; padding: 40px 20px; color: var(--ink-muted);">
        <p style="font-family: var(--font-serif); font-size: 1.1rem; margin-bottom: 6px;">No spots found</p>
        <p style="font-size: 0.8rem;">Try clearing your filters or add a new spot using the button above.</p>
      </div>
    `;
    return;
  }

  const spotsToRender = allSpots.slice(0, maxVisibleCount);
  const remainingCount = allSpots.length - spotsToRender.length;

  // Remove empty-state notice if present
  const emptyNotice = spotsListContainer.querySelector('.empty-spots-notice');
  if (emptyNotice) emptyNotice.remove();

  // Index existing cards in DOM by their data-id
  const existingCards = new Map();
  spotsListContainer.querySelectorAll('.spot-card').forEach(card => {
    if (card.dataset.id) {
      existingCards.set(card.dataset.id, card);
    }
  });

  const nextIds = new Set(spotsToRender.map(s => s.id));

  // Remove cards that are no longer in spotsToRender
  existingCards.forEach((card, id) => {
    if (!nextIds.has(id)) {
      card.remove();
      existingCards.delete(id);
    }
  });

  // Reconcile and place cards in deterministic order without tearing down DOM layout
  spotsToRender.forEach((spot, idx) => {
    const cat = CATEGORY_MAP.get(spot.category) || { label: 'spot', code: '·', iconSvg: '' };
    const mapsUrl = generateGoogleMapsPlaceUrl(spot);
    const distBadge = spot.distanceKm !== undefined
      ? `<span class="badge badge-distance">${formatDistanceAndWalk(spot.distanceKm)}</span>`
      : '';

    const locationLabel = spot.neighborhood
      ? `${escapeHtml(spot.neighborhood)} · ${escapeHtml(spot.city)}`
      : escapeHtml(spot.city);

    // Fingerprint of all visual content to prevent unnecessary re-renders (including category)
    const fingerprint = `${spot.category || ''}|${spot.photoUrl || ''}|${spot.name}|${spot.notes || ''}|${spot.status}|${spot.favorite ? 1 : 0}|${locationLabel}|${spot.hours || ''}|${distBadge}`;

    let card = existingCards.get(spot.id);

    if (card && card.dataset.fingerprint === fingerprint) {
      // Content has not changed — ensure it is at the correct position in DOM without re-rendering
      const currentChild = spotsListContainer.children[idx];
      if (currentChild !== card) {
        spotsListContainer.insertBefore(card, currentChild || null);
      }
      return;
    }

    if (!card) {
      card = document.createElement('article');
      card.className = 'spot-card';
      card.dataset.id = spot.id;
    }

    card.dataset.fingerprint = fingerprint;

    const mediaHtml = spot.photoUrl ? `
      <div class="card-media">
        <img src="${escapeHtml(spot.photoUrl)}" alt="${escapeHtml(spot.name)}" class="card-photo" loading="lazy" referrerpolicy="no-referrer" onerror="this.parentElement.style.display='none';">
        <span class="card-media-cat-badge">
          ${cat.iconSvg ? `<span class="badge-icon">${cat.iconSvg}</span>` : ''}
          ${escapeHtml(cat.label.toLowerCase())}
        </span>
      </div>
    ` : '';

    card.innerHTML = `
      ${mediaHtml}
      <div class="card-content">
        <div class="card-top">
          <div class="card-title-group">
            <span class="card-neighborhood">${locationLabel}</span>
            <h2 class="card-name">${escapeHtml(spot.name.toLowerCase())}</h2>
          </div>
          <button type="button" class="card-fav-btn ${spot.favorite ? 'is-favorite' : ''}" title="Starred / Priority spot" aria-label="Starred / Priority spot">
            ${spot.favorite ? 'starred' : 'star'}
          </button>
        </div>

        ${spot.notes ? `<p class="card-notes">${escapeHtml(spot.notes)}</p>` : ''}

        <div class="card-badges">
          <span class="badge badge-category">
            ${cat.iconSvg ? `<span class="badge-icon" style="display:inline-flex; vertical-align:middle; margin-right:3px; width:10px; height:10px;">${cat.iconSvg}</span>` : ''}
            ${cat.label.toLowerCase()}
          </span>
          <span class="badge badge-status-${spot.status}">
            ${spot.status === 'visited' ? 'visited' : 'wishlist'}
          </span>
          ${distBadge}
          ${spot.hours ? `<span class="card-hours">· ${escapeHtml(spot.hours)}</span>` : ''}
        </div>

        <div class="card-footer">
          <div class="card-actions-left">
            ${!isReadOnlyGuide ? `
              <button type="button" class="btn-toggle-status" data-action="toggle-status">
                ${spot.status === 'visited' ? 'to wishlist' : 'mark visited'}
              </button>
              <button type="button" class="btn-toggle-status" data-action="edit">
                edit
              </button>
              <button type="button" class="btn-toggle-status btn-spot-delete" data-action="delete" title="Delete spot">
                delete
              </button>
            ` : ''}
          </div>
          <a href="${mapsUrl}" target="_blank" rel="noopener noreferrer" class="card-nav-link" title="View hours, reviews, and directions on Google Maps">
            view on maps ↗
          </a>
        </div>
      </div>
    `;

    // Click on card body to focus map
    card.onclick = (e) => {
      if (e.target.closest('button') || e.target.closest('a')) return;
      document.querySelectorAll('.spot-card').forEach(c => c.classList.remove('active-spot'));
      card.classList.add('active-spot');
      focusSpot(spot);

      // On mobile screens, automatically switch to map view when a card is selected
      if (window.innerWidth <= 820 && mobileToggleMap) {
        mobileToggleMap.click();
      }
    };

    // Toggle favorite (disabled in read-only mode)
    const favBtn = card.querySelector('.card-fav-btn');
    if (favBtn) {
      if (isReadOnlyGuide) {
        favBtn.style.pointerEvents = 'none';
        favBtn.style.cursor = 'default';
      } else {
        favBtn.onclick = (e) => {
          e.stopPropagation();
          toggleFavorite(spot.id);
        };
      }
    }

    if (!isReadOnlyGuide) {
      // Toggle Status button
      const toggleStatusBtn = card.querySelector('[data-action="toggle-status"]');
      if (toggleStatusBtn) {
        toggleStatusBtn.onclick = (e) => {
          e.stopPropagation();
          toggleSpotStatus(spot.id);
        };
      }

      // Edit button
      const editBtn = card.querySelector('[data-action="edit"]');
      if (editBtn) {
        editBtn.onclick = (e) => {
          e.stopPropagation();
          openEditSpotModal(spot);
        };
      }

      // Delete button
      const deleteBtn = card.querySelector('[data-action="delete"]');
      if (deleteBtn) {
        deleteBtn.onclick = (e) => {
          e.stopPropagation();
          deleteSpot(spot.id);
        };
      }
    }

    // Place at the correct position in DOM without tearing down already positioned siblings
    const currentChild = spotsListContainer.children[idx];
    if (currentChild !== card) {
      spotsListContainer.insertBefore(card, currentChild || null);
    }
  });

  // Remove existing loader or end indicator
  const existingLoader = spotsListContainer.querySelector('.spots-progressive-loader');
  if (existingLoader) existingLoader.remove();
  const existingEnd = spotsListContainer.querySelector('.spots-end-indicator');
  if (existingEnd) existingEnd.remove();

  if (remainingCount > 0) {
    const loaderEl = document.createElement('div');
    loaderEl.className = 'spots-progressive-loader';
    loaderEl.innerHTML = `
      <button type="button" class="btn-load-more" id="btn-load-more-spots">
        Load More Spots (${remainingCount} remaining) ↓
      </button>
      <span class="progressive-scroll-hint">or scroll down</span>
    `;
    spotsListContainer.appendChild(loaderEl);

    // Button click handler
    const btn = loaderEl.querySelector('#btn-load-more-spots');
    if (btn) {
      btn.addEventListener('click', () => {
        loadNextSpotsBatch();
      });
    }

    // IntersectionObserver for auto-loading as user reaches bottom
    setupProgressiveIntersectionObserver(loaderEl);
  } else if (allSpots.length > SPOTS_PAGE_SIZE) {
    const endEl = document.createElement('div');
    endEl.className = 'spots-end-indicator';
    endEl.textContent = `All ${allSpots.length} spots loaded · Archival Field Guide`;
    spotsListContainer.appendChild(endEl);
    if (spotsIntersectionObserver) spotsIntersectionObserver.disconnect();
  } else {
    if (spotsIntersectionObserver) spotsIntersectionObserver.disconnect();
  }
}

/**
 * Loads next batch of spots smoothly
 */
function loadNextSpotsBatch() {
  if (currentVisibleSpotsCount >= currentFilteredSpotsCache.length) return;
  currentVisibleSpotsCount += SPOTS_PAGE_SIZE;
  applyFiltersAndRender(false);
}

/**
 * Sets up IntersectionObserver for seamless infinite scrolling
 */
function setupProgressiveIntersectionObserver(sentinelEl) {
  if (spotsIntersectionObserver) {
    spotsIntersectionObserver.disconnect();
  }
  if (!window.IntersectionObserver) return;

  spotsIntersectionObserver = new IntersectionObserver((entries) => {
    if (entries[0] && entries[0].isIntersecting) {
      loadNextSpotsBatch();
    }
  }, {
    rootMargin: '300px'
  });

  spotsIntersectionObserver.observe(sentinelEl);
}

/**
 * Toggle Spot Status (Wishlist <-> Visited)
 */
function toggleSpotStatus(id) {
  const target = spots.find(s => s.id === id);
  if (!target) return;

  const feed = document.getElementById('spot-feed') || document.querySelector('.spot-feed');
  const savedScrollTop = feed ? feed.scrollTop : 0;

  target.status = target.status === 'visited' ? 'wishlist' : 'visited';
  if (target.status === 'visited' && !target.visitDate) {
    target.visitDate = new Date().toISOString().slice(0, 10);
  }
  saveStoredSpots(spots);
  applyFiltersAndRender(false, id);

  if (feed) {
    feed.scrollTop = savedScrollTop;
  }

  syncSingleSpotToRemote(target);
}

/**
 * Toggle Favorite
 */
function toggleFavorite(id) {
  const target = spots.find(s => s.id === id);
  if (!target) return;

  const feed = document.getElementById('spot-feed') || document.querySelector('.spot-feed');
  const savedScrollTop = feed ? feed.scrollTop : 0;

  target.favorite = !target.favorite;
  saveStoredSpots(spots);
  applyFiltersAndRender(false, id);

  if (feed) {
    feed.scrollTop = savedScrollTop;
  }

  syncSingleSpotToRemote(target);
}

/**
 * Remove / Delete Spot
 */
function deleteSpot(id) {
  const target = spots.find(s => s.id === id);
  if (!target) return;
  const ok = window.confirm(`Remove "${target.name.toLowerCase()}" from your guide?`);
  if (!ok) return;

  const feed = document.getElementById('spot-feed') || document.querySelector('.spot-feed');
  const savedScrollTop = feed ? feed.scrollTop : 0;

  // Find adjacent spot in DOM before removing so the feed stays right on that spot
  const targetCard = spotsListContainer ? spotsListContainer.querySelector(`.spot-card[data-id="${id}"]`) : null;
  let anchorId = null;
  if (targetCard) {
    const neighbor = (targetCard.nextElementSibling && targetCard.nextElementSibling.classList.contains('spot-card'))
      ? targetCard.nextElementSibling
      : (targetCard.previousElementSibling && targetCard.previousElementSibling.classList.contains('spot-card'))
        ? targetCard.previousElementSibling
        : null;
    if (neighbor) {
      anchorId = neighbor.dataset.id;
    }
  }

  // Prevent activeElement removal from forcing a container scroll jump to top
  if (document.activeElement && typeof document.activeElement.blur === 'function') {
    document.activeElement.blur();
  }

  spots = spots.filter(s => s.id !== id);
  saveStoredSpots(spots);

  if (editingSpotId === id) {
    closeModal(modalSpot);
    editingSpotId = null;
  }

  applyFiltersAndRender(false, anchorId);

  // Restore scroll position
  if (feed) {
    feed.scrollTop = savedScrollTop;
  }
  if (anchorId) {
    const anchorCard = spotsListContainer ? spotsListContainer.querySelector(`.spot-card[data-id="${anchorId}"]`) : null;
    if (anchorCard) {
      scrollCardIntoFeed(anchorCard);
    }
  }

  deleteSingleSpotFromRemote(id);
}

/**
 * Handle Near Me (Geolocation)
 */
function handleNearMeToggle() {
  if (!navigator.geolocation) {
    alert('Geolocation is not supported by your browser.');
    return;
  }

  if (isNearMeSorted) {
    // Turn off
    isNearMeSorted = false;
    btnNearMe.classList.remove('btn-active');
    btnNearMe.textContent = 'near me';
    applyFiltersAndRender();
    return;
  }

  btnNearMe.textContent = 'locating...';

  navigator.geolocation.getCurrentPosition(
    (pos) => {
      userCoords = {
        lat: pos.coords.latitude,
        lng: pos.coords.longitude
      };
      isNearMeSorted = true;
      btnNearMe.classList.add('btn-active');
      btnNearMe.textContent = 'near me · active';
      setUserLocation(userCoords.lat, userCoords.lng);
      applyFiltersAndRender();
    },
    (err) => {
      btnNearMe.textContent = 'near me';
      alert('Could not retrieve your location: ' + err.message);
    },
    { enableHighAccuracy: true, timeout: 8000 }
  );
}

/**
 * Open Add Spot Modal
 */
function openAddSpotModal() {
  editingSpotId = null;
  document.getElementById('modal-spot-title').textContent = 'Add New Spot';
  formSpot.reset();
  renderCategoryDropdown();
  spotIdInput.value = '';
  spotCitySelect.value = activeCity !== 'all' ? activeCity : (cities[0] || 'Tokyo');
  geocodeStatus.textContent = 'Or tap on the map to drop coordinates automatically.';
  if (spotPhotoUrlInput) spotPhotoUrlInput.value = '';
  if (spotPhotoFileInput) spotPhotoFileInput.value = '';
  if (photoPreviewImg) photoPreviewImg.src = '';
  if (photoPreviewWrap) photoPreviewWrap.style.display = 'none';
  if (btnDeleteSpot) btnDeleteSpot.style.display = 'none';
  if (spotAutocompleteInput) spotAutocompleteInput.value = '';
  const autocompleteGroup = document.getElementById('autocomplete-group');
  if (autocompleteGroup) autocompleteGroup.style.display = 'block';
  hideAutocompleteDropdown();
  if (advancedCoordsDetails) advancedCoordsDetails.open = false;
  openModal(modalSpot);
  setTimeout(() => {
    if (spotAutocompleteInput) spotAutocompleteInput.focus();
  }, 120);
}

function openAddSpotModalWithCoords(lat, lng) {
  openAddSpotModal();
  spotLatInput.value = lat.toFixed(6);
  spotLngInput.value = lng.toFixed(6);
  geocodeStatus.textContent = `Coordinates set from map: [${lat.toFixed(4)}, ${lng.toFixed(4)}]`;
  reverseGeocodeCoords(lat, lng);
}

function openEditSpotModal(spot) {
  if (spot) normalizeSpotCategory(spot);
  editingSpotId = spot.id;
  document.getElementById('modal-spot-title').textContent = 'Edit Spot';
  renderCategoryDropdown(spot.category);
  spotIdInput.value = spot.id;
  spotNameInput.value = spot.name;
  spotCitySelect.value = spot.city;
  spotNeighborhoodInput.value = spot.neighborhood || '';
  spotCategorySelect.value = spot.category;
  spotStatusSelect.value = spot.status;
  spotLatInput.value = spot.lat;
  spotLngInput.value = spot.lng;
  spotHoursInput.value = spot.hours || '';
  spotFavoriteCheckbox.checked = !!spot.favorite;
  spotNotesInput.value = spot.notes || '';
  const autocompleteGroup = document.getElementById('autocomplete-group');
  if (autocompleteGroup) autocompleteGroup.style.display = 'none';
  hideAutocompleteDropdown();
  if (advancedCoordsDetails) advancedCoordsDetails.open = true;
  if (spotPhotoUrlInput) spotPhotoUrlInput.value = spot.photoUrl || '';
  if (spotPhotoFileInput) spotPhotoFileInput.value = '';
  if (spot.photoUrl) {
    if (photoPreviewImg) photoPreviewImg.src = spot.photoUrl;
    if (photoPreviewWrap) photoPreviewWrap.style.display = 'block';
  } else {
    if (photoPreviewWrap) photoPreviewWrap.style.display = 'none';
  }
  geocodeStatus.textContent = 'Coordinates pre-filled.';
  if (btnDeleteSpot) btnDeleteSpot.style.display = 'inline-flex';
  openModal(modalSpot);
}

/**
 * Handle Spot Form Submit
 */
function handleSpotFormSubmit(e) {
  e.preventDefault();

  const name = spotNameInput.value.trim();
  const city = spotCitySelect.value;
  const neighborhood = spotNeighborhoodInput.value.trim();
  const category = spotCategorySelect.value;
  const status = spotStatusSelect.value;
  const lat = parseFloat(spotLatInput.value);
  const lng = parseFloat(spotLngInput.value);
  const hours = spotHoursInput.value.trim();
  const favorite = spotFavoriteCheckbox.checked;
  const notes = spotNotesInput.value.trim();
  const photoUrl = spotPhotoUrlInput ? spotPhotoUrlInput.value.trim() : '';

  if (!name || isNaN(lat) || isNaN(lng)) {
    alert('Please provide a valid spot name and coordinates.');
    return;
  }

  const isEditing = !!editingSpotId;
  const targetId = editingSpotId;

  if (editingSpotId) {
    const idx = spots.findIndex(s => s.id === editingSpotId);
    if (idx !== -1) {
      spots[idx] = {
        ...spots[idx],
        name,
        city,
        neighborhood,
        category,
        status,
        lat,
        lng,
        hours,
        favorite,
        notes,
        photoUrl
      };
    }
  } else {
    const newSpot = {
      id: 'spot-' + Date.now(),
      name,
      city,
      neighborhood,
      category,
      status,
      lat,
      lng,
      hours,
      favorite,
      notes,
      photoUrl,
      visitDate: status === 'visited' ? new Date().toISOString().slice(0, 10) : ''
    };
    spots.unshift(newSpot);
  }

  const spotToSync = isEditing ? spots.find(s => s.id === targetId) : spots[0];
  saveStoredSpots(spots);
  if (spotToSync) {
    syncSingleSpotToRemote(spotToSync);
  }
  closeModal(modalSpot);

  // If new spot was added to a different city than currently viewing, switch to that city
  if (city && activeCity !== 'all' && activeCity.toLowerCase() !== city.toLowerCase()) {
    setActiveCity(city);
  } else if (!isEditing) {
    centerCityOnMap(activeCity, spots);
    applyFiltersAndRender(true);
  } else {
    // When editing an existing spot, stay on the spot!
    const feed = document.getElementById('spot-feed') || document.querySelector('.spot-feed');
    const savedScrollTop = feed ? feed.scrollTop : 0;

    // If active category filter is currently active and the spot's category was changed,
    // reset active category to 'all' so the edited spot remains visible in the feed
    if (activeCategory !== 'all' && activeCategory !== category) {
      activeCategory = 'all';
      renderCategoryChips();
    }

    applyFiltersAndRender(false, targetId);

    if (feed) {
      feed.scrollTop = savedScrollTop;
    }

    const editedCard = spotsListContainer ? spotsListContainer.querySelector(`.spot-card[data-id="${targetId}"]`) : null;
    if (editedCard) {
      scrollCardIntoFeed(editedCard);
      editedCard.classList.add('spot-card-updated');
      setTimeout(() => editedCard.classList.remove('spot-card-updated'), 1500);
    }
  }
}

/**
 * Photon Live Search-As-You-Type Autocomplete & Link Extractor
 */
let autocompleteTimer = null;
let currentAutocompleteResults = [];
let selectedAutocompleteIndex = -1;

function getCurrentCityBias() {
  const currentCitySpots = spots.filter(s => s.city.toLowerCase() === activeCity.toLowerCase());
  if (currentCitySpots.length > 0) {
    return { lat: currentCitySpots[0].lat, lng: currentCitySpots[0].lng };
  }
  return userCoords || null;
}

async function handleAutocompleteInput(e) {
  const val = e.target.value.trim();

  // 1. Check if user pasted a Google Maps URL
  const parsedUrl = parseGoogleMapsUrl(val);
  if (parsedUrl) {
    if (parsedUrl.name) spotNameInput.value = parsedUrl.name;
    spotLatInput.value = parsedUrl.lat.toFixed(6);
    spotLngInput.value = parsedUrl.lng.toFixed(6);
    geocodeStatus.textContent = `Coordinates extracted from Google Maps link: [${parsedUrl.lat.toFixed(4)}, ${parsedUrl.lng.toFixed(4)}]`;
    
    // Auto-reverse geocode the coordinates to get city and neighborhood
    reverseGeocodeCoords(parsedUrl.lat, parsedUrl.lng);
    hideAutocompleteDropdown();
    return;
  }

  // 2. Clear debounce timer
  clearTimeout(autocompleteTimer);
  if (val.length < 2) {
    hideAutocompleteDropdown();
    return;
  }

  autocompleteTimer = setTimeout(async () => {
    if (autocompleteSpinner) autocompleteSpinner.style.display = 'inline-block';
    const bias = getCurrentCityBias();
    const results = await searchPhotonPlaces(val, bias);
    if (autocompleteSpinner) autocompleteSpinner.style.display = 'none';

    renderAutocompleteDropdown(results);
  }, 200);
}

function renderAutocompleteDropdown(results) {
  if (!autocompleteDropdown) return;
  currentAutocompleteResults = results || [];
  selectedAutocompleteIndex = -1;

  if (currentAutocompleteResults.length === 0) {
    autocompleteDropdown.innerHTML = '<div style="padding: 0.65rem 0.85rem; font-family: var(--font-mono); font-size: 11px; color: var(--ink-secondary);">No places found. Continue typing or tap map to drop coordinates.</div>';
    autocompleteDropdown.style.display = 'block';
    return;
  }

  const CATEGORY_LABEL_MAP = {
    matcha_coffee: 'coffee & matcha',
    pastry_bakery: 'pastry & bakery',
    food_dining: 'food & dining',
    brunch_lunch: 'food & dining',
    wine_small_plates: 'wine & small plates',
    food_wine: 'wine & small plates',
    cocktails_nightlife: 'cocktails & nightlife',
    bars_nightlife: 'cocktails & nightlife',
    hotels_stays: 'hotels & stays',
    shops_retail: 'shops & retail',
    museums_art: 'museums & art',
    concerts_music: 'concerts & music',
    ceramics_craft: 'ceramics & craft',
    books: 'books',
    theater_cinema: 'theater & cinema',
    books_cinema: 'books',
    parks_nature: 'parks & nature',
    surf_movement: 'surf & movement',
    other: 'place'
  };

  autocompleteDropdown.innerHTML = currentAutocompleteResults.map((r, idx) => `
    <div class="autocomplete-item" data-index="${idx}">
      <div class="autocomplete-name-row">
        <span class="autocomplete-item-name">${escapeHtml(r.name)}</span>
        <span class="autocomplete-item-badge">${CATEGORY_LABEL_MAP[r.category] || r.osmType}</span>
      </div>
      <div class="autocomplete-item-addr">${escapeHtml(r.formattedAddress || r.city || '')}</div>
    </div>
  `).join('');

  autocompleteDropdown.style.display = 'block';

  // Attach click events
  autocompleteDropdown.querySelectorAll('.autocomplete-item').forEach(el => {
    el.addEventListener('click', () => {
      const idx = parseInt(el.getAttribute('data-index'), 10);
      if (!isNaN(idx) && currentAutocompleteResults[idx]) {
        selectAutocompletePlace(currentAutocompleteResults[idx]);
      }
    });
  });
}

function selectAutocompletePlace(place) {
  spotNameInput.value = place.name;
  spotLatInput.value = place.lat.toFixed(6);
  spotLngInput.value = place.lng.toFixed(6);

  if (place.neighborhood) {
    spotNeighborhoodInput.value = place.neighborhood;
  }

  if (place.category && place.category !== 'other') {
    spotCategorySelect.value = place.category;
  }

  // Handle City matching or adding
  if (place.city) {
    let matchedCity = cities.find(c => c.toLowerCase() === place.city.toLowerCase());
    if (!matchedCity) {
      cities.push(place.city);
      saveStoredCities(cities);
      renderCityDropdowns();
      matchedCity = place.city;
    }
    spotCitySelect.value = matchedCity;
  }

  geocodeStatus.textContent = `Location set: ${place.formattedAddress || place.name}`;
  spotAutocompleteInput.value = place.name;
  hideAutocompleteDropdown();
}

function hideAutocompleteDropdown() {
  if (autocompleteDropdown) autocompleteDropdown.style.display = 'none';
  if (autocompleteSpinner) autocompleteSpinner.style.display = 'none';
}

async function reverseGeocodeCoords(lat, lng) {
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`;
    const res = await fetch(url, { headers: { 'User-Agent': 'ArchivalFieldGuide/1.0' } });
    const data = await res.json();
    if (data && data.address) {
      const a = data.address;
      const hood = a.suburb || a.neighbourhood || a.district || a.road || '';
      const c = a.city || a.town || a.municipality || a.county || '';
      if (hood && !spotNeighborhoodInput.value) spotNeighborhoodInput.value = hood;
      if (c && !spotCitySelect.value) {
        let matchedCity = cities.find(ct => ct.toLowerCase() === c.toLowerCase());
        if (!matchedCity) {
          cities.push(c);
          saveStoredCities(cities);
          renderCityDropdowns();
          matchedCity = c;
        }
        spotCitySelect.value = matchedCity;
      }
    }
  } catch (e) {
    console.warn('Reverse geocoding failed:', e);
  }
}

/**
 * Free Nominatim Geocoding
 */
async function handleGeocodeSearch() {
  const query = spotSearchAddr.value.trim();
  if (!query) return;

  geocodeStatus.textContent = 'Searching OpenStreetMap...';

  try {
    const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=1`;
    const res = await fetch(url, { headers: { 'User-Agent': 'ArchivalFieldGuide/1.0' } });
    const data = await res.json();

    if (data && data.length > 0) {
      const match = data[0];
      spotLatInput.value = parseFloat(match.lat).toFixed(6);
      spotLngInput.value = parseFloat(match.lon).toFixed(6);
      geocodeStatus.textContent = `Found: ${match.display_name.slice(0, 50)}...`;
    } else {
      geocodeStatus.textContent = 'No results found. Try adding city name or tap directly on the map.';
    }
  } catch (err) {
    geocodeStatus.textContent = 'Lookup failed (network). You can tap on the map to set coordinates.';
  }
}

/**
 * KML File Processing
 */
function handleKmlFileSelected(e) {
  if (e.target.files && e.target.files.length > 0) {
    processKmlFile(e.target.files[0]);
  }
}

function processKmlFile(file) {
  const reader = new FileReader();
  reader.onload = (e) => {
    try {
      const content = e.target.result;
      const targetCity = kmlTargetCity.value;

      // Check if file is a JSON backup
      if (file.name.toLowerCase().endsWith('.json')) {
        const parsed = JSON.parse(content);
        if (parsed.spots && Array.isArray(parsed.spots)) {
          pendingKmlSpots = parsed.spots;
          if (parsed.cities && Array.isArray(parsed.cities)) {
            parsed.cities.forEach(c => {
              if (!cities.some(ci => ci.toLowerCase() === c.toLowerCase())) {
                cities.push(c);
              }
            });
            saveStoredCities(cities);
            renderCityDropdowns();
          }
          kmlPreview.style.display = 'block';
          kmlPreviewCount.textContent = `Found ${pendingKmlSpots.length} spots in backup:`;
          kmlPreviewList.innerHTML = pendingKmlSpots.slice(0, 8).map(s => `<div>• ${escapeHtml(s.name)} (${s.category || 'spot'})</div>`).join('');
          if (pendingKmlSpots.length > 8) {
            kmlPreviewList.innerHTML += `<div style="font-style: italic; margin-top: 4px;">...and ${pendingKmlSpots.length - 8} more</div>`;
          }
          btnConfirmKmlImport.disabled = false;
          return;
        }
      }

      pendingKmlSpots = parseKML(content, targetCity);

      if (pendingKmlSpots.length === 0) {
        alert('No placemarks found in this KML file.');
        return;
      }

      kmlPreview.style.display = 'block';
      kmlPreviewCount.textContent = `Found ${pendingKmlSpots.length} spots in file:`;
      kmlPreviewList.innerHTML = pendingKmlSpots.slice(0, 8).map(s => `<div>• ${escapeHtml(s.name)} (${s.category})</div>`).join('');
      if (pendingKmlSpots.length > 8) {
        kmlPreviewList.innerHTML += `<div style="font-style: italic; margin-top: 4px;">...and ${pendingKmlSpots.length - 8} more</div>`;
      }
      btnConfirmKmlImport.disabled = false;
    } catch (err) {
      alert('Error reading KML file: ' + err.message);
    }
  };
  reader.readAsText(file);
}

function handleConfirmKmlImport() {
  if (pendingKmlSpots.length === 0) return;

  const targetCity = kmlTargetCity.value;
  const count = pendingKmlSpots.length;
  const toImport = pendingKmlSpots.map(s => ({ ...s, city: targetCity }));

  spots = [...toImport, ...spots];
  saveStoredSpots(spots);

  // Sync imported spots to Supabase via batch push
  const importedIds = toImport.map(s => s.id);
  markSpotPendingUpsert(importedIds);
  updateSyncStatus('syncing', `uploading ${count}...`);
  pushSpotsToRemote(toImport).then((ok) => {
    if (ok) {
      clearSpotPendingUpsert(importedIds);
      updatePendingOrSyncedStatus(`synced (${spots.length})`);
    } else {
      updateSyncStatus('offline', 'pending sync');
    }
  }).catch(err => {
    console.warn('Batch upload failed:', err);
    updateSyncStatus('offline', 'pending sync');
  });

  // Ensure target city is in stored cities list
  const storedCities = getStoredCities();
  if (!storedCities.some(c => c.toLowerCase() === targetCity.toLowerCase())) {
    storedCities.push(targetCity);
    saveStoredCities(storedCities);
    cities = storedCities;
    renderCityDropdowns();
  }

  // Switch to this city
  activeCity = targetCity;
  citySelect.value = targetCity;

  closeModal(modalKml);
  pendingKmlSpots = [];
  kmlPreview.style.display = 'none';
  btnConfirmKmlImport.disabled = true;

  applyFiltersAndRender();
  alert(`Successfully imported ${count} spots into ${targetCity}! Syncing to Supabase cloud.`);
}

/**
 * Day Loop Planner
 */
function openDayLoopModal() {
  const currentCitySpots = spots.filter(s => s.city.toLowerCase() === activeCity.toLowerCase());
  if (currentCitySpots.length < 2) {
    alert(`You need at least 2 spots in ${activeCity} to sequence a day loop.`);
    return;
  }

  // Populate start spot dropdown
  loopStartSpot.innerHTML = currentCitySpots.map(s => `
    <option value="${s.id}">${escapeHtml(s.name)} (${s.neighborhood || s.category})</option>
  `).join('');

  updateLoopPreview();
  openModal(modalLoop);
}

function updateLoopPreview() {
  const currentCitySpots = spots.filter(s => s.city.toLowerCase() === activeCity.toLowerCase());
  const startId = loopStartSpot.value;
  const maxStops = parseInt(loopMaxStops.value, 10);

  // Take subset of spots around start spot
  const sequenced = sequenceDayLoop(currentCitySpots, startId).slice(0, maxStops);
  const stats = calculateLoopStats(sequenced);

  loopTotalDist.textContent = `${stats.totalDistanceKm.toFixed(1)} km`;
  loopTotalTime.textContent = `${stats.totalMinutes} min`;
  loopStopCount.textContent = sequenced.length;

  loopTimeline.innerHTML = sequenced.map((spot, idx) => {
    const cat = CATEGORY_MAP.get(spot.category) || { label: 'Spot', code: '·' };
    const legInfo = idx < sequenced.length - 1 && stats.legs[idx]
      ? `<div style="font-family: var(--font-mono); font-size: 0.7rem; color: var(--text-muted); padding: 4px 0 4px 34px;">
           ↓ ${stats.legs[idx].minutes} min walk (${(stats.legs[idx].distanceKm * 1000).toFixed(0)} m)
         </div>`
      : '';

    return `
      <div class="loop-step-card">
        <div class="loop-step-number">${idx + 1}</div>
        <div class="loop-step-info">
          <div class="loop-step-name">${escapeHtml(spot.name)}</div>
          <div class="loop-step-meta">${cat.label} · ${escapeHtml(spot.neighborhood || spot.city)} · ${spot.hours || 'Hours flexible'}</div>
        </div>
      </div>
      ${legInfo}
    `;
  }).join('');

  // Update navigation button link
  const navUrl = generateMultiWaypointUrl(sequenced);
  btnLaunchNavLoop.href = navUrl;
}

function executeDrawLoopOnMap() {
  const currentCitySpots = spots.filter(s => s.city.toLowerCase() === activeCity.toLowerCase());
  const startId = loopStartSpot.value;
  const maxStops = parseInt(loopMaxStops.value, 10);
  const sequenced = sequenceDayLoop(currentCitySpots, startId).slice(0, maxStops);

  drawLoopPolyline(sequenced);

  // Switch to map view on mobile if needed
  if (window.innerWidth <= 820) {
    mobileToggleMap.click();
  }
}

/**
 * City Management & City Atlas (Concept 2: Typographic Cards Grid)
 */
function setActiveCity(cityName) {
  activeCity = cityName;
  localStorage.setItem('flaneur_active_city', cityName);
  if (citySelect) citySelect.value = cityName;
  updateCityTriggerButton();
  clearLoopPolyline();
  centerCityOnMap(activeCity, spots);
  applyFiltersAndRender();
}

function updateCityTriggerButton() {
  const triggerCode = document.getElementById('active-city-code');
  const triggerName = document.getElementById('active-city-name');
  const triggerCount = document.getElementById('active-city-count');
  if (!triggerName) return;

  if (activeCity === 'all') {
    if (triggerCode) triggerCode.textContent = 'ALL';
    triggerName.textContent = 'All Destinations';
    if (triggerCount) triggerCount.textContent = `${spots.length} spots`;
  } else {
    const meta = getCityMeta(activeCity);
    if (triggerCode) triggerCode.textContent = meta.code;
    triggerName.textContent = activeCity;
    const citySpotsCount = spots.filter(s => s.city.toLowerCase() === activeCity.toLowerCase()).length;
    if (triggerCount) triggerCount.textContent = `${citySpotsCount} ${citySpotsCount === 1 ? 'spot' : 'spots'}`;
  }
}

function renderCityDropdowns() {
  // Main city selector (kept in DOM for script compat)
  if (citySelect) {
    citySelect.innerHTML = `
      <option value="all">All Destinations</option>
      ${cities.map(c => {
        const meta = getCityMeta(c);
        const typeNote = meta.type !== 'city' ? ` (${meta.typeLabel})` : '';
        return `<option value="${c}" ${c.toLowerCase() === activeCity.toLowerCase() ? 'selected' : ''}>${c}${typeNote}</option>`;
      }).join('')}
    `;
  }

  // Update trigger button
  updateCityTriggerButton();

  // Spot modal destination select
  spotCitySelect.innerHTML = cities.map(c => {
    const meta = getCityMeta(c);
    const typeNote = meta.type !== 'city' ? ` (${meta.typeLabel})` : '';
    return `<option value="${c}">${c}${typeNote}</option>`;
  }).join('');

  // KML target destination select
  kmlTargetCity.innerHTML = cities.map(c => {
    const meta = getCityMeta(c);
    const typeNote = meta.type !== 'city' ? ` (${meta.typeLabel})` : '';
    return `<option value="${c}">${c}${typeNote}</option>`;
  }).join('');
}

function openCityManagerModal() {
  atlasSearchQuery = '';
  if (atlasSearchInput) atlasSearchInput.value = '';
  atlasActiveRegion = 'overview';
  renderCityManagerList();
  openModal(modalCities);
  if (window.innerWidth > 768 && atlasSearchInput) {
    setTimeout(() => {
      atlasSearchInput.focus();
    }, 100);
  }
}

function renderCityManagerList() {
  const listEl = document.getElementById('cities-list-manage');
  if (!listEl) return;

  // Build city statistics
  const cityStats = cities.map(cityName => {
    const citySpots = spots.filter(s => s.city.toLowerCase() === cityName.toLowerCase());
    const visitedCount = citySpots.filter(s => s.status === 'visited').length;
    const meta = getCityMeta(cityName);
    const division = getDestinationDivision(cityName, meta);
    return {
      name: cityName,
      code: meta.code,
      country: meta.country,
      division: division,
      region: getCityRegion(cityName),
      type: meta.type || 'city',
      typeLabel: meta.typeLabel || 'City',
      totalSpots: citySpots.length,
      visitedCount: visitedCount,
      visitedPercent: citySpots.length > 0 ? Math.round((visitedCount / citySpots.length) * 100) : 0,
      isActive: activeCity.toLowerCase() === cityName.toLowerCase()
    };
  });

  // Calculate tab badge counts
  const activeCitiesCount = cityStats.filter(c => c.totalSpots > 0 || c.isActive).length;
  if (atlasActiveCountEl) atlasActiveCountEl.textContent = activeCitiesCount;
  if (atlasAllCountEl) atlasAllCountEl.textContent = cities.length;

  // Determine if we should show regional overview or destination list
  const isOverview = (atlasActiveRegion === 'overview' && !atlasSearchQuery);

  // Sync Regional Pills UI
  if (atlasRegionPills && atlasRegionPills.length > 0) {
    atlasRegionPills.forEach(p => {
      p.classList.toggle('active', p.getAttribute('data-region') === atlasActiveRegion);
    });
  }

  // Toggle auxiliary controls visibility
  const typePillsWrap = document.getElementById('atlas-type-pills');
  const subToolbarWrap = document.querySelector('.atlas-sub-toolbar');
  const footerHintEl = document.querySelector('.atlas-footer-hint');

  if (typePillsWrap) {
    typePillsWrap.style.display = isOverview ? 'none' : 'flex';
  }
  if (subToolbarWrap) {
    subToolbarWrap.style.display = isOverview ? 'none' : 'flex';
  }
  if (footerHintEl) {
    footerHintEl.textContent = isOverview
      ? 'Select a region above to explore its destinations, or search directly.'
      : 'Tap any destination to switch guide & center map.';
  }

  // --- Regional Overview View ---
  if (isOverview) {
    listEl.classList.remove('compact-view');
    listEl.classList.add('overview-view');

    // Render cards for each defined region
    const regionCardsHtml = REGION_DEFINITIONS.map(reg => {
      const regionCities = cityStats.filter(c => c.region === reg.id);
      const totalSpots = regionCities.reduce((sum, c) => sum + c.totalSpots, 0);
      const visitedCount = regionCities.reduce((sum, c) => sum + c.visitedCount, 0);
      const visitedPercent = totalSpots > 0 ? Math.round((visitedCount / totalSpots) * 100) : 0;
      const hasActive = regionCities.some(c => c.isActive);
      const activeCityInRegion = regionCities.find(c => c.isActive);

      // Sort previews: active first, then most spots
      const sortedPreviews = [...regionCities].sort((a, b) => {
        if (a.isActive) return -1;
        if (b.isActive) return 1;
        return b.totalSpots - a.totalSpots;
      });
      const previewCities = sortedPreviews.slice(0, 6);
      const remainingCount = sortedPreviews.length - previewCities.length;

      return `
        <div class="atlas-region-card ${hasActive ? 'has-active' : ''}" data-open-region="${reg.id}">
          <div class="atlas-region-card-header">
            <span class="atlas-region-code-badge">[ ${reg.code} ]</span>
            ${hasActive ? `<span class="atlas-active-badge">CURRENT: ${escapeHtml(activeCityInRegion.name.toUpperCase())}</span>` : ''}
          </div>
          <div class="atlas-region-card-body">
            <h3 class="atlas-region-card-title">${reg.name}</h3>
            <div class="atlas-region-card-desc">${reg.description}</div>
            <div class="atlas-region-preview-tags">
              ${previewCities.map(c => `
                <span class="atlas-region-preview-tag ${c.isActive ? 'is-active-city' : ''}">
                  ${escapeHtml(c.name)}${c.totalSpots > 0 ? ` (${c.totalSpots})` : ''}
                </span>
              `).join('')}
              ${remainingCount > 0 ? `<span class="atlas-region-preview-tag" style="opacity: 0.7;">+${remainingCount} more</span>` : ''}
            </div>
          </div>
          <div class="atlas-region-card-footer">
            <div class="atlas-region-stats">
              <strong>${regionCities.length}</strong> destinations · <strong>${totalSpots}</strong> spots · ${visitedPercent}% visited
            </div>
            <span class="atlas-region-cta">Explore Region →</span>
          </div>
        </div>
      `;
    }).join('');

    // Global All Destinations Overview Card
    const totalGlobalSpots = spots.length;
    const totalGlobalVisited = spots.filter(s => s.status === 'visited').length;
    const globalPercent = totalGlobalSpots > 0 ? Math.round((totalGlobalVisited / totalGlobalSpots) * 100) : 0;
    const globalCardHtml = `
      <div class="atlas-region-card ${activeCity === 'all' ? 'has-active' : ''}" data-open-region="all">
        <div class="atlas-region-card-header">
          <span class="atlas-region-code-badge">[ ALL ]</span>
          ${activeCity === 'all' ? '<span class="atlas-active-badge">CURRENT: GLOBAL</span>' : ''}
        </div>
        <div class="atlas-region-card-body">
          <h3 class="atlas-region-card-title">All Destinations</h3>
          <div class="atlas-region-card-desc">Browse complete archival index of all world destinations</div>
          <div class="atlas-region-preview-tags">
            <span class="atlas-region-preview-tag">Worldwide</span>
            <span class="atlas-region-preview-tag">${cities.length} Curated Guides</span>
            <span class="atlas-region-preview-tag">${spots.length} Total Spots</span>
          </div>
        </div>
        <div class="atlas-region-card-footer">
          <div class="atlas-region-stats">
            <strong>${cities.length}</strong> destinations · <strong>${spots.length}</strong> spots · ${globalPercent}% visited
          </div>
          <span class="atlas-region-cta">View All Destinations →</span>
        </div>
      </div>
    `;

    listEl.innerHTML = regionCardsHtml + globalCardHtml;

    // Attach click listeners to region cards
    listEl.querySelectorAll('[data-open-region]').forEach(card => {
      card.addEventListener('click', () => {
        const targetRegion = card.getAttribute('data-open-region');
        atlasActiveRegion = targetRegion;
        renderCityManagerList();
      });
    });

    return;
  }

  // --- Destination Drill-down View (or Search Results View) ---
  listEl.classList.remove('overview-view');
  listEl.classList.toggle('compact-view', atlasViewMode === 'compact');

  // Filter by tab
  let displayCities = cityStats;
  if (atlasActiveTab === 'active' && !atlasSearchQuery) {
    displayCities = displayCities.filter(c => c.totalSpots > 0 || c.isActive);
  }

  // Filter by region macro tab
  if (atlasActiveRegion !== 'all' && atlasActiveRegion !== 'overview') {
    displayCities = displayCities.filter(c => c.region === atlasActiveRegion);
  }

  // Filter by destination type (all | city | county | area)
  if (atlasActiveType !== 'all') {
    displayCities = displayCities.filter(c => c.type === atlasActiveType);
  }

  // Filter by search query
  if (atlasSearchQuery) {
    displayCities = displayCities.filter(c => {
      return (
        c.name.toLowerCase().includes(atlasSearchQuery) ||
        c.country.toLowerCase().includes(atlasSearchQuery) ||
        c.division.toLowerCase().includes(atlasSearchQuery) ||
        c.code.toLowerCase().includes(atlasSearchQuery) ||
        c.typeLabel.toLowerCase().includes(atlasSearchQuery) ||
        c.region.toLowerCase().includes(atlasSearchQuery)
      );
    });
  }

  // Breadcrumb bar HTML (when viewing a specific region or all without search)
  let breadcrumbHtml = '';
  if (!atlasSearchQuery) {
    const currentRegionDef = REGION_DEFINITIONS.find(r => r.id === atlasActiveRegion);
    const regionName = currentRegionDef ? currentRegionDef.name : (atlasActiveRegion === 'all' ? 'All Destinations' : atlasActiveRegion);
    const regionSpotsTotal = displayCities.reduce((sum, c) => sum + c.totalSpots, 0);

    breadcrumbHtml = `
      <div class="atlas-region-breadcrumb-bar">
        <button type="button" class="atlas-back-btn" data-back-to-overview>
          ← All Regions
        </button>
        <div class="atlas-breadcrumb-title">
          <strong>${escapeHtml(regionName)}</strong> · ${displayCities.length} ${displayCities.length === 1 ? 'Destination' : 'Destinations'} · ${regionSpotsTotal} Spots
        </div>
      </div>
    `;
  }

  if (displayCities.length === 0) {
    listEl.innerHTML = `
      ${breadcrumbHtml}
      <div style="grid-column: 1 / -1; padding: 2.5rem 1rem; text-align: center; color: var(--ink-secondary); font-family: var(--font-mono); font-size: 13px;">
        No destinations found matching your filters.
        <div style="margin-top: 8px; color: var(--ink-muted);">Try selecting another category, clearing your search, or returning to regions overview.</div>
        <div style="margin-top: 14px;">
          <button type="button" class="atlas-back-btn" data-back-to-overview>← Back to Regions Overview</button>
        </div>
      </div>
    `;
    listEl.querySelectorAll('[data-back-to-overview]').forEach(btn => {
      btn.addEventListener('click', () => {
        atlasActiveRegion = 'overview';
        renderCityManagerList();
      });
    });
    return;
  }

  // Group displayCities by division (Country for non-US / international, State for US)
  const divisionMap = new Map();
  displayCities.forEach(city => {
    const divName = city.division || city.country || 'Other Destinations';
    if (!divisionMap.has(divName)) {
      divisionMap.set(divName, []);
    }
    divisionMap.get(divName).push(city);
  });

  // Sort divisions: division containing active city comes first, then alphabetical
  const sortedDivisions = Array.from(divisionMap.keys()).sort((a, b) => {
    const aHasActive = divisionMap.get(a).some(c => c.isActive);
    const bHasActive = divisionMap.get(b).some(c => c.isActive);
    if (aHasActive && !bHasActive) return -1;
    if (!aHasActive && bHasActive) return 1;
    return a.localeCompare(b);
  });

  // Inside each division: active city first, then by spots count descending, then alphabetical
  sortedDivisions.forEach(divName => {
    divisionMap.get(divName).sort((a, b) => {
      if (a.isActive) return -1;
      if (b.isActive) return 1;
      if (b.totalSpots !== a.totalSpots) return b.totalSpots - a.totalSpots;
      return a.name.localeCompare(b.name);
    });
  });

  if (atlasViewMode === 'compact') {
    // Luggage Tag Compact Grid grouped by Country / State division
    listEl.innerHTML = `
      ${breadcrumbHtml}

      ${(!atlasSearchQuery && atlasActiveRegion === 'all' && atlasActiveType === 'all') ? `
        <div class="atlas-division-header">
          <div class="atlas-division-title-group">
            <span class="atlas-division-name">Global Archive</span>
            ${activeCity === 'all' ? '<span class="atlas-division-badge">CURRENT</span>' : ''}
          </div>
          <div class="atlas-division-meta">
            Worldwide · ${spots.length} spots
          </div>
        </div>
        <div class="atlas-luggage-tag ${activeCity === 'all' ? 'active' : ''}" data-select-city="all">
          <div class="tag-code-block">
            <span class="tag-code-text">ALL</span>
            <span class="tag-type-pill tag-type-city">GLOBAL</span>
          </div>
          <div class="tag-body-block">
            <div class="tag-city-title">All Destinations</div>
            <div class="tag-country-subtitle">Global Field Guide</div>
          </div>
          <div class="tag-badge-block">
            <span class="tag-count-pill">${spots.length} spots</span>
          </div>
        </div>
      ` : ''}

      ${sortedDivisions.map(divName => {
        const divCities = divisionMap.get(divName);
        const totalDivSpots = divCities.reduce((sum, c) => sum + c.totalSpots, 0);
        const hasActiveCity = divCities.some(c => c.isActive);
        return `
          <div class="atlas-division-header">
            <div class="atlas-division-title-group">
              <span class="atlas-division-name">${escapeHtml(divName)}</span>
              ${hasActiveCity ? '<span class="atlas-division-badge">CURRENT</span>' : ''}
            </div>
            <div class="atlas-division-meta">
              ${divCities.length} ${divCities.length === 1 ? 'destination' : 'destinations'} · ${totalDivSpots} ${totalDivSpots === 1 ? 'spot' : 'spots'}
            </div>
          </div>
          ${divCities.map(c => `
            <div class="atlas-luggage-tag ${c.isActive ? 'active' : ''} ${c.totalSpots === 0 ? 'empty-city' : ''}" data-select-city="${escapeHtml(c.name)}">
              <div class="tag-code-block">
                <span class="tag-code-text">${c.code}</span>
                <span class="tag-type-pill tag-type-${c.type}">${c.type.toUpperCase()}</span>
              </div>
              <div class="tag-body-block">
                <div class="tag-city-title">${escapeHtml(c.name)}</div>
                <div class="tag-country-subtitle">${escapeHtml(c.country)} · ${escapeHtml(c.typeLabel)}${atlasSearchQuery ? ` · ${c.region.toUpperCase()}` : ''}</div>
              </div>
              <div class="tag-badge-block">
                <span class="tag-count-pill">${c.totalSpots} ${c.totalSpots === 1 ? 'spot' : 'spots'}</span>
              </div>
              ${(!c.isActive || displayCities.length > 1) && !isReadOnlyGuide ? `
                <button type="button" class="atlas-btn-remove" data-delete-city="${escapeHtml(c.name)}" data-spot-count="${c.totalSpots}" title="Remove ${c.typeLabel.toLowerCase()}">×</button>
              ` : ''}
            </div>
          `).join('')}
        `;
      }).join('')}
    `;
  } else {
    // Detailed Cards View grouped by Country / State division
    listEl.innerHTML = `
      ${breadcrumbHtml}

      <!-- "All Destinations" Card -->
      ${(!atlasSearchQuery && atlasActiveRegion === 'all' && atlasActiveType === 'all') ? `
        <div class="atlas-division-header">
          <div class="atlas-division-title-group">
            <span class="atlas-division-name">Global Archive</span>
            ${activeCity === 'all' ? '<span class="atlas-division-badge">CURRENT</span>' : ''}
          </div>
          <div class="atlas-division-meta">
            Worldwide · ${spots.length} spots
          </div>
        </div>
        <div class="atlas-card ${activeCity === 'all' ? 'active' : ''}" data-select-city="all">
          <div class="atlas-card-header">
            <div class="atlas-code-type-wrap">
              <span class="atlas-card-code">[ ALL ]</span>
              <span class="tag-type-pill tag-type-city">GLOBAL</span>
            </div>
            ${activeCity === 'all' ? '<span class="atlas-active-badge">ACTIVE</span>' : ''}
          </div>
          <div class="atlas-card-body">
            <h3 class="atlas-card-title">All Destinations</h3>
            <span class="atlas-card-country">Global Field Guide</span>
          </div>
          <div class="atlas-card-footer">
            <div class="atlas-card-stats">
              <span class="atlas-spot-count"><strong>${spots.length}</strong> spots</span>
              <span class="atlas-visited-count">${spots.filter(s => s.status === 'visited').length} visited</span>
            </div>
            <div class="atlas-progress-bar">
              <div class="atlas-progress-fill" style="width: ${spots.length > 0 ? Math.round((spots.filter(s => s.status === 'visited').length / spots.length) * 100) : 0}%"></div>
            </div>
          </div>
        </div>
      ` : ''}

      ${sortedDivisions.map(divName => {
        const divCities = divisionMap.get(divName);
        const totalDivSpots = divCities.reduce((sum, c) => sum + c.totalSpots, 0);
        const hasActiveCity = divCities.some(c => c.isActive);
        return `
          <div class="atlas-division-header">
            <div class="atlas-division-title-group">
              <span class="atlas-division-name">${escapeHtml(divName)}</span>
              ${hasActiveCity ? '<span class="atlas-division-badge">CURRENT</span>' : ''}
            </div>
            <div class="atlas-division-meta">
              ${divCities.length} ${divCities.length === 1 ? 'destination' : 'destinations'} · ${totalDivSpots} ${totalDivSpots === 1 ? 'spot' : 'spots'}
            </div>
          </div>
          ${divCities.map(c => `
            <div class="atlas-card ${c.isActive ? 'active' : ''} ${c.totalSpots === 0 ? 'empty-city' : ''}" data-select-city="${escapeHtml(c.name)}">
              <div class="atlas-card-header">
                <div class="atlas-code-type-wrap">
                  <span class="atlas-card-code">[ ${c.code} ]</span>
                  <span class="tag-type-pill tag-type-${c.type}">${c.type.toUpperCase()}</span>
                </div>
                <div class="atlas-card-badges">
                  ${c.isActive ? '<span class="atlas-active-badge">ACTIVE</span>' : ''}
                  ${(!c.isActive || displayCities.length > 1) && !isReadOnlyGuide ? `
                    <button type="button" class="atlas-btn-remove" data-delete-city="${escapeHtml(c.name)}" data-spot-count="${c.totalSpots}" title="${c.totalSpots > 0 ? `Delete ${c.typeLabel.toLowerCase()} and its ${c.totalSpots} spots` : `Remove ${c.typeLabel.toLowerCase()}`}">×</button>
                  ` : ''}
                </div>
              </div>
              <div class="atlas-card-body">
                <h3 class="atlas-card-title">${escapeHtml(c.name)}</h3>
                <span class="atlas-card-country">${escapeHtml(c.country)} · ${escapeHtml(c.typeLabel)}${atlasSearchQuery ? ` · ${c.region.toUpperCase()}` : ''}</span>
              </div>
              <div class="atlas-card-footer">
                ${c.totalSpots > 0 ? `
                  <div class="atlas-card-stats">
                    <span class="atlas-spot-count"><strong>${c.totalSpots}</strong> ${c.totalSpots === 1 ? 'spot' : 'spots'}</span>
                    <span class="atlas-visited-count">${c.visitedCount} visited</span>
                  </div>
                  <div class="atlas-progress-bar">
                    <div class="atlas-progress-fill" style="width: ${c.visitedPercent}%"></div>
                  </div>
                ` : `
                  <span class="atlas-empty-label">0 spots · wishlist index</span>
                `}
              </div>
            </div>
          `).join('')}
        `;
      }).join('')}
    `;
  }

  // Attach back to overview handlers
  listEl.querySelectorAll('[data-back-to-overview]').forEach(btn => {
    btn.addEventListener('click', () => {
      atlasActiveRegion = 'overview';
      renderCityManagerList();
    });
  });

  // Attach card click handlers to select destination
  listEl.querySelectorAll('[data-select-city]').forEach(card => {
    card.addEventListener('click', (e) => {
      if (e.target.closest('[data-delete-city]')) return;
      const targetCity = card.getAttribute('data-select-city');
      setActiveCity(targetCity);
      closeModal(modalCities);
    });
  });

  // Attach remove city handlers
  listEl.querySelectorAll('[data-delete-city]').forEach(btn => {
    btn.addEventListener('click', async (e) => {
      e.stopPropagation();
      const cityToRemove = btn.getAttribute('data-delete-city');
      const spotCount = parseInt(btn.getAttribute('data-spot-count') || '0', 10);
      const confirmMsg = spotCount > 0
        ? `Delete ${cityToRemove} and all ${spotCount} spots inside it?`
        : `Remove ${cityToRemove} from destinations list?`;

      if (confirm(confirmMsg)) {
        if (spotCount > 0) {
          const spotsToDelete = spots.filter(s => s.city.toLowerCase() === cityToRemove.toLowerCase());
          for (const s of spotsToDelete) {
            deleteSingleSpotFromRemote(s.id);
          }
          spots = spots.filter(s => s.city.toLowerCase() !== cityToRemove.toLowerCase());
          saveStoredSpots(spots);
        }
        cities = cities.filter(c => c.toLowerCase() !== cityToRemove.toLowerCase());
        saveStoredCities(cities);
        deleteRemoteCity(cityToRemove);
        if (activeCity.toLowerCase() === cityToRemove.toLowerCase()) {
          setActiveCity(cities[0] || 'all');
        } else {
          renderCityDropdowns();
          renderCityManagerList();
          applyFiltersAndRender();
        }
      }
    });
  });
}

function openShareGuideModal() {
  const shareCity = activeCity === 'all' ? 'All Destinations' : activeCity;
  const origin = window.location.origin + window.location.pathname;
  const shareParam = activeCity === 'all' ? 'all' : encodeURIComponent(activeCity);
  const shareUrl = `${origin}?guide=${shareParam}`;

  if (shareUrlInput) {
    shareUrlInput.value = shareUrl;
  }

  const meta = getCityMeta(activeCity);
  const typeDescriptor = activeCity === 'all' ? '' : ` (${meta.typeLabel} Itinerary)`;

  const modalTitle = document.getElementById('modal-share-title');
  if (modalTitle) {
    modalTitle.textContent = `Share ${shareCity} ${meta.typeLabel || 'Field'} Guide`;
  }

  // Generate formatted text itinerary
  const citySpots = activeCity === 'all'
    ? spots
    : spots.filter(s => s.city.toLowerCase() === activeCity.toLowerCase());

  let textSummary = `ARCHIVAL FIELD GUIDE — ${shareCity.toUpperCase()}${typeDescriptor.toUpperCase()}\n`;
  textSummary += `${citySpots.length} Curated Spots · View Online: ${shareUrl}\n\n`;

  // Group spots by category
  const grouped = new Map();
  citySpots.forEach(s => {
    const cat = CATEGORY_MAP.get(s.category) || { label: 'spot' };
    const label = cat.label.toUpperCase();
    if (!grouped.has(label)) grouped.set(label, []);
    grouped.get(label).push(s);
  });

  grouped.forEach((groupSpots, catTitle) => {
    textSummary += `[ ${catTitle} ]\n`;
    groupSpots.forEach(s => {
      textSummary += `• ${s.name}`;
      if (s.neighborhood) textSummary += ` — ${s.neighborhood}`;
      textSummary += `\n`;
      if (s.notes) textSummary += `  Notes: ${s.notes}\n`;
      if (s.hours) textSummary += `  Hours: ${s.hours}\n`;
      textSummary += `  Google Maps: ${generateGoogleMapsPlaceUrl(s)}\n\n`;
    });
  });

  if (shareTextPreview) {
    shareTextPreview.value = textSummary.trim();
  }

  if (shareLinkToast) shareLinkToast.style.display = 'none';
  if (shareTextToast) shareTextToast.style.display = 'none';

  openModal(modalShare);
}

function handleAddNewCity() {
  const input = document.getElementById('new-city-input');
  const typeSelect = document.getElementById('new-city-type');
  const newCity = input.value.trim();
  if (!newCity) return;

  const chosenType = typeSelect ? typeSelect.value : 'auto';
  if (chosenType && chosenType !== 'auto') {
    saveDestinationType(newCity, chosenType);
  }

  if (!cities.some(c => c.toLowerCase() === newCity.toLowerCase())) {
    cities.push(newCity);
    cities.sort((a, b) => a.localeCompare(b));
    saveStoredCities(cities);
    upsertRemoteCity(newCity);
    renderCityDropdowns();
    renderCityManagerList();
    input.value = '';
    // Automatically switch to the newly created destination
    setActiveCity(newCity);
    closeModal(modalCities);
  } else {
    setActiveCity(newCity);
    closeModal(modalCities);
  }
}

/**
 * Supabase Auth Controls for Cloud Sync
 */
function refreshAuthUI(session) {
  const btnAuth = document.getElementById('btn-auth');
  const signedInInfo = document.getElementById('auth-signed-in-info');
  const userEmailEl = document.getElementById('auth-user-email');
  const credFields = document.getElementById('auth-credentials-fields');
  const submitBtn = document.getElementById('btn-auth-submit');
  const signOutBtn = document.getElementById('btn-auth-signout');
  const modalTitle = document.getElementById('modal-auth-title');

  const isSignedIn = Boolean(session && session.user);
  if (btnAuth) {
    btnAuth.textContent = isSignedIn ? 'account' : 'sign in';
    btnAuth.title = isSignedIn
      ? `Signed in as ${session.user.email || 'owner'}`
      : 'Sign in to sync edits to cloud';
  }
  if (signedInInfo) signedInInfo.style.display = isSignedIn ? 'block' : 'none';
  if (userEmailEl && isSignedIn) userEmailEl.textContent = session.user.email || 'Authenticated';
  if (credFields) credFields.style.display = isSignedIn ? 'none' : 'block';
  if (submitBtn) submitBtn.style.display = isSignedIn ? 'none' : 'inline-flex';
  if (signOutBtn) signOutBtn.style.display = isSignedIn ? 'inline-flex' : 'none';
  if (modalTitle) modalTitle.textContent = isSignedIn ? 'Cloud Sync Account' : 'Sign In to Sync';
}

function initAuthControls() {
  const btnAuth = document.getElementById('btn-auth');
  const modalAuth = document.getElementById('modal-auth');
  const authForm = document.getElementById('auth-form');
  const authEmail = document.getElementById('auth-email');
  const authPassword = document.getElementById('auth-password');
  const authError = document.getElementById('auth-error-msg');
  const btnSignOut = document.getElementById('btn-auth-signout');

  if (!btnAuth || !modalAuth) return;

  getAuthSession().then(refreshAuthUI);
  onAuthStateChange((_event, session) => {
    refreshAuthUI(session);
  });

  btnAuth.addEventListener('click', async () => {
    if (authError) authError.style.display = 'none';
    const session = await getAuthSession();
    refreshAuthUI(session);
    openModal(modalAuth);
  });

  if (authForm) {
    authForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (authError) authError.style.display = 'none';
      const email = authEmail ? authEmail.value.trim() : '';
      const password = authPassword ? authPassword.value : '';
      if (!email || !password) return;

      const { data, error } = await signInWithEmail(email, password);
      if (error) {
        if (authError) {
          authError.textContent = error.message || 'Sign in failed';
          authError.style.display = 'block';
        }
        return;
      }
      if (authPassword) authPassword.value = '';
      refreshAuthUI(data?.session || null);
      closeModal(modalAuth);
      syncWithSupabase(true);
    });
  }

  if (btnSignOut) {
    btnSignOut.addEventListener('click', async () => {
      await signOut();
      refreshAuthUI(null);
      closeModal(modalAuth);
    });
  }
}

/**
 * Export to Google Maps Drawer (Quick-Save Checklist + Backup JSON)
 */
const EXPORT_CHECKED_STORAGE_KEY = 'flaneur_maps_export_checked_v1';
let exportDrawerCity = 'all';
let exportDrawerStatus = 'wishlist';

function loadExportCheckedIds() {
  try {
    const raw = localStorage.getItem(EXPORT_CHECKED_STORAGE_KEY);
    const arr = raw ? JSON.parse(raw) : [];
    return new Set(Array.isArray(arr) ? arr.map(String) : []);
  } catch {
    return new Set();
  }
}

function saveExportCheckedIds(checkedSet) {
  try {
    localStorage.setItem(EXPORT_CHECKED_STORAGE_KEY, JSON.stringify(Array.from(checkedSet)));
  } catch {
    // Ignore storage quota errors
  }
}

function getExportCitySpots(cityKey) {
  if (!cityKey || cityKey === 'all') return spots.slice();
  const target = cityKey.toLowerCase();
  return spots.filter(s => (s.city || '').toLowerCase() === target);
}

function initExportDrawerListeners() {
  if (!drawerExport) return;

  if (btnCloseExportDrawer) {
    btnCloseExportDrawer.addEventListener('click', () => drawerExport.close());
  }
  if (btnDoneExportDrawer) {
    btnDoneExportDrawer.addEventListener('click', () => drawerExport.close());
  }
  if (btnExportJsonDownload) {
    btnExportJsonDownload.addEventListener('click', () => exportBackupJSON(spots, cities));
  }

  if (exportCitySelect) {
    exportCitySelect.addEventListener('change', (e) => {
      exportDrawerCity = e.target.value;
      renderExportDrawer();
    });
  }

  if (exportStatusPills) {
    exportStatusPills.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-export-status]');
      if (!btn) return;
      exportDrawerStatus = btn.dataset.exportStatus;
      exportStatusPills.querySelectorAll('button[data-export-status]').forEach(b => {
        b.classList.toggle('active', b === btn);
      });
      renderExportDrawer();
    });
  }

  if (btnResetExportChecks) {
    btnResetExportChecks.addEventListener('click', () => {
      const checked = loadExportCheckedIds();
      const citySpots = getExportCitySpots(exportDrawerCity);
      const visibleSpots = exportDrawerStatus === 'all'
        ? citySpots
        : citySpots.filter(s => s.status === exportDrawerStatus);
      visibleSpots.forEach(s => checked.delete(String(s.id)));
      saveExportCheckedIds(checked);
      renderExportDrawer();
    });
  }

  // Light-dismiss fallback for browsers without native <dialog closedby="any"> support (e.g. Safari)
  if (!('closedBy' in HTMLDialogElement.prototype)) {
    const isOutside = (e) => {
      const r = drawerExport.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    let pressedOutside = false;
    drawerExport.addEventListener('pointerdown', (e) => {
      pressedOutside = isOutside(e);
    });
    drawerExport.addEventListener('pointerup', (e) => {
      if (pressedOutside && isOutside(e)) {
        drawerExport.close();
      }
      pressedOutside = false;
    });
  }
}

function openExportDrawer() {
  if (!drawerExport) {
    exportBackupJSON(spots, cities);
    return;
  }

  // Build destination selector with spot counts
  if (exportCitySelect) {
    const countsByCity = new Map();
    spots.forEach(s => {
      if (!s.city) return;
      countsByCity.set(s.city, (countsByCity.get(s.city) || 0) + 1);
    });

    const citiesWithSpots = Array.from(countsByCity.keys()).sort((a, b) => a.localeCompare(b));
    exportCitySelect.innerHTML = '';

    const allOpt = document.createElement('option');
    allOpt.value = 'all';
    allOpt.textContent = `All Destinations (${spots.length})`;
    exportCitySelect.appendChild(allOpt);

    citiesWithSpots.forEach(cityName => {
      const opt = document.createElement('option');
      opt.value = cityName;
      opt.textContent = `${cityName} (${countsByCity.get(cityName)})`;
      exportCitySelect.appendChild(opt);
    });

    // Default to currently active city if it has spots, otherwise 'all'
    if (activeCity && activeCity !== 'all' && countsByCity.has(activeCity)) {
      exportDrawerCity = activeCity;
    } else {
      exportDrawerCity = 'all';
    }
    exportCitySelect.value = exportDrawerCity;
  }

  // Default to wishlist if there are wishlist spots in the selected city, otherwise all
  const citySpots = getExportCitySpots(exportDrawerCity);
  const hasWishlist = citySpots.some(s => s.status === 'wishlist');
  exportDrawerStatus = hasWishlist ? 'wishlist' : 'all';

  if (exportStatusPills) {
    exportStatusPills.querySelectorAll('button[data-export-status]').forEach(b => {
      b.classList.toggle('active', b.dataset.exportStatus === exportDrawerStatus);
    });
  }

  renderExportDrawer();

  if (!drawerExport.open) {
    drawerExport.showModal();
  }
}

function updateExportProgressUI(visibleSpots, checkedSet) {
  const total = visibleSpots.length;
  const doneCount = visibleSpots.filter(s => checkedSet.has(String(s.id))).length;
  const pct = total > 0 ? Math.round((doneCount / total) * 100) : 0;

  if (exportProgressLabel) {
    exportProgressLabel.textContent = `${doneCount} of ${total} saved`;
  }
  if (exportProgressFill) {
    exportProgressFill.style.width = `${pct}%`;
  }
  if (btnResetExportChecks) {
    btnResetExportChecks.style.display = doneCount > 0 ? 'inline-block' : 'none';
  }
}

function renderExportDrawer() {
  if (!exportSpotsList) return;

  const citySpots = getExportCitySpots(exportDrawerCity);
  const wishlistCount = citySpots.filter(s => s.status === 'wishlist').length;
  const visitedCount = citySpots.filter(s => s.status === 'visited').length;

  if (exportCountWishlist) exportCountWishlist.textContent = String(wishlistCount);
  if (exportCountAll) exportCountAll.textContent = String(citySpots.length);
  if (exportCountVisited) exportCountVisited.textContent = String(visitedCount);

  const visibleSpots = (exportDrawerStatus === 'all'
    ? citySpots
    : citySpots.filter(s => s.status === exportDrawerStatus)
  ).slice().sort((a, b) => {
    if (Boolean(a.favorite) !== Boolean(b.favorite)) return a.favorite ? -1 : 1;
    return (a.name || '').localeCompare(b.name || '');
  });

  const checkedSet = loadExportCheckedIds();
  updateExportProgressUI(visibleSpots, checkedSet);

  exportSpotsList.innerHTML = '';

  if (visibleSpots.length === 0) {
    exportSpotsList.innerHTML = '<div class="export-empty-state">No spots match this filter.</div>';
    return;
  }

  const fragment = document.createDocumentFragment();

  visibleSpots.forEach(spot => {
    const idStr = String(spot.id);
    const isChecked = checkedSet.has(idStr);
    const cat = CATEGORY_MAP.get(spot.category) || { label: 'spot' };
    const mapsUrl = generateGoogleMapsPlaceUrl(spot);

    const metaParts = [];
    if (spot.neighborhood) metaParts.push(spot.neighborhood);
    if (exportDrawerCity === 'all' && spot.city) metaParts.push(spot.city);
    metaParts.push(cat.label);

    const row = document.createElement('div');
    row.className = `export-spot-row${isChecked ? ' is-checked' : ''}`;

    row.innerHTML = `
      <label class="export-spot-left">
        <input type="checkbox" class="export-spot-checkbox" ${isChecked ? 'checked' : ''}>
        <span class="export-spot-info">
          <span class="export-spot-name">${spot.favorite ? '★ ' : ''}${escapeHtml(spot.name)}</span>
          <span class="export-spot-meta">${escapeHtml(metaParts.join(' · '))}</span>
        </span>
      </label>
      <a href="${mapsUrl}" target="_blank" rel="noopener noreferrer" class="export-spot-open-link" title="Open ${escapeHtml(spot.name)} on Google Maps">
        open in maps ↗
      </a>
    `;

    const checkbox = row.querySelector('.export-spot-checkbox');
    const openLink = row.querySelector('.export-spot-open-link');

    checkbox.addEventListener('change', () => {
      const nextChecked = loadExportCheckedIds();
      if (checkbox.checked) {
        nextChecked.add(idStr);
      } else {
        nextChecked.delete(idStr);
      }
      saveExportCheckedIds(nextChecked);
      row.classList.toggle('is-checked', checkbox.checked);
      updateExportProgressUI(visibleSpots, nextChecked);
    });

    openLink.addEventListener('click', () => {
      if (!checkbox.checked) {
        checkbox.checked = true;
        const nextChecked = loadExportCheckedIds();
        nextChecked.add(idStr);
        saveExportCheckedIds(nextChecked);
        row.classList.toggle('is-checked', true);
        updateExportProgressUI(visibleSpots, nextChecked);
      }
    });

    fragment.appendChild(row);
  });

  exportSpotsList.appendChild(fragment);
}

/**
 * Modal Open / Close Helpers
 */
function openModal(modalEl) {
  modalEl.classList.add('active');
}

function closeModal(modalEl) {
  modalEl.classList.remove('active');
}

// Kickoff
window.addEventListener('DOMContentLoaded', init);


})();
