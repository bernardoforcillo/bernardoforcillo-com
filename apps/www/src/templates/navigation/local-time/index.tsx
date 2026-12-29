import { ArrowRight, MapPin } from 'lucide-react';
import { useEffect, useState } from 'react';

const FORMAT = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Europe/Rome',
  hour: '2-digit',
  minute: '2-digit',
});

/**
 * Where I am and what time it is there. The pages are prerendered, so the time
 * is only known in the browser: it fades in after hydration.
 */
export const LocalTime = () => {
  const [time, setTime] = useState<string | null>(null);

  useEffect(() => {
    const tick = () => setTime(FORMAT.format(new Date()));
    tick();
    const timer = setInterval(tick, 10_000);
    return () => clearInterval(timer);
  }, []);

  return (
    <p className='flex items-center gap-1.5'>
      <MapPin size={14} aria-hidden='true' />
      Pisa, Italy
      <span
        className={`flex items-center gap-1.5 transition-opacity duration-300 ${time ? '' : 'opacity-0'}`}
      >
        <ArrowRight size={13} aria-hidden='true' />
        <span className='sr-only'>local time</span>
        <time className='min-w-[5ch] text-right tabular-nums'>{time}</time>
      </span>
    </p>
  );
};
