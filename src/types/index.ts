export type SpotStatus = 'wishlist' | 'visited';

export type StatusFilter = 'all' | 'wishlist' | 'visited' | 'favorites';

export type ViewMode = 'visual' | 'compact';

export interface Spot {
  id: string;
  name: string;
  city: string;
  neighborhood: string;
  category: string;
  status: SpotStatus;
  favorite: boolean;
  lat: number;
  lng: number;
  hours: string;
  notes: string;
  visitDate: string;
  photoUrl: string;
}

export interface CategoryDef {
  id: string;
  label: string;
  code: string;
  color: string;
  iconSvg: string;
}

export interface CityMeta {
  code: string;
  country: string;
  region: string;
  type: 'city' | 'county' | 'area';
}

export interface PhotonResult {
  name: string;
  city: string;
  neighborhood: string;
  category: string;
  lat: number;
  lng: number;
  osmType: string;
  formattedAddress: string;
}
