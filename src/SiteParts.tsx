/*
 * Pieces that appear on every page of the site.
 */
import type { ReactNode } from 'react';
import { copy } from './copy';
import { PrivacyPreferences } from './PrivacyPreferences';
import { trackAnalyticsEvent } from './analytics';

const linkedinUrl = 'https://www.linkedin.com/in/kaitlyndiuro';

// The place is recorded with each click, to show which link people use.
export function LinkedInLink({
  place,
  className,
  children,
}: {
  place: 'menu' | 'top_button' | 'footer';
  className?: string;
  children: ReactNode;
}) {
  return (
    <a
      className={className}
      href={linkedinUrl}
      target="_blank"
      rel="noreferrer"
      onClick={() => trackAnalyticsEvent('linkedin_click', place)}
    >
      {children} <span aria-hidden="true">↗</span>
    </a>
  );
}

export function SkipLink() {
  return (
    <a className="skip-link" href="#main">
      {copy.accessibility.skipToContent}
    </a>
  );
}

export function Footer() {
  return (
    <div className="container">
      <footer className="site-footer">
        <span className="footer-name">{copy.identity.name}</span>
        <div className="footer-links">
          <LinkedInLink place="footer">{copy.navigation.linkedin}</LinkedInLink>
          <PrivacyPreferences />
        </div>
      </footer>
    </div>
  );
}
