import { createClient, Session, SupabaseClient } from '@supabase/supabase-js';
import { Spot } from '../types';
import { normalizeCategory } from './categories';

const DEFAULT_URL = 'https://oaqzbymmhusbhvscfcrp.supabase.co';
const DEFAULT_KEY = 'sb_publishable_Y8hY9if-e5PdwcmCKALzsQ_bzUpYVHp';

export const SPOTS_TABLE = 'spots';
export const CITIES_TABLE = 'field_guide_cities';
export const PHOTOS_BUCKET = 'field-guide-photos';

const getEnvOrStorage = (envKey: string, storageKey: string, fallback: string): string => {
  const envVal = (import.meta.env as unknown as Record<string, string | undefined>)[envKey];
  if (envVal) return envVal;
  try {
    return localStorage.getItem(storageKey) || fallback;
  } catch {
    return fallback;
  }
};

export function getSupabaseConfig() {
  const url = getEnvOrStorage('VITE_SUPABASE_URL', 'archival_supabase_url', DEFAULT_URL);
  const anonKey = getEnvOrStorage('VITE_SUPABASE_ANON_KEY', 'archival_supabase_anon_key', DEFAULT_KEY);
  return { url, anonKey, isConfigured: Boolean(url && anonKey) };
}

let supabaseInstance: SupabaseClient | null = null;

export function getSupabaseClient(): SupabaseClient | null {
  const { url, anonKey, isConfigured } = getSupabaseConfig();
  if (!isConfigured) return null;
  if (!supabaseInstance) {
    supabaseInstance = createClient(url, anonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    });
  }
  return supabaseInstance;
}

// --- AUTH ---

export async function getAuthSession(): Promise<Session | null> {
  const client = getSupabaseClient();
  if (!client) return null;
  const { data, error } = await client.auth.getSession();
  if (error) return null;
  return data.session;
}

export async function signInWithEmail(
  email: string,
  password: string
): Promise<{ session: Session | null; error?: string }> {
  const client = getSupabaseClient();
  if (!client) return { session: null, error: 'Supabase client is unavailable.' };
  const { data, error } = await client.auth.signInWithPassword({ email, password });
  if (error) return { session: null, error: error.message };
  return { session: data.session };
}

export async function signOutSupabase(): Promise<void> {
  const client = getSupabaseClient();
  if (!client) return;
  await client.auth.signOut();
}

export function onAuthStateChange(callback: (session: Session | null) => void): () => void {
  const client = getSupabaseClient();
  if (!client) return () => {};
  const { data } = client.auth.onAuthStateChange((_event, session) => {
    callback(session);
  });
  return () => {
    data.subscription.unsubscribe();
  };
}

// --- DATA MAPPING ---

interface SpotRow {
  id: string;
  name: string;
  city: string;
  neighborhood: string | null;
  category: string | null;
  status: string | null;
  favorite: boolean | null;
  lat: number | null;
  lng: number | null;
  hours: string | null;
  notes: string | null;
  visit_date: string | null;
  photo_url: string | null;
  updated_at?: string;
}

function mapRowToSpot(row: SpotRow): Spot {
  return {
    id: String(row.id),
    name: row.name || 'Untitled Spot',
    city: row.city || '',
    neighborhood: row.neighborhood || '',
    category: normalizeCategory(row.category, row.name || '', row.notes || ''),
    status: row.status === 'visited' ? 'visited' : 'wishlist',
    favorite: Boolean(row.favorite),
    lat: typeof row.lat === 'number' ? row.lat : Number(row.lat) || 0,
    lng: typeof row.lng === 'number' ? row.lng : Number(row.lng) || 0,
    hours: row.hours || '',
    notes: row.notes || '',
    visitDate: row.visit_date || '',
    photoUrl: row.photo_url || '',
  };
}

function mapSpotToRow(spot: Spot): SpotRow {
  const lat = typeof spot.lat === 'number' ? spot.lat : parseFloat(String(spot.lat));
  const lng = typeof spot.lng === 'number' ? spot.lng : parseFloat(String(spot.lng));
  // Guardrail: NEVER store base64 data: URLs in Postgres
  const safePhotoUrl =
    spot.photoUrl && !spot.photoUrl.trim().startsWith('data:') ? spot.photoUrl.trim() : null;

  return {
    id: String(spot.id || `spot-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`),
    name: spot.name.trim() || 'Untitled Spot',
    city: spot.city.trim() || 'Tokyo',
    neighborhood: spot.neighborhood.trim() || null,
    category: spot.category || 'other',
    status: spot.status === 'visited' ? 'visited' : 'wishlist',
    favorite: Boolean(spot.favorite),
    lat: Number.isNaN(lat) ? 0 : lat,
    lng: Number.isNaN(lng) ? 0 : lng,
    hours: spot.hours.trim() || null,
    notes: spot.notes.trim() || null,
    visit_date: spot.visitDate.trim() || null,
    photo_url: safePhotoUrl,
    updated_at: new Date().toISOString(),
  };
}

// --- QUERIES (No Realtime, No 8s REST fallback double-scan) ---

export async function fetchRemoteSpots(): Promise<Spot[] | null> {
  const client = getSupabaseClient();
  if (!client) return null;

  const allRows: SpotRow[] = [];
  const pageSize = 1000;
  let page = 0;

  while (true) {
    const from = page * pageSize;
    const to = from + pageSize - 1;
    const { data, error } = await client
      .from(SPOTS_TABLE)
      .select('*')
      .order('name', { ascending: true })
      .range(from, to);

    if (error) {
      console.warn('Failed to fetch remote spots:', error.message);
      return null;
    }

    if (data && data.length > 0) {
      allRows.push(...(data as SpotRow[]));
      if (data.length < pageSize) break;
      page += 1;
    } else {
      break;
    }
  }

  return allRows.map(mapRowToSpot);
}

export async function fetchRemoteCities(): Promise<string[] | null> {
  const client = getSupabaseClient();
  if (!client) return null;

  const { data, error } = await client.from(CITIES_TABLE).select('name').order('name', { ascending: true });
  if (error) {
    console.warn('Failed to fetch remote cities:', error.message);
    return null;
  }

  return (data || [])
    .map((row: { name?: string }) => (row.name || '').trim())
    .filter(Boolean);
}

export async function upsertRemoteSpot(spot: Spot): Promise<{ ok: boolean; error?: string }> {
  const client = getSupabaseClient();
  if (!client) return { ok: false, error: 'Supabase client unavailable' };
  const session = await getAuthSession();
  if (!session) return { ok: false, error: 'Sign in required to save spots.' };

  const row = mapSpotToRow(spot);
  const { error } = await client.from(SPOTS_TABLE).upsert(row);
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function deleteRemoteSpot(id: string): Promise<{ ok: boolean; error?: string }> {
  const client = getSupabaseClient();
  if (!client) return { ok: false, error: 'Supabase client unavailable' };
  const session = await getAuthSession();
  if (!session) return { ok: false, error: 'Sign in required to delete spots.' };

  const { error } = await client.from(SPOTS_TABLE).delete().eq('id', id);
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function upsertRemoteCity(cityName: string): Promise<boolean> {
  const trimmed = cityName.trim();
  if (!trimmed) return false;
  const client = getSupabaseClient();
  if (!client) return false;
  const session = await getAuthSession();
  if (!session) return false;

  const { error } = await client.from(CITIES_TABLE).upsert({ name: trimmed });
  return !error;
}

// --- CLIENT-SIDE IMAGE COMPRESSION + SUPABASE STORAGE UPLOAD ---

async function compressImageToJpegBlob(file: File, maxDimension = 1280, quality = 0.82): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      let { width, height } = img;
      if (width > maxDimension || height > maxDimension) {
        if (width >= height) {
          height = Math.round((height * maxDimension) / width);
          width = maxDimension;
        } else {
          width = Math.round((width * maxDimension) / height);
          height = maxDimension;
        }
      }

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Canvas context unavailable'));
        return;
      }
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, width, height);
      ctx.drawImage(img, 0, 0, width, height);

      canvas.toBlob(
        (blob) => {
          if (blob) resolve(blob);
          else reject(new Error('Image compression failed'));
        },
        'image/jpeg',
        quality
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Failed to decode image file'));
    };
    img.src = objectUrl;
  });
}

export async function uploadSpotPhoto(file: File, spotSlug = 'spot'): Promise<string> {
  const client = getSupabaseClient();
  if (!client) throw new Error('Supabase client unavailable');
  const session = await getAuthSession();
  if (!session) throw new Error('Sign in required to upload photos.');

  const blob = await compressImageToJpegBlob(file);
  const safeSlug = spotSlug
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40) || 'spot';
  const filename = `${safeSlug}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}.jpg`;
  const path = `spots/${filename}`;

  const { error } = await client.storage.from(PHOTOS_BUCKET).upload(path, blob, {
    contentType: 'image/jpeg',
    cacheControl: '31536000',
    upsert: false,
  });

  if (error) {
    throw new Error(error.message || 'Photo upload failed');
  }

  const { data } = client.storage.from(PHOTOS_BUCKET).getPublicUrl(path);
  if (!data?.publicUrl) {
    throw new Error('Could not resolve public photo URL');
  }
  return data.publicUrl;
}
