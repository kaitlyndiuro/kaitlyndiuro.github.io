/*
 * The projects shown on the Playground page. The text lives here, apart from the
 * layout, so a project can be added or moved to its own page without touching the
 * page's code.
 */
export type Project = {
  // Used in analytics, so keep it the same once the project is live.
  id: string;
  name: string;
  label: string;
  summary: string;
  liveUrl: string;
  githubUrl: string;
  screenshots: { src: string; alt: string; width: number; height: number }[];
  details: { title: string; text: string }[];
  builtWith: string[];
  stillFiguringOut: string;
};

export const projects: Project[] = [
  {
    id: 'recallloop',
    name: 'RecallLoop',
    label: 'Study tool',
    summary: 'A small quiz app for practicing technical interview fundamentals in short sessions.',
    liveUrl: 'https://recall-loop-app.vercel.app',
    githubUrl: 'https://github.com/kaitlyndiuro/recall-loop',
    screenshots: [
      {
        src: '../images/playground/recallloop-question.png',
        alt: 'RecallLoop on a phone, showing a JavaScript question with four answers to choose from',
        width: 1206,
        height: 2622,
      },
      {
        src: '../images/playground/recallloop-results.png',
        alt: 'RecallLoop after a session, showing 4 of 5 correct and a score for each topic',
        width: 1206,
        height: 2622,
      },
    ],
    details: [
      {
        title: 'Why I made it',
        text: "I wanted a flashcard-like solution on the go, to keep concepts fresh when I'm on my phone and want to get some conceptual practice in.",
      },
      {
        title: 'What it does',
        text: "Pick a topic and a session of 5, 10 or 15 questions, or go through a whole topic. Every answer comes with an explanation, and you can leave a session and pick it up later. New sessions start with questions you haven't seen in the last three days. There are 321 questions across 20 topics, including JavaScript, React, accessibility and GraphQL.",
      },
      {
        title: "How it's set up",
        text: 'It runs entirely in the browser with no accounts or backend. The questions live in one JSON file, and progress is saved on your device. The code that picks and scores questions is separate from the screens, so I can test it on its own. Every pull request runs unit tests, browser checks, accessibility scans and screenshot comparisons.',
      },
    ],
    builtWith: [
      'React',
      'TypeScript',
      'Vite',
      'Tailwind CSS',
      'shadcn/ui',
      'React Intl',
      'Jest',
      'Playwright',
    ],
    stillFiguringOut:
      "I'm refining and testing it in multiple browsers for behavior and accessibility, particularly on mobile. I'm also standardizing its project setup with a new shared engineering standards library.",
  },
];
