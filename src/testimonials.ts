export type Testimonial = {
  id: string;
  quote: string;
  attribution: string;
  sourceUrl?: string;
};

export const testimonials: { gcs: Testimonial[]; myca: Testimonial[] } = {
  gcs: [],
  myca: [
    {
      id: '24',
      quote:
        'Working with Kaitlyn is an absolute pleasure. Her level of detail and commitment to quality stand out immediately, and her product intuition makes collaboration effortless. She always takes the time to ask the right questions upfront so we’re building the right thing for our users. Even during high-stakes deadline crunches, she keeps a cool head and consistently delivers fantastic results. Kaitlyn is a brilliant engineer and a wonderful person to have on your team.',
      attribution: 'Roope, Product Owner',
      sourceUrl: 'https://www.linkedin.com/in/kaitlyndiuro/details/recommendations/',
    },
    {
      id: '21',
      quote:
        "What stands out most is her curiosity. When AI tools arrived, she didn't wait for a playbook. She went deep on agentic development, built a PR review agent that was genuinely useful, and turned what she learned into tooling and guides the rest of us could use.",
      attribution: 'Herbie, Engineering Colleague',
      sourceUrl: 'https://www.linkedin.com/in/kaitlyndiuro/details/recommendations/',
    },
    {
      id: '23',
      quote:
        'Kaitlyn demonstrates strong leadership through her willingness to share knowledge, communicate openly and candidly, and help us continuously improve our processes. I highly recommend her to any team looking for a skilled, dependable Software Engineer who embraces new technologies and brings a strong understanding of agentic AI to her work.',
      attribution: 'Sibyl, QA Colleague',
      sourceUrl: 'https://www.linkedin.com/in/kaitlyndiuro/details/recommendations/',
    },
    {
      id: '20C',
      quote:
        "Kaitlyn is unique. She gets it done without being showy and she communicates directly in a way that inspires amiability. Everyone wants to be Kaitlyn's friend. I've never seen an IC/TL with that kind of followership.",
      attribution: 'Rebecca, Engineering Colleague',
      sourceUrl: 'https://www.linkedin.com/in/kaitlyndiuro/details/recommendations/',
    },
    {
      id: '22',
      quote:
        'She is a dependable engineer who consistently followed through on her commitments, including... a feature built on legacy code that no one on the team knew well. She took it on without prior knowledge of the code and before AI tools were available to help, and she documented what she learned along the way.',
      attribution: 'Manager',
    },
    {
      id: '18',
      quote:
        'You really went above and beyond to collaborate with me, staying late and being available for anything that came up… making sure the code was left better than we found it.',
      attribution: 'Engineering Colleague',
    },
    {
      id: '10',
      quote:
        'I had been stuck on a seemingly simple issue for a couple of days and Kaitlyn was willing to give me a second pair of eyes on the issue until I got unblocked. Thank you so much for being patient and always willing to help!',
      attribution: 'Engineering Colleague',
    },
  ],
};
