import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { copy } from './copy';
import { roles } from './resume';
import { TestimonialCarousel } from './TestimonialCarousel';
import { PrivacyPreferences } from './PrivacyPreferences';
import { AnimatedHeadline } from './AnimatedHeadline';
import {
  handleAnalyticsStorage,
  initializeAnalytics,
  recheckAnalytics,
  trackAnalyticsEvent,
} from './analytics';
import './styles.css';

const linkedinUrl = 'https://www.linkedin.com/in/kaitlyndiuro';

function Header() {
  return (
    <header className="site-header">
      <div className="container header-inner">
        <a className="brand" href="#top" aria-label={copy.accessibility.homeLink}>
          {copy.identity.initials}
          <span>.</span>
        </a>
        <nav aria-label={copy.navigation.ariaLabel}>
          <a href="#experience">{copy.navigation.experience}</a>
          <a href="#skills">{copy.navigation.skills}</a>
          <a href="#education">{copy.navigation.education}</a>
          <a
            href={linkedinUrl}
            target="_blank"
            rel="noreferrer"
            onClick={() => trackAnalyticsEvent('linkedin_click')}
          >
            {copy.navigation.linkedin} <span aria-hidden="true">↗</span>
          </a>
        </nav>
      </div>
    </header>
  );
}

function Hero() {
  return (
    <section className="hero" id="top" aria-labelledby="page-title">
      <div className="hero-copy">
        <p className="section-label">{copy.identity.role}</p>
        <h1 id="page-title">
          {copy.identity.name}
          <span>.</span>
        </h1>
        <p className="headline">
          {copy.hero.headlineFirst}
          <br className="desktop-break" /> {copy.hero.headlineSecond}
        </p>
        <AnimatedHeadline />
        <p className="intro">{copy.hero.introduction}</p>
        <div className="actions">
          <a
            className="button button-primary"
            href={linkedinUrl}
            target="_blank"
            rel="noreferrer"
            onClick={() => trackAnalyticsEvent('linkedin_click')}
          >
            {copy.hero.connectOnLinkedIn} <span aria-hidden="true">↗</span>
          </a>
          <a
            className="button button-secondary"
            href="./Kaitlyn_Diuro_Resume_Website.pdf"
            download="Kaitlyn_Diuro_Resume_Website.pdf"
            onClick={() => trackAnalyticsEvent('resume_download')}
          >
            {copy.hero.downloadResume}
          </a>
        </div>
      </div>
      <div className="hero-aside">
        <img
          className="portrait"
          src="./images/kaitlyn-diuro.jpg"
          alt={copy.accessibility.portraitAlt}
          width="700"
          height="933"
        />
      </div>
    </section>
  );
}

function SectionHeading({
  id,
  number,
  label,
  title,
}: {
  id: string;
  number: string;
  label: string;
  title: string;
}) {
  return (
    <div className="section-heading">
      <p className="section-label">
        <span>{number}</span> / {label}
      </p>
      <h2 id={id}>{title}</h2>
    </div>
  );
}

function Experience() {
  return (
    <section className="section" id="experience" aria-labelledby="experience-title">
      <SectionHeading {...copy.sections.experience} />
      <div className="timeline">
        {roles.map((role) => (
          <article className="role" key={`${role.title}-${role.dates}`}>
            <div className="role-meta">
              <span className="date">{role.dates}</span>
              <h3>{role.title}</h3>
              <p className="company">{role.company}</p>
              {role.testimonials && (
                <TestimonialCarousel
                  roleLabel={role.testimonials.roleLabel}
                  testimonials={role.testimonials.items}
                />
              )}
            </div>
            <ul className="role-details">
              {role.bullets.map((bullet) => (
                <li key={bullet}>{bullet}</li>
              ))}
            </ul>
          </article>
        ))}
      </div>
    </section>
  );
}

function Skills() {
  return (
    <section className="section" id="skills" aria-labelledby="skills-title">
      <SectionHeading {...copy.sections.skills} />
      <div className="skills-grid">
        {copy.skills.map(({ title, items }) => (
          <article className="skill-card" key={title}>
            <h3>{title}</h3>
            <ul>
              {items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </article>
        ))}
      </div>
    </section>
  );
}

function Education() {
  return (
    <section className="section" id="education" aria-labelledby="education-title">
      <SectionHeading {...copy.sections.education} />
      <article className="education-card">
        <div className="education-school">
          <h3>{copy.education.university}</h3>
          <p>{copy.education.degree}</p>
          <span className="date">{copy.education.graduationDate}</span>
        </div>
        <ul>
          {copy.education.honors.map((honor) => (
            <li key={honor}>{honor}</li>
          ))}
        </ul>
      </article>
    </section>
  );
}

function Footer() {
  return (
    <footer className="site-footer">
      <span className="footer-name">{copy.identity.name}</span>
      <div className="footer-links">
        <a
          href={linkedinUrl}
          target="_blank"
          rel="noreferrer"
          onClick={() => trackAnalyticsEvent('linkedin_click')}
        >
          {copy.navigation.linkedin} <span aria-hidden="true">↗</span>
        </a>
        <PrivacyPreferences />
      </div>
    </footer>
  );
}

function App() {
  return (
    <>
      <a className="skip-link" href="#main">
        {copy.accessibility.skipToContent}
      </a>
      <Header />
      <main className="container" id="main">
        <Hero />
        <Experience />
        <Skills />
        <Education />
      </main>
      <div className="container">
        <Footer />
      </div>
    </>
  );
}

const rootElement = document.getElementById('root');
if (!rootElement) throw new Error('Missing #root element.');

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

void initializeAnalytics();

/*
 * The visitor's choice can change after the page loads, so check again when:
 * - another tab changes the saved choice (storage)
 * - the page is shown again, such as with the back button (pageshow)
 * - the visitor switches back to this tab (visibilitychange)
 */
window.addEventListener('storage', handleAnalyticsStorage);
window.addEventListener('pageshow', recheckAnalytics);
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') recheckAnalytics();
});
