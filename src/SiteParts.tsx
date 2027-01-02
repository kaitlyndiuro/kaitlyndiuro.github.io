/*
 * Pieces that appear on every page of the site.
 */
import type { ReactNode } from 'react';
import { copy } from './copy';
import { Menu } from './Menu';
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

const menuSections = ['experience', 'skills', 'education'] as const;

// Menu links to the sections of the home page. Other pages pass the way back to it.
export function SectionLinks({ homeUrl = '' }: { homeUrl?: string }) {
  return menuSections.map((section) => (
    <a
      key={section}
      href={`${homeUrl}#${section}`}
      onClick={() => trackAnalyticsEvent('menu_click', section)}
    >
      {copy.navigation[section]}
    </a>
  ));
}

// The bar at the top of every page. Each page passes its own links, and LinkedIn comes last.
export function Header({ brandUrl, children }: { brandUrl: string; children: ReactNode }) {
  return (
    <header className="site-header">
      <div className="container header-inner">
        <a className="brand" href={brandUrl} aria-label={copy.accessibility.homeLink}>
          {copy.identity.initials}
          <span>.</span>
        </a>
        <Menu>
          {children}
          <LinkedInLink place="menu">{copy.navigation.linkedin}</LinkedInLink>
        </Menu>
      </div>
    </header>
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
