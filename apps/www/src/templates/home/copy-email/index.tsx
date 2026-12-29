import { FOCUS_RING } from '@monorepo/components';
import { Check, Copy } from 'lucide-react';
import { useEffect, useState } from 'react';
import { CONTACT_EMAIL } from '~/lib/seo';

const CONFIRM_MS = 2000;

export const CopyEmail = () => {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), CONFIRM_MS);
    return () => clearTimeout(timer);
  }, [copied]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(CONTACT_EMAIL);
      setCopied(true);
    } catch {
      // No clipboard access: the address stays on the page to select by hand.
    }
  };

  const Icon = copied ? Check : Copy;
  return (
    <span className='inline-flex items-center'>
      <button
        type='button'
        onClick={copy}
        className={`${FOCUS_RING} pressable inline-flex min-h-9 cursor-pointer items-center gap-2 rounded-full text-sm text-deep-blue-600 hover:text-deep-blue-900`}
      >
        <span className='sr-only'>Copy </span>
        <span className='select-text break-all'>{CONTACT_EMAIL}</span>
        <Icon
          key={copied ? 'copied' : 'copy'}
          size={14}
          aria-hidden='true'
          className={copied ? 'pop-in text-azure-radiance-700' : undefined}
        />
      </button>
      <output className='ml-2 text-sm text-deep-blue-600'>
        {copied ? 'Copied' : ''}
      </output>
    </span>
  );
};
