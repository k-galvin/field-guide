// Supabase Real-time Sync Client for Archival Field Guide

const SUPABASE_URL = 'https://oaqzbymmhusbhvscfcrp.supabase.co';
const SUPABASE_KEY = 'sb_publishable_Y8hY9if-e5PdwcmCKALzsQ_bzUpYVHp';
export const SPOTS_TABLE = 'spots';
export const CITIES_TABLE = 'field_guide_cities';

let supabaseClient = null;

export function getSupabase() {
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
export async function getAuthSession() {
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

export async function hasAuthenticatedSession() {
  const session = await getAuthSession();
  return Boolean(session && session.access_token);
}

export async function signInWithEmail(email, password) {
  const sb = getSupabase();
  if (!sb || !sb.auth) {
    return { error: new Error('Supabase client unavailable') };
  }
  return await sb.auth.signInWithPassword({ email, password });
}

export async function signOut() {
  const sb = getSupabase();
  if (!sb || !sb.auth) return { error: null };
  return await sb.auth.signOut();
}

export function onAuthStateChange(callback) {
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

const SUPABASE_REQUEST_TIMEOUT_MS = 8000;

function withTimeout(promise, ms = SUPABASE_REQUEST_TIMEOUT_MS) {
  let timerId;
  const timeoutPromise = new Promise((_, reject) => {
    timerId = setTimeout(() => reject(new Error('Supabase request timed out')), ms);
  });
  return Promise.race([promise, timeoutPromise]).finally(() => clearTimeout(timerId));
}

async function fetchWithTimeout(url, options = {}, ms = SUPABASE_REQUEST_TIMEOUT_MS) {
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timerId = controller ? setTimeout(() => controller.abort(), ms) : null;
  try {
    return await fetch(url, controller ? { ...options, signal: controller.signal } : options);
  } finally {
    if (timerId) clearTimeout(timerId);
  }
}

/**
 * Fetch all spots from remote Supabase table
 */
export async function fetchRemoteSpots() {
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
        const { data, error } = await withTimeout(
          sb.from(SPOTS_TABLE).select('*').order('name', { ascending: true }).range(from, to)
        );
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
      console.warn('Supabase JS fetch failed:', e);
      if (e && /timed out|522|Failed to fetch/i.test(String(e.message || e))) {
        return null;
      }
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
      const res = await fetchWithTimeout(`${SUPABASE_URL}/rest/v1/${SPOTS_TABLE}?select=*&order=name.asc`, {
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
export async function fetchRemoteCities() {
  const sb = getSupabase();
  if (sb) {
    try {
      const { data, error } = await withTimeout(
        sb.from(CITIES_TABLE).select('name').order('name')
      );
      if (error) throw error;
      if (Array.isArray(data) && data.length > 0) {
        return data.map(r => r.name);
      }
    } catch (e) {
      console.warn('Supabase JS fetchRemoteCities failed:', e);
      if (e && /timed out|522|Failed to fetch/i.test(String(e.message || e))) {
        return null;
      }
    }
  }

  // REST fallback
  try {
    const res = await fetchWithTimeout(`${SUPABASE_URL}/rest/v1/${CITIES_TABLE}?select=name&order=name.asc`, {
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
export async function upsertRemoteCity(cityName) {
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
export async function deleteRemoteCity(cityName) {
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
export async function upsertRemoteSpot(spot) {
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
export async function deleteRemoteSpot(id) {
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
export async function seedRemoteSpotsIfEmpty(localSpots) {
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
export function subscribeToRemoteChanges(callback) {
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
export async function pushSpotsToRemote(spotsArray) {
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

export function mapRowToSpot(row) {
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
