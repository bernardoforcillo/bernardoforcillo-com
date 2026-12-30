import { FOCUS_RING } from '@monorepo/components';
import GithubIcon from '~/assets/icons/github-mark';
import LinkedinMark from '~/assets/icons/linkedin-mark';
import XMark from '~/assets/icons/x-mark';

const PROFILES = [
  {
    label: 'GitHub',
    href: 'https://github.com/bernardoforcillo',
    icon: <GithubIcon aria-hidden='true' className='size-4.5' />,
  },
  {
    label: 'LinkedIn',
    href: 'https://linkedin.com/in/bernardoforcillo',
    icon: <LinkedinMark aria-hidden='true' className='size-4.5' />,
  },
  {
    label: 'X',
    href: 'https://x.com/bernforcillo',
    icon: <XMark aria-hidden='true' className='size-4' />,
  },
];

export const ProfileLinks = () => (
  <ul className='-mr-2.5 flex' aria-label='My profiles'>
    {PROFILES.map((profile) => (
      <li key={profile.href}>
        <a
          href={profile.href}
          target='_blank'
          rel='noopener noreferrer'
          aria-label={profile.label}
          className={`pressable inline-flex size-10 items-center justify-center rounded-full text-deep-blue-600 hover:bg-deep-blue-100 hover:text-deep-blue-900 ${FOCUS_RING}`}
        >
          {profile.icon}
        </a>
      </li>
    ))}
  </ul>
);
