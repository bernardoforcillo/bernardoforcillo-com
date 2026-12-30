import { FOCUS_RING } from '@monorepo/components';
import { Check, Copy } from 'lucide-react';
import { CONTACT_EMAIL } from '~/lib/seo';
import { useCopy } from '~/lib/use-copy';

export const CopyEmail = () => {
  const { copied, copy } = useCopy(CONTACT_EMAIL);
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
