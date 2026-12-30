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
    title: 'Turn open questions into prototypes',
    text: 'Research and experimentation make ideas tangible.',
  },
  {
    title: 'Build the systems behind the product',
    text: 'Distributed systems and AI infrastructure designed for real-world use.',
  },
  {
    title: 'Connect the interface to the hardware',
    text: 'Product engineering from the interface people touch to the board under it.',
  },
  {
    title: 'Take on the difficult problems',
    text: 'Independent thinking and deep engineering for ambitious technical challenges.',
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
