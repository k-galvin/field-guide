import React, { useMemo, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { Spot } from '../../types';
import { CATEGORY_MAP } from '../../lib/categories';
import { NativeDialog } from '../Common/NativeDialog';

interface ShareModalProps {
  open: boolean;
  city: string;
  spots: Spot[];
  onClose: () => void;
}

export const ShareModal: React.FC<ShareModalProps> = ({ open, city, spots, onClose }) => {
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedText, setCopiedText] = useState(false);

  const shareUrl = useMemo(() => {
    if (typeof window === 'undefined') return '';
    const base = `${window.location.origin}${window.location.pathname}`;
    if (!city || city === 'all') return base;
    return `${base}?guide=${encodeURIComponent(city)}`;
  }, [city]);

  const plainTextGuide = useMemo(() => {
    const title = city && city !== 'all' ? `${city.toUpperCase()} — FIELD GUIDE` : 'ARCHIVAL FIELD GUIDE';
    const grouped = new Map<string, Spot[]>();
    for (const s of spots) {
      const cat = CATEGORY_MAP.get(s.category)?.label || 'Other';
      const list = grouped.get(cat) || [];
      list.push(s);
      grouped.set(cat, list);
    }

    const lines: string[] = [title, ''];
    for (const [catLabel, list] of grouped.entries()) {
      lines.push(`[${catLabel.toUpperCase()}]`);
      for (const s of list) {
        const star = s.favorite ? '★ ' : '';
        const hood = s.neighborhood ? ` (${s.neighborhood})` : '';
        const note = s.notes ? ` — ${s.notes}` : '';
        lines.push(`• ${star}${s.name}${hood}${note}`);
      }
      lines.push('');
    }
    return lines.join('\n').trim();
  }, [city, spots]);

  const handleCopy = async (text: string, type: 'link' | 'text') => {
    try {
      await navigator.clipboard.writeText(text);
      if (type === 'link') {
        setCopiedLink(true);
        setTimeout(() => setCopiedLink(false), 2000);
      } else {
        setCopiedText(true);
        setTimeout(() => setCopiedText(false), 2000);
      }
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <NativeDialog
      open={open}
      onClose={onClose}
      overline="SHARE GUIDE"
      title={city && city !== 'all' ? `${city} Field Guide` : 'Share Field Guide'}
      subtitle="Share a read-only link for friends—edit, add, and auth controls are hidden automatically."
      maxWidth={540}
    >
      <div className="fg-modal-form">
        <div className="form-field">
          <label htmlFor="fg-share-url">Read-Only Share Link</label>
          <div className="fg-share-row">
            <input
              id="fg-share-url"
              type="text"
              readOnly
              className="archival-input font-mono"
              value={shareUrl}
              onFocus={(e) => e.currentTarget.select()}
            />
            <button
              type="button"
              className="archival-btn-primary"
              onClick={() => handleCopy(shareUrl, 'link')}
            >
              {copiedLink ? <Check size={13} /> : <Copy size={13} />}
              {copiedLink ? 'Copied' : 'Copy'}
            </button>
          </div>
        </div>

        <div className="form-field">
          <label htmlFor="fg-share-text">Plain Text Summary ({spots.length} spots)</label>
          <textarea
            id="fg-share-text"
            readOnly
            className="archival-textarea font-mono fg-share-textarea"
            value={plainTextGuide}
          />
          <div className="fg-modal-footer">
            <span />
            <button
              type="button"
              className="archival-btn-secondary"
              onClick={() => handleCopy(plainTextGuide, 'text')}
            >
              {copiedText ? <Check size={13} /> : <Copy size={13} />}
              {copiedText ? 'Copied Text' : 'Copy Text Guide'}
            </button>
          </div>
        </div>
      </div>
    </NativeDialog>
  );
};
