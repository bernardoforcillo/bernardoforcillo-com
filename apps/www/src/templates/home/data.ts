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
    title: 'Start with a prototype',
    text: 'People give better answers about something they can try.',
  },
  {
    title: 'Build every layer',
    text: 'The board in the device, the servers behind it and the interface people touch.',
  },
  {
    title: 'Make the tools I need',
    text: 'Ward checks what software is made of. Amaro runs web apps in Go. Both are open source.',
  },
  {
    title: 'Pick the hard problems',
    text: 'They teach me the most.',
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
