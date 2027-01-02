import { copy } from './copy';
import { projects } from './projects';
import type { Project } from './projects';
import { trackAnalyticsEvent } from './analytics';
import { renderPage } from './renderPage';
import { Footer, LinkedInLink, SkipLink } from './SiteParts';

// A beaker, for the works-in-progress label.
function BeakerIcon() {
  return (
    <svg
      className="beaker-icon"
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M9 3h6M10 3v6L4.6 18.2A2 2 0 0 0 6.3 21h11.4a2 2 0 0 0 1.7-2.8L14 9V3M7.5 14.5h9" />
    </svg>
  );
}

function Header() {
  return (
    <header className="site-header">
      <div className="container header-inner">
        <a className="brand" href="../" aria-label={copy.accessibility.homeLink}>
          {copy.identity.initials}
          <span>.</span>
        </a>
        <nav aria-label={copy.navigation.ariaLabel}>
          <a href="../">
            <span aria-hidden="true">←</span> {copy.playground.backToHome}
          </a>
          <LinkedInLink place="menu">{copy.navigation.linkedin}</LinkedInLink>
        </nav>
      </div>
    </header>
  );
}

function ProjectCard({ project }: { project: Project }) {
  const titleId = `${project.id}-title`;
  return (
    <article className="project" aria-labelledby={titleId}>
      <div className="project-top">
        <div>
          <p className="section-label">{project.label}</p>
          <h2 id={titleId}>{project.name}</h2>
          <p className="project-summary">{project.summary}</p>
          <div className="actions">
            <a
              className="button button-primary"
              href={project.liveUrl}
              target="_blank"
              rel="noreferrer"
              onClick={() => trackAnalyticsEvent('project_link_click', `${project.id}_live`)}
            >
              {copy.playground.tryItLive} <span aria-hidden="true">↗</span>
            </a>
            <a
              className="button button-secondary"
              href={project.githubUrl}
              target="_blank"
              rel="noreferrer"
              onClick={() => trackAnalyticsEvent('project_link_click', `${project.id}_github`)}
            >
              {copy.playground.github} <span aria-hidden="true">↗</span>
            </a>
          </div>
        </div>
        <div className="project-screenshots">
          {project.screenshots.map((shot) => (
            <img key={shot.src} {...shot} loading="lazy" />
          ))}
        </div>
      </div>
      <dl className="project-details">
        {project.details.map(({ title, text }) => (
          <div className="project-row" key={title}>
            <dt>{title}</dt>
            <dd>{text}</dd>
          </div>
        ))}
        <div className="project-row">
          <dt>{copy.playground.builtWith}</dt>
          <dd>
            <ul className="project-tools">
              {project.builtWith.map((tool) => (
                <li key={tool}>{tool}</li>
              ))}
            </ul>
          </dd>
        </div>
        <div className="project-row project-in-progress">
          <dt>{copy.playground.stillFiguringOut}</dt>
          <dd>{project.stillFiguringOut}</dd>
        </div>
      </dl>
    </article>
  );
}

function Playground() {
  return (
    <>
      <SkipLink />
      <Header />
      <main className="container" id="main">
        <section className="playground-intro" aria-labelledby="page-title">
          <p className="section-label playground-label">
            <BeakerIcon /> {copy.playground.label}
          </p>
          <h1 id="page-title">
            {copy.playground.title}
            <span>.</span>
          </h1>
          <p className="headline">{copy.playground.introduction}</p>
        </section>
        {projects.map((project) => (
          <ProjectCard key={project.id} project={project} />
        ))}
      </main>
      <Footer />
    </>
  );
}

renderPage(<Playground />);
