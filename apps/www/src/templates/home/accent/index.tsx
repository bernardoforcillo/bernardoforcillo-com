import { type ReactNode, useState } from 'react';

const ICONS = {
  // A packet leaves the hub and reaches both nodes.
  systems: (
    <>
      <path
        d='M12 7 5.5 17.5M12 7l6.5 10.5'
        stroke='currentColor'
        strokeWidth='2'
        opacity='.4'
      />
      <circle className='accent-node-a' cx='5.5' cy='17.5' r='3.5' />
      <circle className='accent-node-b' cx='18.5' cy='17.5' r='3.5' />
      <circle cx='12' cy='6.5' r='4' />
      <circle className='accent-packet-a' cx='12' cy='7' r='1.8' />
      <circle className='accent-packet-b' cx='12' cy='7' r='1.8' />
    </>
  ),
  // Three racks take the load one after the other.
  infrastructure: (
    <>
      <rect className='accent-rack' x='3' y='3' width='18' height='5' rx='2' />
      <rect
        className='accent-rack'
        x='3'
        y='9.5'
        width='18'
        height='5'
        rx='2'
      />
      <rect className='accent-rack' x='3' y='16' width='18' height='5' rx='2' />
    </>
  ),
  // A prompt that is typed into.
  tools: (
    <>
      <rect x='2' y='4' width='20' height='16' rx='4' opacity='.3' />
      <path
        className='accent-prompt'
        d='m6.5 9 3 3-3 3'
        fill='none'
        stroke='currentColor'
        strokeWidth='2.2'
        strokeLinecap='round'
        strokeLinejoin='round'
      />
      <rect
        className='accent-caret'
        x='12'
        y='13.8'
        width='5.5'
        height='2.2'
        rx='1.1'
      />
    </>
  ),
  // A device that wakes up and reports.
  products: (
    <>
      <rect
        className='accent-device'
        x='3'
        y='11'
        width='11'
        height='10'
        rx='3'
      />
      <path
        className='accent-wave'
        pathLength='1'
        d='M13 8a4.5 4.5 0 0 1 4 4'
        fill='none'
        stroke='currentColor'
        strokeWidth='2.2'
        strokeLinecap='round'
      />
      <path
        className='accent-wave accent-wave-far'
        pathLength='1'
        d='M13 3.5A9 9 0 0 1 21.5 12'
        fill='none'
        stroke='currentColor'
        strokeWidth='2.2'
        strokeLinecap='round'
      />
    </>
  ),
} as const;

const TONES = {
  systems: 'inline-accent-blue',
  infrastructure: 'inline-accent-violet',
  tools: 'inline-accent-amber',
  products: 'inline-accent-teal',
} as const;

/**
 * A coloured phrase with a small illustration that acts it out. The motion
 * plays for under five seconds, so it needs no pause control (WCAG 2.2.2), and
 * plays again under the pointer: a new key remounts the drawing.
 */
export const Accent = ({
  kind,
  children,
}: { kind: keyof typeof ICONS; children: ReactNode }) => {
  const [run, setRun] = useState(0);
  return (
    <span
      className={`${TONES[kind]} cursor-default`}
      onPointerEnter={() => setRun((value) => value + 1)}
    >
      {children}{' '}
      <svg
        key={run}
        className='accent-icon'
        viewBox='0 0 24 24'
        fill='currentColor'
        aria-hidden='true'
      >
        {ICONS[kind]}
      </svg>
    </span>
  );
};
