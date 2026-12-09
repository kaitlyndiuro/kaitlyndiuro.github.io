export const copy = {
  identity: {
    name: 'Kaitlyn Diuro',
    initials: 'KD',
    role: 'Software Engineer III',
  },
  navigation: {
    ariaLabel: 'Main navigation',
    experience: 'Experience',
    skills: 'Skills',
    education: 'Education',
    linkedin: 'LinkedIn',
  },
  accessibility: {
    skipToContent: 'Skip to content',
    homeLink: 'Kaitlyn Diuro, home',
    portraitAlt: 'Kaitlyn Diuro',
  },
  hero: {
    headlineFirst: 'Building thoughtful user experiences.',
    headlineSecond: 'Making engineering teams more effective.',
    introduction: 'Software engineer with over 8 years of experience across consumer banking and commercial lending, specializing in React, JavaScript, modular architecture, and AI-empowered engineering workflows.',
    connectOnLinkedIn: 'Connect on LinkedIn',
    downloadResume: 'Download my resume',
  },
  sections: {
    experience: { id: 'experience-title', number: '01', label: 'Career', title: 'Experience' },
    skills: { id: 'skills-title', number: '02', label: 'Expertise', title: 'Technical skills' },
    education: { id: 'education-title', number: '03', label: 'Background', title: 'Education & honors' },
  },
  skills: [
  {
    title: 'Front-End Engineering',
    items: [
      'React',
      'TypeScript',
      'JavaScript',
      'HTML & CSS',
      'Micro-Frontends',
      'Modular Architecture',
      'REST APIs',
      'GraphQL',
      'Design Systems',
      'Responsive Design',
      'Accessibility',
      'Legacy Modernization'
    ]
  },
  {
    title: 'AI & Developer Productivity',
    items: [
      'GitHub Copilot',
      'OpenAI Codex',
      'Claude',
      'Agentic AI',
      'AI-Native Development',
      'AI Workflow Automation',
      'Agent Skills',
      'Prompt Engineering',
      'Context Engineering',
      'Automated Code Auditing'
    ]
  },
  {
    title: 'Development Tools & Quality',
    items: [
      'Git',
      'GitHub',
      'GitHub Actions',
      'Jira',
      'Confluence',
      'Figma',
      'Postman',
      'Jest',
      'React Testing Library',
      'Enzyme',
      'axe DevTools',
      'Visual QA'
    ]
  },
  {
    title: 'Technical Leadership',
    items: [
      'Technical Design',
      'Architecture Reviews',
      'Mentorship',
      'Requirements Analysis',
      'Technical Documentation',
      'Cross-Functional Collaboration',
      'Agile / Scrum',
      'Developer Enablement'
    ]
  },
  ],
  education: {
    university: 'Villanova University',
    degree: 'B.S. in Computer Science and Honors',
    graduationDate: 'May 2018',
    honors: [
      'Villanova University Presidential Scholar',
      'Upsilon Pi Epsilon Honor Society',
      'Women in Computer Science / ACM-W — Chair'
    ],
  },
} as const;
