import React from 'react';
import { useTranslation } from 'react-i18next';
import './ResourceCard.css';

// Helper to normalize string or array values into non-empty trimmed strings
function normalizeFieldItems(value) {
  if (!value) return [];
  if (Array.isArray(value)) {
    return value.map((item) => String(item).trim()).filter(Boolean);
  }
  if (typeof value === 'string' && value.trim() !== '') {
    return value
      .split(/[\n,]+/)
      .map((item) => item.trim())
      .filter(Boolean);
  }
  return [];
}

export default function ResourceCard({ resource, descKey }) {
  const { t } = useTranslation();

  const updatedDate = resource.updated_at || resource.updatedAt || resource.last_updated;

  // Helper to safely render categories whether they are a string or an array
  const renderCategories = () => {
    if (!resource.category) return null;
    const cats = Array.isArray(resource.category) ? resource.category : [resource.category];
    return cats.map((cat, idx) => (
      <span key={idx} className="card-meta-badge">{cat}</span>
    ));
  };

  // Safely normalize website data whether it's an array, a comma-separated string, or a single string
  const rawWebsites = Array.isArray(resource.website)
    ? resource.website
    : typeof resource.website === 'string' && resource.website.trim() !== ''
    ? resource.website.split(',').map((w) => w.trim()).filter(Boolean)
    : typeof resource.websites === 'string' && resource.websites.trim() !== '' // fallback if plural in JSON
    ? resource.websites.split(',').map((w) => w.trim()).filter(Boolean)
    : Array.isArray(resource.websites)
    ? resource.websites
    : [];

  // Ensure all URLs have a valid https:// prefix
  const websites = rawWebsites.map((url) =>
    /^https?:\/\//i.test(url) ? url : `https://${url}`
  );

  // Normalize Location / Meeting Place and Meeting Time fields (supports string or array)
  const meetingPlaces = normalizeFieldItems(
    resource.location ?? resource.meeting_place ?? resource.meetingPlace
  );
  const meetingTimes = normalizeFieldItems(
    resource.meeting_time ?? resource.meetingTime
  );

  // Helper to render POCs (handles string, array of strings, or objects with name/title)
  const renderPocs = () => {
    if (!resource.poc) return null;
    const pocs = Array.isArray(resource.poc) ? resource.poc : [resource.poc];

    return pocs.map((p, idx) => {
      let displayText = '';
      if (typeof p === 'object' && p !== null) {
        displayText = p.title ? `${p.name}: ${p.title}` : p.name;
      } else {
        displayText = p;
      }
      return (
        <span key={idx} className="poc-item">
          {displayText}
          {idx < pocs.length - 1 ? ', ' : ''}
        </span>
      );
    });
  };

  // Helper to render phones (handles single string or array of strings)
  const renderPhones = () => {
    if (!resource.phone) return null;
    const phones = Array.isArray(resource.phone) ? resource.phone : [resource.phone];

    return phones.map((phone, idx) => (
      <span key={idx} className="phone-item">
        <a href={`tel:${phone}`} className="nav-link">{phone}</a>
        {idx < phones.length - 1 ? ', ' : ''}
      </span>
    ));
  };

  // Helper to render emails (handles single string or array of strings)
  const renderEmails = () => {
    if (!resource.email) return null;
    const emails = Array.isArray(resource.email) ? resource.email : [resource.email];

    return emails.map((email, idx) => (
      <span key={idx} className="email-item">
        <a href={`mailto:${email}`} className="nav-link resource-email-anchor">
          {email}
        </a>
        {idx < emails.length - 1 ? ', ' : ''}
      </span>
    ));
  };

  return (
    <article className="horizontal-row-card">
      <div className="card-content-stack">

        {/* Header Row: Title & Categories (Supports multiple tags) */}
        <header className="card-header-row">
          <h3 className="card-title-highlight">{resource.name}</h3>
          <div className="card-badge-container">
            {renderCategories()}
          </div>
        </header>

        {/* Delicate Shared Structural Divider Line */}
        <hr className="card-divider-line" />

        {/* Body and Metadata Info Area */}
        <div className="card-body-block">

          {/* Main Description text using localized key strings */}
          <p className="card-description-body">
            {resource[descKey] || resource.desc_en || t('common:fallbacks.no_description')}
          </p>

          {/* Contact & Meeting Details Footnote Layout */}
          <div className="card-footer-meta resource-contact-list">
            {meetingPlaces.length > 0 && (
              <div className="meeting-place-item">
                <strong>{t('common:contact_labels.meeting_place', 'Meeting Place')}:</strong>{' '}
                {meetingPlaces.join(', ')}
              </div>
            )}
            {meetingTimes.length > 0 && (
              <div className="meeting-time-item">
                <strong>{t('common:contact_labels.meeting_time', 'Meeting Time')}:</strong>{' '}
                {meetingTimes.join(', ')}
              </div>
            )}
            {resource.poc && (
              <div>
                <strong>{t('common:contact_labels.poc')}:</strong> {renderPocs()}
              </div>
            )}
            {resource.phone && (
              <div>
                <strong>{t('common:contact_labels.phone')}:</strong> {renderPhones()}
              </div>
            )}
            {resource.email && (
              <div>
                <strong>{t('common:contact_labels.email')}:</strong> {renderEmails()}
              </div>
            )}
          </div>

          {/* Bottom Footer Row: Action Buttons (Only when website exists) & Subtle Updated Date */}
          <div className="resource-card-bottom-row">
            {websites.length > 0 && (
              <div className="resource-action-container">
                {websites.map((url, idx) => (
                  <a
                    key={`${url}-${idx}`}
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-action-primary resource-visit-btn"
                  >
                    {websites.length > 1
                      ? `${t('common:buttons.visit_website')} ${idx + 1}`
                      : t('common:buttons.visit_website')}
                  </a>
                ))}
              </div>
            )}

            <span className="resource-updated-date">
              {updatedDate
                ? `${t('common:labels.updated', 'Updated')}: ${updatedDate}`
                : t('common:labels.unverified', 'Unverified: Details may be out of date')}
            </span>
          </div>

        </div>

      </div>
    </article>
  );
}