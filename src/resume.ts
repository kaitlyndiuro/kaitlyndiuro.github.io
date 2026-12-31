import { testimonials } from './testimonials';
import type { Testimonial } from './testimonials';

type Role = {
  title: string;
  dates: string;
  company: string;
  bullets: string[];
  testimonials?: { roleLabel: string; items: Testimonial[] };
};

export const roles: Role[] = [
  {
    title: 'Engineer III, Consumer Banking',
    dates: '2021 – 2026',
    company: 'American Express — Remote',
    testimonials: { roleLabel: 'Consumer Banking', items: testimonials.consumerBanking },
    bullets: [
      'Drove adoption of agentic workflows using GitHub Copilot, developing reusable agent skills for requirements analysis, Figma-to-UI validation, API contract verification, browser-based testing with visual and network evidence, pre-PR code audits, and deployment monitoring. Facilitated knowledge sharing and enhanced developer productivity through a living Confluence hub.',
      'Created a self-documenting context engineering framework for AI agents to retain and apply feature context, team conventions, technical decisions, and review feedback across sessions. Leveraged generative AI to produce living technical documentation for developers and product partners, spanning AI workflow guides, visual QA analyses, and architecture and API design.',
      'Delivered high-impact front-end experiences using JavaScript, TypeScript, and React within an enterprise micro-frontend architecture for personal savings and checking customers, spanning wires, money movement, step-up authentication, backup withholding, beneficiaries, trust retitling, and deceased owner journeys. Developed reusable components and integrated with multiple BFF endpoints, with automated testing using Jest and React Testing Library. Partnered closely with product, design, and QA teams throughout feature development while upholding stringent internal design system, accessibility (WCAG), responsive design, and analytics standards. Sustained platform health through security remediation, monorepo maintenance, and dependency and runtime upgrades.',
      'Served as the first UI engineer in Banking to modernize client-side data fetching using an SWR-based framework, engineering backward-compatible caching to enable incremental migration from a legacy platform. Developed a reusable architectural pattern adopted across numerous Banking journeys and serving as a proof of concept for adoption outside Banking.',
      'Led a comprehensive build-readiness review covering the technical design and software architecture of an enhanced wire transfer experience spanning multiple APIs. Documented API orchestration, performance, and error handling, UI behavior, and production observability, including alert thresholds. Presented the proposed architecture to a committee of Staff Engineers.',
      'Commended by managers and colleagues alike for technical rigor, strong ownership, sound judgment, and unwavering advocacy for code quality, accessibility, and long-term maintainability, with a willingness to challenge established processes to drive continuous improvement.',
    ],
  },
  {
    title: 'Engineer I–III, Global Commercial Services',
    dates: '2018 – 2021',
    company: 'American Express — New York, NY',
    bullets: [
      'Served as technical lead for the scrum team during a major merchant financing application modernization, migrating to a React-based micro-frontend architecture and unifying customer and loan views by reusing 13+ shared modules and building only two new ones. Modeled coding and design best practices for junior engineers and presented the architectural approach, component reuse strategies, and results to 50+ engineers.',
      'Selected as the most junior engineer on a fast-paced financial hardship assistance team, contributing to full-stack development across the React UI, Node.js service orchestration layer, and GraphQL endpoint migration to deliver and launch the MVP within a single planning increment.',
      'Partnered with product owners to define features, refine business requirements, and set delivery expectations across commercial lending, merchant financing, financial hardship assistance, and SBA/PPP loan servicing. Developed customer-facing B2B and internal servicing experiences spanning loan activity and payments, account preferences and customer consent, loan search, statements, and servicing communications.',
      'Mentored new hires and interns across engineering teams through pair programming, technical guidance, code reviews, knowledge sharing, and remote onboarding. Supported campus recruiting at Rutgers University, interviewed candidates for open engineering roles, and helped design my director’s interview process.',
      'Received the Global Commercial Services Remarkable Award ("Win as a Team") at a senior leadership town hall (July 2021) for technical leadership during the application migration, mentoring engineers, and fostering an inclusive, collaborative culture.',
    ],
  },
  {
    title: 'Technology Intern',
    dates: 'Summer 2017',
    company: 'American Express — New York, NY',
    bullets: [
      'Designed and developed a full-stack single-page application for monitoring internal server availability using JavaScript, React, Node.js, and Express.js, integrating CRUD functionality with MongoDB to maintain historical availability data.',
    ],
  },
  {
    title: 'Technology Analyst Intern',
    dates: 'Summer 2016',
    company: 'Bank of America — Hopewell, NJ',
    bullets: [
      'Designed, developed, and tested a full-stack web application using ASP.NET, C#, and SQL Server, spanning the user interface, web service layer, and relational database; presented progress and results to developers and management.',
    ],
  },
  {
    title: 'Technology Coordinator',
    dates: '2013 – 2014',
    company: 'Jacobson & Company — Elizabeth, NJ',
    bullets: [
      'Developed and implemented new procedures for digital timesheets and trained construction foremen on technology use; built Visual Basic programs for record-keeping in Excel and maintained and configured mobile devices for staff.',
    ],
  },
];
