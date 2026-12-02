// Main Application Controller for Archival Field Guide

import {
  getStoredSpots,
  saveStoredSpots,
  getStoredCities,
  saveStoredCities,
  exportBackupJSON,
  CATEGORIES,
  CATEGORY_MAP,
  normalizeSpotCategory,
  getCityMeta,
  getCityRegion,
  getDestinationMeta,
  getDestinationDivision,
  detectDestinationType,
  saveDestinationType,
  getCustomDestinationTypes,
  DEFAULT_CITIES,
  escapeHtml,
  getPendingSpotUpserts,
  markSpotPendingUpsert,
  clearSpotPendingUpsert,
  getPendingSpotDeletes,
  markSpotPendingDelete,
  clearSpotPendingDelete
} from './storage.js';
import { SAMPLE_SPOTS } from './sample-data.js';
import {
  initMap,
  renderMapSpots,
  focusSpot,
  clearActiveSpot,
  setUserLocation,
  drawLoopPolyline,
  clearLoopPolyline,
  setOnSpotSelectListener,
  setOnSpotSelectMarkerListener,
  setOnSpotUnfocusListener,
  invalidateMapSize,
  centerCityOnMap,
  KNOWN_CITY_COORDS
} from './map.js';
import { parseKML } from './kml-parser.js';
import {
  calculateDistanceKm,
  formatDistanceAndWalk,
  sequenceDayLoop,
  calculateLoopStats,
  generateMultiWaypointUrl,
  generateGoogleMapsPlaceUrl
} from './day-loop.js';
import {
  fetchRemoteSpots,
  upsertRemoteSpot,
  deleteRemoteSpot,
  pushSpotsToRemote,
  seedRemoteSpotsIfEmpty,
  subscribeToRemoteChanges,
  mapRowToSpot,
  fetchRemoteCities,
  upsertRemoteCity,
  deleteRemoteCity,
  getAuthSession,
  signInWithEmail,
  signOut,
  onAuthStateChange
} from './supabase.js';
import {
  searchPhotonPlaces,
  parseGoogleMapsUrl,
  mapOsmTagToCategory,
  extractNeighborhood,
  extractCity
} from './photon.js';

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
