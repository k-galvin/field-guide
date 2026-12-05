import React from 'react';
import './Spine.scss';

interface SpineProps {
  currentViewLabel: string;
}

export const Spine: React.FC<SpineProps> = ({ currentViewLabel }) => {
  return (
    <aside className="fg-archival-spine" aria-label="Archival Spine">
      <div className="spine-texture-primary" />
      <div className="spine-texture-secondary" />

      <div className="spine-top">
        <div className="accent-dot" />
        <h1 className="spine-logo">ARCHIVAL</h1>
        <span className="archival-overline text-accent spine-sub">FIELD GUIDE</span>
      </div>

      <div className="spine-center">
        <span className="spine-edition">VOL. 02 // CITIES &amp; PLACES</span>
      </div>

      <div className="spine-bottom">
        <span className="spine-current-view">{currentViewLabel.toUpperCase()}</span>
        <span className="spine-catalog-code">ARC-FG</span>
      </div>
    </aside>
  );
};
