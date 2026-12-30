import { MotionConfig, motion } from 'motion/react';
import { useId, useState } from 'react';
import { PillRadios } from '~/templates/ui/pill-radios';

const ROUTES = [
  { pattern: '/users/me', handler: 'currentUser' },
  { pattern: '/users/:id', handler: 'showUser' },
  { pattern: '/files/*path', handler: 'serveFile' },
] as const;

const REQUESTS = [
  {
    value: '/users/42',
    label: '/users/42',
    route: '/users/:id',
    result: 'The parameter matches: c.PathParam("id") is "42".',
  },
  {
    value: '/users/me',
    label: '/users/me',
    route: '/users/me',
    result: 'Both user routes fit. The static one wins.',
  },
  {
    value: '/files/docs/readme.txt',
    label: '/files/docs/readme.txt',
    route: '/files/*path',
    result: 'The catch-all takes the rest of the path, however deep.',
  },
] as const;

type Request = (typeof REQUESTS)[number]['value'];

export const AmaroDemo = () => {
  const id = useId();
  const [value, setValue] = useState<Request>('/users/42');
  const request = REQUESTS.find((item) => item.value === value) ?? REQUESTS[0];

  return (
    <div>
      <PillRadios
        legend='Request to route'
        options={REQUESTS}
        value={value}
        onChange={setValue}
      />
      <MotionConfig reducedMotion='user'>
        <ul
          aria-label='Routes'
          className='mt-2 rounded-2xl bg-deep-blue-50 p-1.5 font-mono text-[13px] leading-[1.6]'
        >
          {ROUTES.map((route) => {
            const matches = route.pattern === request.route;
            return (
              <li
                key={route.pattern}
                aria-current={matches ? 'true' : undefined}
                className={`relative px-3 py-2.5 transition-colors sm:px-3.5 ${matches ? 'text-deep-blue-900' : 'text-deep-blue-600'}`}
              >
                {matches ? (
                  <motion.span
                    layoutId={id}
                    aria-hidden='true'
                    transition={{ type: 'spring', stiffness: 420, damping: 36 }}
                    className='nav-pill-active absolute inset-0 rounded-xl'
                  />
                ) : null}
                <code className='relative font-mono [overflow-wrap:anywhere]'>
                  app.GET("{route.pattern}", {route.handler})
                </code>
              </li>
            );
          })}
        </ul>
      </MotionConfig>
      <output className='mt-3 block text-sm leading-normal text-deep-blue-600'>
        {request.result}
      </output>
    </div>
  );
};
