import { Prose } from '@monorepo/components';
import { useHydrated } from '@tanstack/react-router';
import { type MouseEvent, memo, useEffect, useRef, useState } from 'react';

const CONFIRM_MS = 2000;

// The copied state lives in the DOM of the compiled HTML: rendering it again
// would undo it.
const Compiled = memo(({ html }: { html: string }) => (
  <Prose html={html} className='mt-0' />
));

/** A compiled article, with the copy buttons of its code blocks at work. */
export const ArticleBody = ({ html }: { html: string }) => {
  const live = useHydrated();
  const [status, setStatus] = useState('');
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const onClick = async (event: MouseEvent<HTMLDivElement>) => {
    const body = event.currentTarget;
    const button = (event.target as Element).closest('.code-copy');
    const code = button?.parentElement?.querySelector('pre')?.textContent;
    if (!button || !code) return;
    try {
      await navigator.clipboard.writeText(code.trimEnd());
    } catch {
      // No clipboard access: the code stays on the page to select by hand.
      return;
    }
    body.querySelector('.copied')?.classList.remove('copied');
    button.classList.add('copied');
    setStatus('Code copied');
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      button.classList.remove('copied');
      setStatus('');
    }, CONFIRM_MS);
  };

  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: it hears the clicks of the buttons inside, which the keyboard triggers too.
    <div onClick={onClick} data-live={live || undefined}>
      <Compiled html={html} />
      <output className='sr-only'>{status}</output>
    </div>
  );
};
