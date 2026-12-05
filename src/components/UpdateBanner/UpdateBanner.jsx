import React, { useState, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import './UpdateBanner.css';

const DISMISS_STORAGE_KEY = 'mcoco_update_banner_dismissed';
const RETRACT_DURATION_MS = 700;

export default function UpdateBanner() {
  const { t } = useTranslation();
  const [isRendered, setIsRendered] = useState(() => {
    return sessionStorage.getItem(DISMISS_STORAGE_KEY) !== 'true';
  });
  const [isClosing, setIsClosing] = useState(false);
  const timeoutRef = useRef(null);

  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  if (!isRendered) return null;

  const handleDismiss = () => {
    if (isClosing) return;
    sessionStorage.setItem(DISMISS_STORAGE_KEY, 'true');
    setIsClosing(true);

    timeoutRef.current = setTimeout(() => {
      setIsRendered(false);
    }, RETRACT_DURATION_MS);
  };

  return (
    <aside
      className={`update-banner ${isClosing ? 'update-banner--closing' : ''}`}
      role="note"
      aria-hidden={isClosing}
    >
      <button
        type="button"
        className="update-banner-close"
        onClick={handleDismiss}
        disabled={isClosing}
        aria-label={t('common:buttons.close', 'Close banner')}
      >
        ×
      </button>

      <div className="update-banner-inner">
        <p className="update-banner-heading">
          {t('resources:update_banner.heading')}
        </p>
        <p className="update-banner-subtext">
          <Link to="/contact" className="update-banner-link">
            {t('resources:update_banner.link_text')}
          </Link>{' '}
          {t('resources:update_banner.subtext_suffix')}
        </p>
      </div>
    </aside>
  );
}