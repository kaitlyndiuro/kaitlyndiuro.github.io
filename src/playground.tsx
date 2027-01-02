import { copy } from './copy';
import { projects } from './projects';
import type { Project } from './projects';
import { trackAnalyticsEvent } from './analytics';
import { BeakerIcon } from './icons';
import { renderPage } from './renderPage';
import { Footer, Header, SectionLinks, SkipLink } from './SiteParts';

function PlaygroundHeader() {
  return (
    <Header brandUrl="../">
      <a href="../">{copy.navigation.home}</a>
      <SectionLinks homeUrl="../" />
    </Header>
  );
}

/*
 * Small text looks jagged when the browser has to shrink a large picture a lot. Each
 * screenshot comes in three sizes, so the browser can pick the one that fits the screen:
 * 240 for an ordinary monitor, and 480 or 720 for sharper screens like a phone's.
 */
function Screenshot({ name, alt }: Project['screenshots'][number]) {
  const file = (width: number) => `../images/playground/${name}-${width}.png`;
  return (
    <img
      src={file(720)}
      srcSet={`${file(240)} 240w, ${file(480)} 480w, ${file(720)} 720w`}
      sizes="240px"
      alt={alt}
      width="720"
      height="1565"
      loading="lazy"
    />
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
            <Screenshot key={shot.name} {...shot} />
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
      <PlaygroundHeader />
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
