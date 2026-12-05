import React, { useEffect, useState } from 'react';
import { ExternalLink, Pencil, Star, CheckCircle2, Bookmark } from 'lucide-react';
import { Spot, ViewMode } from '../../types';
import { CATEGORY_MAP, generateGoogleMapsPlaceUrl } from '../../lib/categories';

interface SpotCardProps {
  spot: Spot;
  viewMode: ViewMode;
  isActive: boolean;
  showCity: boolean;
  readOnly: boolean;
  canEdit: boolean;
  onFocus: (spot: Spot) => void;
  onEdit: (spot: Spot) => void;
}

export const SpotCard: React.FC<SpotCardProps> = ({
  spot,
  viewMode,
  isActive,
  showCity,
  readOnly,
  canEdit,
  onFocus,
  onEdit,
}) => {
  const cat = CATEGORY_MAP.get(spot.category);
  const mapsUrl = generateGoogleMapsPlaceUrl(spot);
  const allowEdit = !readOnly && canEdit;
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [spot.photoUrl]);

  if (viewMode === 'compact') {
    return (
      <article
        className={`fg-spot-row ${isActive ? 'is-active' : ''}`}
        onClick={() => onFocus(spot)}
      >
        <div className="fg-spot-row-main">
          <span
            className="fg-spot-cat-icon"
            dangerouslySetInnerHTML={{ __html: cat?.iconSvg || '' }}
            aria-hidden="true"
          />
          <div className="fg-spot-row-text">
            <div className="fg-spot-row-title-line">
              <h3 className="fg-spot-name">{spot.name}</h3>
              {spot.favorite && <Star size={12} className="fg-fav-icon" fill="currentColor" />}
            </div>
            <div className="fg-spot-meta font-mono">
              <span>{cat?.label || 'Spot'}</span>
              {spot.neighborhood && <span>· {spot.neighborhood}</span>}
              {showCity && spot.city && <span>· {spot.city}</span>}
            </div>
          </div>
        </div>
        <div className="fg-spot-row-actions" onClick={(e) => e.stopPropagation()}>
          <span className={`fg-status-pill ${spot.status}`}>
            {spot.status === 'visited' ? 'Visited' : 'Wishlist'}
          </span>
          <a
            href={mapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="fg-icon-btn"
            title="Open in Google Maps"
            aria-label={`Open ${spot.name} in Google Maps`}
          >
            <ExternalLink size={14} />
          </a>
          {allowEdit && (
            <button
              type="button"
              className="fg-icon-btn"
              onClick={() => onEdit(spot)}
              title="Edit spot"
              aria-label={`Edit ${spot.name}`}
            >
              <Pencil size={14} />
            </button>
          )}
        </div>
      </article>
    );
  }

  return (
    <article
      className={`fg-spot-card ${isActive ? 'is-active' : ''}`}
      onClick={() => onFocus(spot)}
    >
      {spot.photoUrl && !imgFailed && (
        <div className="fg-spot-card-media">
          <img
            src={spot.photoUrl}
            alt={spot.name}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
          />
        </div>
      )}

      <div className="fg-spot-card-body">
        <div className="fg-spot-card-top">
          <span className="fg-spot-cat-badge font-mono">
            <span
              className="fg-spot-cat-icon"
              dangerouslySetInnerHTML={{ __html: cat?.iconSvg || '' }}
              aria-hidden="true"
            />
            {cat?.label || 'Spot'}
          </span>

          <div className="fg-spot-card-badges">
            {spot.favorite && (
              <span className="fg-fav-badge" title="Favorite">
                <Star size={12} fill="currentColor" />
              </span>
            )}
            <span className={`fg-status-pill ${spot.status}`}>
              {spot.status === 'visited' ? <CheckCircle2 size={11} /> : <Bookmark size={11} />}
              {spot.status === 'visited' ? 'Visited' : 'Wishlist'}
            </span>
          </div>
        </div>

        <h3 className="fg-spot-name">{spot.name}</h3>

        {(spot.neighborhood || (showCity && spot.city)) && (
          <div className="fg-spot-location font-mono">
            {[spot.neighborhood, showCity ? spot.city : ''].filter(Boolean).join(' // ')}
          </div>
        )}

        {spot.notes && <p className="fg-spot-notes">{spot.notes}</p>}

        <div className="fg-spot-card-footer" onClick={(e) => e.stopPropagation()}>
          <a
            href={mapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="fg-text-link font-mono"
          >
            Google Maps <ExternalLink size={11} />
          </a>

          {allowEdit && (
            <button
              type="button"
              className="fg-text-link fg-text-link--muted font-mono"
              onClick={() => onEdit(spot)}
            >
              <Pencil size={11} /> Edit
            </button>
          )}
        </div>
      </div>
    </article>
  );
};
