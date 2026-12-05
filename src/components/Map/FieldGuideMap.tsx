import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import { Spot } from '../../types';
import {
  CATEGORY_MAP,
  KNOWN_CITY_COORDS,
  escapeHtml,
  generateGoogleMapsPlaceUrl,
} from '../../lib/categories';

interface FieldGuideMapProps {
  spots: Spot[];
  allSpots: Spot[];
  activeCity: string;
  activeSpotId: string | null;
  readOnly: boolean;
  canEdit: boolean;
  onSelectSpot: (spotId: string | null) => void;
  onEditSpot: (spot: Spot) => void;
}

function createMarkerIcon(category: string, isFavorite: boolean, isVisited: boolean, isActive: boolean): L.DivIcon {
  const cat = CATEGORY_MAP.get(category);
  const badgeClass = isVisited ? 'pin-visited' : 'pin-wishlist';
  const activeClass = isActive ? 'pin-active-focus' : '';
  const favDot = isFavorite ? '<span class="pin-star" title="Favorite"></span>' : '';
  const iconHtml = cat?.iconSvg
    ? `<span class="pin-icon">${cat.iconSvg}</span>`
    : `<span class="pin-glyph">${cat?.code || '·'}</span>`;

  return L.divIcon({
    className: `custom-fg-marker ${isActive ? 'custom-marker-active' : ''}`,
    html: `
      <div class="pin-container ${badgeClass} ${activeClass}" data-cat="${escapeHtml(category)}">
        ${iconHtml}
        ${favDot}
      </div>
    `,
    iconSize: isActive ? [34, 34] : [28, 28],
    iconAnchor: isActive ? [17, 17] : [14, 14],
    popupAnchor: [0, -18],
  });
}

export const FieldGuideMap: React.FC<FieldGuideMapProps> = ({
  spots,
  allSpots,
  activeCity,
  activeSpotId,
  readOnly,
  canEdit,
  onSelectSpot,
  onEditSpot,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const markerMapRef = useRef<Map<string, L.Marker>>(new Map());
  const spotsRef = useRef<Spot[]>(spots);
  const activeSpotIdRef = useRef<string | null>(activeSpotId);
  const readOnlyRef = useRef(readOnly);
  const canEditRef = useRef(canEdit);
  const onSelectSpotRef = useRef(onSelectSpot);
  const onEditSpotRef = useRef(onEditSpot);
  const lastCenteredCityRef = useRef<string | null>(null);
  const lastFocusedSpotIdRef = useRef<string | null>(null);
  const selectedFromMapRef = useRef<boolean>(false);
  const hasFallenBackTileRef = useRef(false);

  spotsRef.current = spots;
  activeSpotIdRef.current = activeSpotId;
  readOnlyRef.current = readOnly;
  canEditRef.current = canEdit;
  onSelectSpotRef.current = onSelectSpot;
  onEditSpotRef.current = onEditSpot;

  const createPopupContent = (spot: Spot): HTMLElement => {
    const cat = CATEGORY_MAP.get(spot.category);
    const mapsUrl = generateGoogleMapsPlaceUrl(spot);
    const showEdit = !readOnlyRef.current && canEditRef.current;

    const div = document.createElement('div');
    div.className = 'fg-popup';
    div.innerHTML = `
      ${
        spot.photoUrl
          ? `<div class="popup-photo-wrap">
              <img src="${escapeHtml(spot.photoUrl)}" alt="${escapeHtml(spot.name)}" class="popup-photo" loading="lazy" referrerpolicy="no-referrer" />
            </div>`
          : ''
      }
      <div class="popup-body">
        <div class="popup-header">
          <span class="popup-category">
            ${cat?.iconSvg ? `<span class="popup-cat-icon">${cat.iconSvg}</span>` : ''}
            ${escapeHtml(cat?.label || 'Spot')}
          </span>
          <span class="popup-status ${spot.status}">${spot.status === 'visited' ? 'Visited' : 'Wishlist'}</span>
        </div>
        <h3 class="popup-title">${escapeHtml(spot.name)}</h3>
        ${spot.neighborhood ? `<div class="popup-neighborhood">${escapeHtml(spot.neighborhood)}</div>` : ''}
        ${spot.notes ? `<p class="popup-notes">${escapeHtml(spot.notes)}</p>` : ''}
        <div class="popup-actions">
          <a href="${escapeHtml(mapsUrl)}" target="_blank" rel="noopener noreferrer" class="popup-btn-nav">
            Google Maps ↗
          </a>
          ${showEdit ? `<button type="button" class="popup-btn-detail">Edit</button>` : ''}
        </div>
      </div>
    `;

    const img = div.querySelector<HTMLImageElement>('.popup-photo');
    if (img) {
      img.addEventListener('error', () => {
        if (img.parentElement) img.parentElement.style.display = 'none';
      });
    }

    const editBtn = div.querySelector<HTMLButtonElement>('.popup-btn-detail');
    if (editBtn) {
      editBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        onEditSpotRef.current(spot);
      });
    }

    return div;
  };

  const markerStateRef = useRef<Map<string, string>>(new Map());

  const renderMarkers = () => {
    const map = mapRef.current;
    const layer = markersLayerRef.current;
    if (!map || !layer) return;

    const validSpots = spotsRef.current.filter(
      (s) => typeof s.lat === 'number' && typeof s.lng === 'number' && (s.lat !== 0 || s.lng !== 0)
    );

    const bounds = validSpots.length > 150 ? map.getBounds().pad(0.25) : null;
    const visible = bounds
      ? validSpots.filter((s) => s.id === activeSpotIdRef.current || bounds.contains([s.lat, s.lng]))
      : validSpots;

    // Cap rendered DOM markers at 350, but distribute evenly across cities so
    // the world view shows pins on every continent instead of slicing only the first 350.
    let toRender: Spot[];
    if (visible.length <= 350) {
      toRender = visible;
    } else {
      const byCity = new Map<string, Spot[]>();
      let activeSpot: Spot | null = null;
      for (const s of visible) {
        if (s.id === activeSpotIdRef.current) {
          activeSpot = s;
          continue;
        }
        const key = (s.city || 'other').toLowerCase();
        const list = byCity.get(key);
        if (list) list.push(s);
        else byCity.set(key, [s]);
      }
      toRender = activeSpot ? [activeSpot] : [];
      const queues = Array.from(byCity.values());
      let idx = 0;
      while (toRender.length < 350) {
        let addedAny = false;
        for (const q of queues) {
          if (idx < q.length) {
            toRender.push(q[idx]);
            addedAny = true;
            if (toRender.length >= 350) break;
          }
        }
        if (!addedAny) break;
        idx++;
      }
    }

    const nextIds = new Set(toRender.map((s) => s.id));

    // Remove markers no longer in the visible set (never remove an open active marker)
    for (const [id, marker] of markerMapRef.current.entries()) {
      if (!nextIds.has(id)) {
        layer.removeLayer(marker);
        markerMapRef.current.delete(id);
        markerStateRef.current.delete(id);
      }
    }

    // Add new markers or update existing ones in place (preserves open popups!)
    for (const spot of toRender) {
      const isActive = spot.id === activeSpotIdRef.current;
      const stateKey = `${spot.category}|${spot.favorite}|${spot.status}|${isActive}|${spot.lat}|${spot.lng}`;
      const existing = markerMapRef.current.get(spot.id);

      if (existing) {
        if (markerStateRef.current.get(spot.id) !== stateKey) {
          existing.setLatLng([spot.lat, spot.lng]);
          existing.setIcon(createMarkerIcon(spot.category, spot.favorite, spot.status === 'visited', isActive));
          existing.setZIndexOffset(isActive ? 2500 : spot.favorite ? 50 : 0);
          markerStateRef.current.set(spot.id, stateKey);
        }
        continue;
      }

      const marker = L.marker([spot.lat, spot.lng], {
        icon: createMarkerIcon(spot.category, spot.favorite, spot.status === 'visited', isActive),
        zIndexOffset: isActive ? 2500 : spot.favorite ? 50 : 0,
      });

      marker.bindPopup(
        () => createPopupContent(spotsRef.current.find((s) => s.id === spot.id) || spot),
        {
          maxWidth: 270,
          minWidth: 220,
          className: 'fg-leaflet-popup',
        }
      );

      marker.on('click', () => {
        selectedFromMapRef.current = true;
        onSelectSpotRef.current(spot.id);
      });

      marker.addTo(layer);
      markerMapRef.current.set(spot.id, marker);
      markerStateRef.current.set(spot.id, stateKey);
    }
  };

  // Initialize Leaflet map once
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const map = L.map(el, {
      zoomControl: false,
      attributionControl: false,
      worldCopyJump: true,
      minZoom: 2,
      maxBounds: [
        [-82, -Infinity],
        [84, Infinity],
      ],
      maxBoundsViscosity: 1.0,
    }).setView([28, 0], 2);

    L.control.zoom({ position: 'bottomright' }).addTo(map);

    const osmLayer = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap contributors',
    });

    osmLayer.on('tileerror', () => {
      if (!hasFallenBackTileRef.current) {
        hasFallenBackTileRef.current = true;
        map.removeLayer(osmLayer);
        L.tileLayer('https://{s}.tile.openstreetmap.fr/hot/{z}/{x}/{y}.png', {
          subdomains: 'abc',
          maxZoom: 19,
          attribution: '&copy; OpenStreetMap contributors',
        }).addTo(map);
      }
    });

    osmLayer.addTo(map);
    const layer = L.layerGroup().addTo(map);

    mapRef.current = map;
    markersLayerRef.current = layer;

    let moveTimer: ReturnType<typeof setTimeout> | null = null;
    map.on('moveend', () => {
      if (spotsRef.current.length > 150) {
        if (moveTimer) clearTimeout(moveTimer);
        moveTimer = setTimeout(() => renderMarkers(), 100);
      }
    });

    map.on('click', () => {
      map.closePopup();
      if (activeSpotIdRef.current) {
        onSelectSpotRef.current(null);
      }
    });

    const resizeObserver = new ResizeObserver(() => {
      map.invalidateSize({ animate: false });
    });
    resizeObserver.observe(el);

    const rafId = requestAnimationFrame(() => {
      map.invalidateSize({ animate: false });
    });

    return () => {
      cancelAnimationFrame(rafId);
      if (moveTimer) clearTimeout(moveTimer);
      resizeObserver.disconnect();
      map.remove();
      mapRef.current = null;
      markersLayerRef.current = null;
      markerMapRef.current.clear();
      markerStateRef.current.clear();
      lastCenteredCityRef.current = null;
    };
  }, []);

  // Center map when activeCity changes (or when spots first load for that city)
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const cityKey = `${activeCity}::${allSpots.length > 0 ? 'loaded' : 'empty'}`;
    if (lastCenteredCityRef.current === cityKey) return;
    lastCenteredCityRef.current = cityKey;

    map.invalidateSize({ animate: false });

    if (!activeCity || activeCity === 'all') {
      map.setView([28, 0], 2, { animate: false });
      return;
    }

    const citySpots = allSpots.filter(
      (s) =>
        s.city.trim().toLowerCase() === activeCity.trim().toLowerCase() &&
        typeof s.lat === 'number' &&
        typeof s.lng === 'number' &&
        (s.lat !== 0 || s.lng !== 0)
    );

    if (citySpots.length === 1) {
      map.setView([citySpots[0].lat, citySpots[0].lng], 14, { animate: true });
      return;
    }

    if (citySpots.length > 1) {
      const lats = citySpots.map((s) => s.lat);
      const lngs = citySpots.map((s) => s.lng);
      const latSpan = Math.max(...lats) - Math.min(...lats);
      const lngSpan = Math.max(...lngs) - Math.min(...lngs);

      let targetMaxZoom = 13;
      if (latSpan > 0.35 || lngSpan > 0.35) targetMaxZoom = 11;
      else if (latSpan > 0.15 || lngSpan > 0.15) targetMaxZoom = 12;

      const bounds: [number, number][] = citySpots.map((s) => [s.lat, s.lng]);
      map.fitBounds(bounds, { padding: [48, 48], maxZoom: targetMaxZoom, animate: true });
      return;
    }

    const fallback = KNOWN_CITY_COORDS[activeCity.trim().toLowerCase()];
    if (fallback) {
      map.setView(fallback, 13, { animate: true });
    }
  }, [activeCity, allSpots]);

  // Re-render markers whenever filtered spots or active spot change
  useEffect(() => {
    renderMarkers();
  }, [spots, activeSpotId, readOnly, canEdit]);

  // Pan & open popup when activeSpotId changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !activeSpotId) {
      lastFocusedSpotIdRef.current = null;
      selectedFromMapRef.current = false;
      return;
    }

    const spot = spots.find((s) => s.id === activeSpotId);
    if (!spot || (spot.lat === 0 && spot.lng === 0)) return;

    const isNewSelection = lastFocusedSpotIdRef.current !== activeSpotId;
    const fromMapClick = selectedFromMapRef.current;
    lastFocusedSpotIdRef.current = activeSpotId;
    selectedFromMapRef.current = false;

    if (isNewSelection && !fromMapClick) {
      const currentZoom = map.getZoom();
      if (currentZoom < 10) {
        map.setView([spot.lat, spot.lng], 12, { animate: true, duration: 0.55 });
      } else {
        map.panTo([spot.lat, spot.lng], { animate: true, duration: 0.45 });
      }
    }

    const marker = markerMapRef.current.get(spot.id);
    if (marker && !marker.isPopupOpen()) {
      marker.openPopup();
    }
  }, [activeSpotId, spots]);

  return (
    <div className="fg-map-wrapper">
      <div ref={containerRef} className="fg-map-canvas" />
      <div className="fg-map-badge font-mono">
        {spots.length} {spots.length === 1 ? 'PIN' : 'PINS'}
      </div>
    </div>
  );
};
