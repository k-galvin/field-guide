// Leaflet Map Controller for Flâneur

import { CATEGORIES, CATEGORY_MAP, escapeHtml } from './storage.js';
import { generateGoogleMapsPlaceUrl } from './day-loop.js';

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

export const KNOWN_CITY_COORDS = {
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
export function centerCityOnMap(cityName, allSpots = []) {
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
export function initMap(elementId, initialCenter = [33.6411, -117.9187], initialZoom = 13) {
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

export function setOnMapClickListener(cb) {
  onMapClickCallback = cb;
}

export function setOnSpotSelectListener(cb) {
  onSpotSelectCallback = cb;
}

export function setOnSpotSelectMarkerListener(cb) {
  onSpotSelectMarkerCallback = cb;
}

export function setOnSpotUnfocusListener(cb) {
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
export function renderMapSpots(spots, activeSpotId = null, shouldFitBounds = false) {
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
export function clearActiveSpot() {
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
export function focusSpot(spot) {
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
export function setUserLocation(lat, lng) {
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
export function drawLoopPolyline(orderedSpots) {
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

export function clearLoopPolyline() {
  if (mapInstance && loopPolyline) {
    mapInstance.removeLayer(loopPolyline);
    loopPolyline = null;
  }
}

export function invalidateMapSize(delay = 0) {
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
