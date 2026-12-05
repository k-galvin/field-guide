import React, { useEffect, useRef, useState } from 'react';
import { Loader2, MapPin, Search, Star, Trash2, Upload, X } from 'lucide-react';
import { PhotonResult, Spot, SpotStatus } from '../../types';
import { CATEGORIES, KNOWN_CITY_COORDS } from '../../lib/categories';
import { parseGoogleMapsUrl, searchPhotonPlaces } from '../../lib/photon';
import { uploadSpotPhoto } from '../../lib/supabase';
import { NativeDialog } from '../Common/NativeDialog';

interface SpotModalProps {
  open: boolean;
  spot: Spot | null;
  cities: string[];
  defaultCity: string;
  onClose: () => void;
  onSave: (spot: Spot, isNew: boolean) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

export const SpotModal: React.FC<SpotModalProps> = ({
  open,
  spot,
  cities,
  defaultCity,
  onClose,
  onSave,
  onDelete,
}) => {
  const isEditing = Boolean(spot);

  const [name, setName] = useState('');
  const [city, setCity] = useState('');
  const [customCity, setCustomCity] = useState('');
  const [neighborhood, setNeighborhood] = useState('');
  const [category, setCategory] = useState('matcha_coffee');
  const [status, setStatus] = useState<SpotStatus>('wishlist');
  const [favorite, setFavorite] = useState(false);
  const [lat, setLat] = useState('');
  const [lng, setLng] = useState('');
  const [hours, setHours] = useState('');
  const [visitDate, setVisitDate] = useState('');
  const [notes, setNotes] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');

  // Photon search
  const [geoQuery, setGeoQuery] = useState('');
  const [geoResults, setGeoResults] = useState<PhotonResult[]>([]);
  const [geoLoading, setGeoLoading] = useState(false);
  const [geoMessage, setGeoMessage] = useState('');
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Photo upload & submit
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!open) return;
    setErrorMsg('');
    setGeoQuery('');
    setGeoResults([]);
    setGeoMessage('');
    setCustomCity('');

    if (spot) {
      setName(spot.name);
      setCity(spot.city);
      setNeighborhood(spot.neighborhood);
      setCategory(spot.category || 'other');
      setStatus(spot.status);
      setFavorite(spot.favorite);
      setLat(spot.lat ? String(spot.lat) : '');
      setLng(spot.lng ? String(spot.lng) : '');
      setHours(spot.hours);
      setVisitDate(spot.visitDate);
      setNotes(spot.notes);
      setPhotoUrl(spot.photoUrl);
    } else {
      const initialCity = defaultCity && defaultCity !== 'all' ? defaultCity : cities[0] || 'Tokyo';
      setName('');
      setCity(initialCity);
      setNeighborhood('');
      setCategory('matcha_coffee');
      setStatus('wishlist');
      setFavorite(false);
      setLat('');
      setLng('');
      setHours('');
      setVisitDate('');
      setNotes('');
      setPhotoUrl('');
    }
  }, [open, spot, defaultCity, cities]);

  const handleGeoInputChange = (value: string) => {
    setGeoQuery(value);
    setGeoMessage('');

    const parsedMaps = parseGoogleMapsUrl(value);
    if (parsedMaps) {
      if (parsedMaps.name && !name) setName(parsedMaps.name);
      setLat(String(parsedMaps.lat));
      setLng(String(parsedMaps.lng));
      setGeoResults([]);
      setGeoMessage('Coordinates extracted from Google Maps link.');
      return;
    }

    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (value.trim().length < 2) {
      setGeoResults([]);
      return;
    }

    debounceRef.current = setTimeout(async () => {
      setGeoLoading(true);
      const effectiveCity = (city === '__custom__' ? customCity : city).trim().toLowerCase();
      const coords = KNOWN_CITY_COORDS[effectiveCity];
      const bias = coords ? { lat: coords[0], lng: coords[1] } : null;
      const results = await searchPhotonPlaces(value, bias);
      setGeoResults(results);
      setGeoLoading(false);
    }, 320);
  };

  const handleSelectPhotonResult = (res: PhotonResult) => {
    setName(res.name);
    if (res.city) {
      const matched = cities.find((c) => c.toLowerCase() === res.city.toLowerCase());
      if (matched) {
        setCity(matched);
        setCustomCity('');
      } else {
        setCity('__custom__');
        setCustomCity(res.city);
      }
    }
    if (res.neighborhood) setNeighborhood(res.neighborhood);
    if (res.category && res.category !== 'other') setCategory(res.category);
    setLat(res.lat.toFixed(6));
    setLng(res.lng.toFixed(6));
    setGeoResults([]);
    setGeoQuery('');
    setGeoMessage(`Pinned: ${res.formattedAddress || res.name}`);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setErrorMsg('');
    setUploadingPhoto(true);
    try {
      const publicUrl = await uploadSpotPhoto(file, name || 'spot');
      setPhotoUrl(publicUrl);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Photo upload failed.');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    const resolvedCity = (city === '__custom__' ? customCity : city).trim();
    if (!name.trim()) {
      setErrorMsg('Please enter a spot name.');
      return;
    }
    if (!resolvedCity) {
      setErrorMsg('Please select or enter a city.');
      return;
    }
    if (photoUrl.trim().startsWith('data:')) {
      setErrorMsg('Base64 data URLs are not permitted. Upload the photo via the file picker.');
      return;
    }

    const parsedLat = parseFloat(lat);
    const parsedLng = parseFloat(lng);

    const payload: Spot = {
      id: spot?.id || `spot-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name: name.trim(),
      city: resolvedCity,
      neighborhood: neighborhood.trim(),
      category,
      status,
      favorite,
      lat: Number.isNaN(parsedLat) ? 0 : parsedLat,
      lng: Number.isNaN(parsedLng) ? 0 : parsedLng,
      hours: hours.trim(),
      notes: notes.trim(),
      visitDate: visitDate.trim(),
      photoUrl: photoUrl.trim(),
    };

    setSaving(true);
    try {
      await onSave(payload, !isEditing);
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not save spot.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteClick = async () => {
    if (!spot) return;
    if (!window.confirm(`Delete "${spot.name}" from your Field Guide?`)) return;
    setDeleting(true);
    setErrorMsg('');
    try {
      await onDelete(spot.id);
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not delete spot.');
    } finally {
      setDeleting(false);
    }
  };

  const cityOptions = Array.from(new Set([...cities, ...(spot?.city ? [spot.city] : [])])).sort((a, b) =>
    a.localeCompare(b)
  );

  return (
    <NativeDialog
      open={open}
      onClose={onClose}
      overline={isEditing ? 'EDIT RECORD' : 'NEW RECORD'}
      title={isEditing ? spot?.name || 'Edit Spot' : 'Add Spot'}
      subtitle="Search via Photon geocoding or paste a Google Maps URL to auto-fill coordinates."
      maxWidth={620}
    >
      <form className="fg-modal-form" onSubmit={handleSubmit}>
        <div className="fg-geo-search-box">
          <div className="form-field">
            <label htmlFor="fg-geo-search">Place Search (Photon / Google Maps URL)</label>
            <div className="fg-search-input-wrap">
              <Search size={14} className="fg-input-icon" />
              <input
                id="fg-geo-search"
                type="text"
                className="archival-input fg-input-with-icon"
                placeholder="Search e.g. 'Glitch Coffee Tokyo' or paste Google Maps link..."
                value={geoQuery}
                onChange={(e) => handleGeoInputChange(e.target.value)}
              />
              {geoLoading && <Loader2 size={14} className="fg-input-spinner" />}
            </div>
          </div>

          {geoMessage && <div className="fg-geo-message font-mono">{geoMessage}</div>}

          {geoResults.length > 0 && (
            <ul className="fg-geo-dropdown">
              {geoResults.map((res, idx) => (
                <li key={`${res.lat}-${res.lng}-${idx}`}>
                  <button
                    type="button"
                    className="fg-geo-option"
                    onClick={() => handleSelectPhotonResult(res)}
                  >
                    <MapPin size={13} />
                    <div>
                      <div className="fg-geo-option-name">{res.name}</div>
                      {res.formattedAddress && (
                        <div className="fg-geo-option-sub font-mono">{res.formattedAddress}</div>
                      )}
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="form-field">
          <label htmlFor="fg-spot-name">Spot Name *</label>
          <input
            id="fg-spot-name"
            type="text"
            className="archival-input"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Koffee Mameya"
          />
        </div>

        <div className="form-grid-2">
          <div className="form-field">
            <label htmlFor="fg-spot-city">City / Destination *</label>
            <select
              id="fg-spot-city"
              className="archival-select"
              value={city}
              onChange={(e) => setCity(e.target.value)}
            >
              {cityOptions.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
              <option value="__custom__">+ Add New City...</option>
            </select>
            {city === '__custom__' && (
              <input
                type="text"
                className="archival-input"
                placeholder="Enter new city name"
                value={customCity}
                onChange={(e) => setCustomCity(e.target.value)}
                required
              />
            )}
          </div>

          <div className="form-field">
            <label htmlFor="fg-spot-neighborhood">Neighborhood</label>
            <input
              id="fg-spot-neighborhood"
              type="text"
              className="archival-input"
              value={neighborhood}
              onChange={(e) => setNeighborhood(e.target.value)}
              placeholder="e.g. Omotesando"
            />
          </div>
        </div>

        <div className="form-grid-2">
          <div className="form-field">
            <label htmlFor="fg-spot-category">Category</label>
            <select
              id="fg-spot-category"
              className="archival-select"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              {CATEGORIES.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.code} — {cat.label}
                </option>
              ))}
            </select>
          </div>

          <div className="form-field">
            <label htmlFor="fg-spot-status">Status</label>
            <div className="fg-status-fav-row">
              <select
                id="fg-spot-status"
                className="archival-select"
                value={status}
                onChange={(e) => setStatus(e.target.value as SpotStatus)}
              >
                <option value="wishlist">Wishlist</option>
                <option value="visited">Visited</option>
              </select>
              <button
                type="button"
                className={`fg-fav-toggle ${favorite ? 'is-fav' : ''}`}
                onClick={() => setFavorite((f) => !f)}
                title={favorite ? 'Remove from Favorites' : 'Mark as Favorite'}
                aria-pressed={favorite}
              >
                <Star size={15} fill={favorite ? 'currentColor' : 'none'} />
              </button>
            </div>
          </div>
        </div>

        <div className="form-grid-2">
          <div className="form-field">
            <label htmlFor="fg-spot-lat">Latitude</label>
            <input
              id="fg-spot-lat"
              type="text"
              inputMode="decimal"
              className="archival-input font-mono"
              value={lat}
              onChange={(e) => setLat(e.target.value)}
              placeholder="35.6654"
            />
          </div>
          <div className="form-field">
            <label htmlFor="fg-spot-lng">Longitude</label>
            <input
              id="fg-spot-lng"
              type="text"
              inputMode="decimal"
              className="archival-input font-mono"
              value={lng}
              onChange={(e) => setLng(e.target.value)}
              placeholder="139.7125"
            />
          </div>
        </div>

        <div className="form-grid-2">
          <div className="form-field">
            <label htmlFor="fg-spot-hours">Hours</label>
            <input
              id="fg-spot-hours"
              type="text"
              className="archival-input"
              value={hours}
              onChange={(e) => setHours(e.target.value)}
              placeholder="e.g. Daily 10:00–18:00"
            />
          </div>
          <div className="form-field">
            <label htmlFor="fg-spot-visit-date">Visit Date</label>
            <input
              id="fg-spot-visit-date"
              type="date"
              className="archival-input"
              value={visitDate}
              onChange={(e) => setVisitDate(e.target.value)}
            />
          </div>
        </div>

        <div className="form-field">
          <label htmlFor="fg-spot-notes">Notes</label>
          <textarea
            id="fg-spot-notes"
            className="archival-textarea"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="What to order, atmosphere, tips..."
          />
        </div>

        <div className="form-field">
          <label>Photo (Compressed &amp; Stored in Supabase Storage)</label>
          <div className="fg-photo-controls">
            <label className="archival-btn-secondary fg-upload-label">
              {uploadingPhoto ? <Loader2 size={13} className="fg-spin" /> : <Upload size={13} />}
              {uploadingPhoto ? 'Uploading...' : 'Upload Photo'}
              <input
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                disabled={uploadingPhoto}
                hidden
              />
            </label>
            <input
              type="url"
              className="archival-input"
              placeholder="Or paste HTTPS image URL..."
              value={photoUrl}
              onChange={(e) => setPhotoUrl(e.target.value)}
            />
          </div>

          {photoUrl && !photoUrl.startsWith('data:') && (
            <div className="fg-photo-preview">
              <img src={photoUrl} alt="Spot preview" referrerPolicy="no-referrer" />
              <button
                type="button"
                className="fg-photo-remove"
                onClick={() => setPhotoUrl('')}
                title="Remove photo"
                aria-label="Remove photo"
              >
                <X size={14} />
              </button>
            </div>
          )}
        </div>

        {errorMsg && <div className="fg-form-error">{errorMsg}</div>}

        <div className="fg-modal-footer">
          {isEditing ? (
            <button
              type="button"
              className="archival-btn-danger"
              onClick={handleDeleteClick}
              disabled={deleting || saving}
            >
              <Trash2 size={13} />
              {deleting ? 'Deleting...' : 'Delete'}
            </button>
          ) : (
            <span />
          )}

          <div className="fg-modal-footer-right">
            <button type="button" className="archival-btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button
              type="submit"
              className="archival-btn-primary"
              disabled={saving || uploadingPhoto}
            >
              {saving ? 'Saving...' : isEditing ? 'Save Changes' : 'Add Spot'}
            </button>
          </div>
        </div>
      </form>
    </NativeDialog>
  );
};
