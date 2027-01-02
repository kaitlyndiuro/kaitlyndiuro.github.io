import type { ReactNode } from 'react';
import { copy } from './copy';
import { roles } from './resume';
import { TestimonialCarousel } from './TestimonialCarousel';
import { AnimatedHeadline } from './AnimatedHeadline';
import { trackAnalyticsEvent } from './analytics';
import { trackSections } from './sectionTracking';
import { BeakerIcon, DownloadIcon } from './icons';
import { renderPage } from './renderPage';
import { Footer, Header, LinkedInLink, SectionLinks, SkipLink } from './SiteParts';

// The place is recorded with each click, to show which link people use.
function PlaygroundLink({
  place,
  className,
  children,
}: {
  place: 'menu' | 'top_button';
  className?: string;
  children: ReactNode;
}) {
  return (
    <a
      className={className}
      href="./playground/"
      onClick={() => trackAnalyticsEvent('playground_click', place)}
    >
      {children}
    </a>
  );
}

function HomeHeader() {
  return (
    <Header brandUrl="#top">
      <SectionLinks />
      <PlaygroundLink place="menu">{copy.navigation.playground}</PlaygroundLink>
    </Header>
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
          <LinkedInLink place="top_button" className="button button-primary">
            {copy.hero.linkedin}
          </LinkedInLink>
          <a
            className="button button-secondary"
            href="./Kaitlyn_Diuro_Resume_Website.pdf"
            aria-label={copy.accessibility.downloadResume}
            download="Kaitlyn_Diuro_Resume_Website.pdf"
            onClick={() => trackAnalyticsEvent('resume_download')}
          >
            {copy.hero.resume} <DownloadIcon />
          </a>
          <PlaygroundLink place="top_button" className="button button-secondary">
            {copy.hero.playground} <BeakerIcon />
          </PlaygroundLink>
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

function App() {
  return (
    <>
      <SkipLink />
      <HomeHeader />
      <main className="container" id="main">
        <Hero />
        <Experience />
        <Skills />
        <Education />
      </main>
      <Footer />
    </>
  );
}

renderPage(<App />);
trackSections();
