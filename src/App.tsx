import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Session } from '@supabase/supabase-js';
import {
  LayoutGrid,
  List,
  Lock,
  Map as MapIcon,
  Plus,
  RefreshCw,
  Search,
  Share2,
  Star,
  Unlock,
  X,
} from 'lucide-react';
import 'leaflet/dist/leaflet.css';
import './styles/styles.scss';
import './App.scss';
import { Spot, StatusFilter, ViewMode } from './types';
import { CATEGORIES, getDestinationCode } from './lib/categories';
import {
  getStoredActiveCity,
  getStoredCities,
  getStoredSpots,
  getStoredViewMode,
  saveStoredActiveCity,
  saveStoredCities,
  saveStoredSpots,
  saveStoredViewMode,
  sortSpotsDeterministically,
} from './lib/storage';
import {
  deleteRemoteSpot,
  fetchRemoteCities,
  fetchRemoteSpots,
  getAuthSession,
  onAuthStateChange,
  upsertRemoteCity,
  upsertRemoteSpot,
} from './lib/supabase';
import { Spine } from './components/Layout/Spine';
import { FieldGuideMap } from './components/Map/FieldGuideMap';
import { SpotCard } from './components/Spots/SpotCard';
import { DrinkOrderGuide } from './components/Spots/DrinkOrderGuide';
import { SpotModal } from './components/Modals/SpotModal';
import { AuthModal } from './components/Modals/AuthModal';
import { ShareModal } from './components/Modals/ShareModal';

export interface FieldGuideAppProps {
  embedded?: boolean;
}

function getSharedCityFromUrl(): string | null {
  if (typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  const raw = params.get('guide') || params.get('city') || params.get('share');
  if (!raw || raw === '1' || raw === 'true') {
    if (params.get('share') === '1' && params.get('city')) {
      return decodeURIComponent(params.get('city') || '').trim() || null;
    }
    return null;
  }
  return decodeURIComponent(raw).trim() || null;
}

export const App: React.FC<FieldGuideAppProps> = ({ embedded = false }) => {
  const sharedGuideCity = useMemo(() => getSharedCityFromUrl(), []);
  const isReadOnly = Boolean(sharedGuideCity);

  const [spots, setSpots] = useState<Spot[]>(() => getStoredSpots());
  const [cities, setCities] = useState<string[]>(() => getStoredCities());
  const [activeCity, setActiveCity] = useState<string>(() => sharedGuideCity || getStoredActiveCity());
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [viewMode, setViewMode] = useState<ViewMode>(() => getStoredViewMode());
  const [mobilePane, setMobilePane] = useState<'list' | 'map'>('list');
  const [activeSpotId, setActiveSpotId] = useState<string | null>(null);

  const [session, setSession] = useState<Session | null>(null);
  const [syncing, setSyncing] = useState<boolean>(false);
  const [syncLabel, setSyncLabel] = useState<string>('');

  const [spotModalOpen, setSpotModalOpen] = useState<boolean>(false);
  const [editingSpot, setEditingSpot] = useState<Spot | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState<boolean>(false);
  const [shareModalOpen, setShareModalOpen] = useState<boolean>(false);

  const canEdit = Boolean(session) && !isReadOnly;

  // Auth listener
  useEffect(() => {
    let mounted = true;
    getAuthSession().then((s) => {
      if (mounted) setSession(s);
    });
    const unsubscribe = onAuthStateChange((s) => {
      if (mounted) setSession(s);
    });
    return () => {
      mounted = false;
      unsubscribe();
    };
  }, []);

  // Sync from Supabase on mount and on manual Sync click (NO Realtime subscriptions)
  const syncFromCloud = useCallback(async () => {
    setSyncing(true);
    try {
      const [remoteSpots, remoteCities] = await Promise.all([
        fetchRemoteSpots(),
        fetchRemoteCities(),
      ]);

      let nextSpots = spots;
      if (remoteSpots !== null) {
        nextSpots = sortSpotsDeterministically(remoteSpots);
        setSpots(nextSpots);
        saveStoredSpots(nextSpots);
      }

      const cityMap = new Map<string, string>();
      const addCity = (c: string) => {
        const trimmed = c.trim();
        if (!trimmed) return;
        const lower = trimmed.toLowerCase();
        if (!cityMap.has(lower)) cityMap.set(lower, trimmed);
      };

      (remoteCities || []).forEach(addCity);
      nextSpots.forEach((s) => addCity(s.city));

      if (cityMap.size > 0) {
        const mergedCities = Array.from(cityMap.values()).sort((a, b) => a.localeCompare(b));
        setCities(mergedCities);
        saveStoredCities(mergedCities);

        if (sharedGuideCity) {
          const canonical = cityMap.get(sharedGuideCity.toLowerCase());
          if (canonical) setActiveCity(canonical);
        }
      }

      if (remoteSpots !== null) {
        setSyncLabel('Synced');
      } else {
        setSyncLabel('Offline cache');
      }
    } catch {
      setSyncLabel('Sync error');
    } finally {
      setSyncing(false);
    }
  }, [sharedGuideCity]);

  useEffect(() => {
    syncFromCloud();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Persist user preferences when not in read-only share mode
  useEffect(() => {
    if (!isReadOnly) saveStoredActiveCity(activeCity);
  }, [activeCity, isReadOnly]);

  useEffect(() => {
    saveStoredViewMode(viewMode);
  }, [viewMode]);

  // All spots in the selected city
  const citySpots = useMemo(() => {
    if (!activeCity || activeCity === 'all') return spots;
    const lower = activeCity.trim().toLowerCase();
    return spots.filter((s) => s.city.trim().toLowerCase() === lower);
  }, [spots, activeCity]);

  // Counts per category for the current city
  const categoryCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const s of citySpots) {
      counts.set(s.category, (counts.get(s.category) || 0) + 1);
    }
    return counts;
  }, [citySpots]);

  // Filtered spots by category, status, and live search
  const filteredSpots = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return citySpots.filter((s) => {
      if (activeCategory !== 'all' && s.category !== activeCategory) return false;
      if (statusFilter === 'wishlist' && s.status !== 'wishlist') return false;
      if (statusFilter === 'visited' && s.status !== 'visited') return false;
      if (statusFilter === 'favorites' && !s.favorite) return false;
      if (q) {
        const hay = `${s.name} ${s.neighborhood} ${s.city} ${s.notes} ${s.category}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [citySpots, activeCategory, statusFilter, searchQuery]);

  // Visible category chips (show categories present in current city, or all if city has none)
  const visibleCategories = useMemo(() => {
    const withSpots = CATEGORIES.filter((c) => (categoryCounts.get(c.id) || 0) > 0);
    return withSpots.length > 0 ? withSpots : CATEGORIES;
  }, [categoryCounts]);

  const handleCityChange = (nextCity: string) => {
    setActiveCity(nextCity);
    setActiveCategory('all');
    setActiveSpotId(null);
  };

  const handleOpenAddSpot = () => {
    if (!session) {
      setAuthModalOpen(true);
      return;
    }
    setEditingSpot(null);
    setSpotModalOpen(true);
  };

  const handleOpenEditSpot = (spot: Spot) => {
    if (isReadOnly) return;
    if (!session) {
      setAuthModalOpen(true);
      return;
    }
    setEditingSpot(spot);
    setSpotModalOpen(true);
  };

  const handleSaveSpot = async (spot: Spot, isNew: boolean) => {
    const res = await upsertRemoteSpot(spot);
    if (!res.ok) {
      throw new Error(res.error || 'Failed to save spot to Supabase.');
    }

    // Ensure city exists in field_guide_cities if new
    const cityExists = cities.some((c) => c.toLowerCase() === spot.city.toLowerCase());
    if (!cityExists) {
      await upsertRemoteCity(spot.city);
      const updatedCities = [...cities, spot.city].sort((a, b) => a.localeCompare(b));
      setCities(updatedCities);
      saveStoredCities(updatedCities);
    }

    const updatedSpots = sortSpotsDeterministically(
      isNew ? [...spots, spot] : spots.map((s) => (s.id === spot.id ? spot : s))
    );
    setSpots(updatedSpots);
    saveStoredSpots(updatedSpots);
    setActiveSpotId(spot.id);
    setSyncLabel('Saved');
  };

  const handleDeleteSpot = async (id: string) => {
    const res = await deleteRemoteSpot(id);
    if (!res.ok) {
      throw new Error(res.error || 'Failed to delete spot from Supabase.');
    }

    const updatedSpots = spots.filter((s) => s.id !== id);
    setSpots(updatedSpots);
    saveStoredSpots(updatedSpots);
    if (activeSpotId === id) setActiveSpotId(null);
    setSyncLabel('Deleted');
  };

  const handleFocusSpot = (spot: Spot) => {
    setActiveSpotId(spot.id);
    // On mobile, if user taps a spot in the list, let them stay or switch to map easily
  };

  const spineLabel = activeCity === 'all' ? 'ALL CITIES' : getDestinationCode(activeCity);

  return (
    <div className={`field-guide-app ${embedded ? 'field-guide-app--embedded' : ''}`}>
      {!embedded && <Spine currentViewLabel={spineLabel} />}

      <div className="fg-shell">
        {isReadOnly && sharedGuideCity && (
          <div className="fg-readonly-banner">
            <div className="fg-readonly-banner-left">
              <span className="archival-overline text-accent">SHARED FIELD GUIDE</span>
              <h1 className="fg-readonly-title">
                {activeCity} <span className="font-editorial">Index</span>
              </h1>
            </div>
            <span className="fg-readonly-count font-mono">
              {citySpots.length} {citySpots.length === 1 ? 'SPOT' : 'SPOTS'} · READ-ONLY
            </span>
          </div>
        )}

        <header className="fg-topbar">
          <div className="fg-topbar-left">
            {!isReadOnly ? (
              <div className="fg-city-selector-wrap">
                <span className="archival-overline">DESTINATION</span>
                <select
                  aria-label="Select destination city"
                  className="fg-city-select"
                  value={activeCity}
                  onChange={(e) => handleCityChange(e.target.value)}
                >
                  <option value="all">All Destinations ({spots.length})</option>
                  {cities.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <div className="fg-city-selector-wrap">
                <span className="archival-overline">CURATED GUIDE</span>
                <div className="fg-city-static">{activeCity}</div>
              </div>
            )}

            <div className="fg-search-wrap">
              <Search size={14} className="fg-search-icon" />
              <input
                type="text"
                className="fg-search-input"
                placeholder="Search spots, neighborhoods, notes..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              {searchQuery && (
                <button
                  type="button"
                  className="fg-search-clear"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                >
                  <X size={13} />
                </button>
              )}
            </div>
          </div>

          <div className="fg-topbar-actions">
            <div className="fg-view-toggle" role="group" aria-label="List layout">
              <button
                type="button"
                className={viewMode === 'visual' ? 'is-active' : ''}
                onClick={() => setViewMode('visual')}
                title="Visual cards"
                aria-label="Visual cards"
              >
                <LayoutGrid size={14} />
              </button>
              <button
                type="button"
                className={viewMode === 'compact' ? 'is-active' : ''}
                onClick={() => setViewMode('compact')}
                title="Compact list"
                aria-label="Compact list"
              >
                <List size={14} />
              </button>
            </div>

            {!isReadOnly && (
              <>
                <button
                  type="button"
                  className="archival-btn-secondary fg-icon-label-btn"
                  onClick={syncFromCloud}
                  disabled={syncing}
                  title={syncLabel || 'Sync with Supabase'}
                >
                  <RefreshCw size={13} className={syncing ? 'fg-spin' : ''} />
                  <span className="fg-btn-text">{syncing ? 'Syncing' : 'Sync'}</span>
                </button>

                <button
                  type="button"
                  className="archival-btn-secondary fg-icon-label-btn"
                  onClick={() => setShareModalOpen(true)}
                  title="Share read-only guide"
                >
                  <Share2 size={13} />
                  <span className="fg-btn-text">Share</span>
                </button>

                <button
                  type="button"
                  className={`archival-btn-secondary fg-icon-label-btn fg-auth-btn ${session ? 'fg-authed' : ''}`}
                  onClick={() => setAuthModalOpen(true)}
                  title={session ? `Signed in as ${session.user?.email}` : 'Sign in to edit'}
                >
                  {session ? <Unlock size={13} /> : <Lock size={13} />}
                  <span className="fg-btn-text">{session ? 'Account' : 'Sign In'}</span>
                </button>

                <button
                  type="button"
                  className="archival-btn-primary fg-icon-label-btn"
                  onClick={handleOpenAddSpot}
                >
                  <Plus size={14} />
                  <span className="fg-btn-text">Add Spot</span>
                </button>
              </>
            )}
          </div>
        </header>

        <section className="fg-filters-bar" aria-label="Spot filters">
          <div className="fg-status-tabs" role="tablist">
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'wishlist', label: 'Wishlist' },
                { id: 'visited', label: 'Visited' },
                { id: 'favorites', label: 'Favorites' },
              ] as { id: StatusFilter; label: string }[]
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={statusFilter === tab.id}
                className={`fg-status-tab font-mono ${statusFilter === tab.id ? 'is-active' : ''}`}
                onClick={() => setStatusFilter(tab.id)}
              >
                {tab.id === 'favorites' && <Star size={11} fill={statusFilter === 'favorites' ? 'currentColor' : 'none'} />}
                {tab.label}
              </button>
            ))}
          </div>

          <div className="fg-category-chips" role="group" aria-label="Category filters">
            <button
              type="button"
              className={`fg-cat-chip font-mono ${activeCategory === 'all' ? 'is-active' : ''}`}
              onClick={() => setActiveCategory('all')}
            >
              All ({citySpots.length})
            </button>
            {visibleCategories.map((cat) => {
              const count = categoryCounts.get(cat.id) || 0;
              return (
                <button
                  key={cat.id}
                  type="button"
                  className={`fg-cat-chip font-mono ${activeCategory === cat.id ? 'is-active' : ''}`}
                  onClick={() => setActiveCategory(activeCategory === cat.id ? 'all' : cat.id)}
                >
                  <span
                    className="fg-cat-chip-icon"
                    dangerouslySetInnerHTML={{ __html: cat.iconSvg }}
                    aria-hidden="true"
                  />
                  <span>{cat.label}</span>
                  {count > 0 && <span className="fg-cat-chip-count">{count}</span>}
                </button>
              );
            })}
          </div>
        </section>

        <div className="fg-mobile-pane-bar">
          <button
            type="button"
            className={mobilePane === 'list' ? 'is-active' : ''}
            onClick={() => setMobilePane('list')}
          >
            <List size={14} /> List ({filteredSpots.length})
          </button>
          <button
            type="button"
            className={mobilePane === 'map' ? 'is-active' : ''}
            onClick={() => setMobilePane('map')}
          >
            <MapIcon size={14} /> Map
          </button>
        </div>

        <main className={`fg-workspace fg-mobile-${mobilePane}`}>
          <section className="fg-list-pane" aria-label="Spots list">
            <div className="fg-list-header font-mono">
              <span>
                SHOWING {filteredSpots.length} OF {citySpots.length}{' '}
                {citySpots.length === 1 ? 'SPOT' : 'SPOTS'}
              </span>
              {syncLabel && !isReadOnly && <span className="fg-sync-pill">{syncLabel}</span>}
            </div>

            {!isReadOnly &&
              (activeCategory === 'cocktails_nightlife' ||
                activeCategory === 'wine_small_plates' ||
                activeCategory === 'food_dining') && <DrinkOrderGuide />}

            {filteredSpots.length === 0 ? (
              <div className="fg-empty-state">
                <span className="archival-overline">NO MATCHING RECORDS</span>
                <p>No spots match your current filters.</p>
                {(activeCategory !== 'all' || statusFilter !== 'all' || searchQuery) && (
                  <button
                    type="button"
                    className="archival-btn-secondary"
                    onClick={() => {
                      setActiveCategory('all');
                      setStatusFilter('all');
                      setSearchQuery('');
                    }}
                  >
                    Clear Filters
                  </button>
                )}
              </div>
            ) : (
              <div className={`fg-spots-container fg-spots-${viewMode}`}>
                {filteredSpots.map((spot) => (
                  <SpotCard
                    key={spot.id}
                    spot={spot}
                    viewMode={viewMode}
                    isActive={spot.id === activeSpotId}
                    showCity={activeCity === 'all'}
                    readOnly={isReadOnly}
                    canEdit={canEdit}
                    onFocus={handleFocusSpot}
                    onEdit={handleOpenEditSpot}
                  />
                ))}
              </div>
            )}
          </section>

          <section className="fg-map-pane" aria-label="Interactive map">
            <FieldGuideMap
              spots={filteredSpots}
              allSpots={spots}
              activeCity={activeCity}
              activeSpotId={activeSpotId}
              readOnly={isReadOnly}
              canEdit={canEdit}
              onSelectSpot={setActiveSpotId}
              onEditSpot={handleOpenEditSpot}
            />
          </section>
        </main>
      </div>

      {!isReadOnly && (
        <>
          <SpotModal
            open={spotModalOpen}
            spot={editingSpot}
            cities={cities}
            defaultCity={activeCity}
            onClose={() => setSpotModalOpen(false)}
            onSave={handleSaveSpot}
            onDelete={handleDeleteSpot}
          />
          <AuthModal
            open={authModalOpen}
            session={session}
            onClose={() => setAuthModalOpen(false)}
          />
          <ShareModal
            open={shareModalOpen}
            city={activeCity}
            spots={filteredSpots}
            onClose={() => setShareModalOpen(false)}
          />
        </>
      )}
    </div>
  );
};

export default App;
