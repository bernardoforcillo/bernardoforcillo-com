// Static home-page copy. Edit here; nothing below is driven by content.

export const STACK = [
  'Go',
  'TypeScript',
  'React',
  'Kubernetes',
  'Rust',
  'IoT',
] as const;

// Not a sequence: four sides of one practice, so no numbering.
export const PRACTICE: {
  title: string;
  text: string;
}[] = [
  {
    title: 'I go where I’m not comfortable',
    text: 'Leaving home for Pisa was one of those times. It made me grow.',
  },
  {
    title: 'I think about who will rely on it',
    text: 'The person using a thing matters to me as much as the engineering behind it.',
  },
  {
    title: 'I stay after the prototype',
    text: 'I enjoy the details that keep a system useful once the demo is over.',
  },
  {
    title: 'I’m competitive by nature',
    text: 'I set the bar high, then look for people who push it higher.',
  },
];

/** Newest first. A row needs a logo in `experience-section`. */
export const EXPERIENCE: {
  logo: 'ganiga';
  role: string;
  company: string;
  href: string;
  period: string;
}[] = [
  {
    logo: 'ganiga',
    role: 'Software Engineer',
    company: 'Ganiga Innovation',
    href: 'https://ganiga.ai',
    period: 'Jun 2025 – Now',
  },
];
