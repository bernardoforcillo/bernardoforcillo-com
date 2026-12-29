import { FOCUS_RING } from '@monorepo/components';
import { Check, Copy } from 'lucide-react';
import { Fragment, useState } from 'react';
import { useCopy } from '~/lib/use-copy';
import { PillRadios } from '~/templates/ui/pill-radios';

// The commands are the ones the project page and the guides document.
const GOALS = [
  {
    value: 'sbom',
    label: 'SBOM and VEX',
    command: 'ward scan . -o sbom.cdx.json -o findings.vex.json',
    result:
      'Writes the component list and the vulnerability findings from one scan.',
  },
  {
    value: 'sign',
    label: 'Signed SBOM',
    command: 'ward scan . -o sbom.cdx.json --sign-key key.pem',
    result: 'Signs the SBOM with your Ed25519 key.',
  },
  {
    value: 'image',
    label: 'Container image',
    command: 'ward scan image.tar -o image.cdx.json',
    result: 'Lists what is inside a saved container image.',
  },
] as const;

type Goal = (typeof GOALS)[number]['value'];

export const WardDemo = () => {
  const [value, setValue] = useState<Goal>('sbom');
  const goal = GOALS.find((item) => item.value === value) ?? GOALS[0];
  const { copied, copy } = useCopy(goal.command);
  const Icon = copied ? Check : Copy;

  return (
    <div>
      <PillRadios
        legend='What to get from Ward'
        options={GOALS}
        value={value}
        onChange={setValue}
      />
      <div className='mt-2 flex items-start gap-3 rounded-2xl bg-deep-blue-50 p-4 sm:px-5'>
        {/* Two lines are reserved: the page doesn't jump between commands. */}
        <code className='min-h-[3.2em] min-w-0 flex-1 self-center font-mono text-[13px] leading-[1.6] text-deep-blue-900 sm:min-h-0'>
          {goal.command.split(' ').map((word, index) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: words repeat.
            <Fragment key={index}>
              {/* A flag never breaks after its dashes. */}
              <span className='whitespace-nowrap'>{word}</span>{' '}
            </Fragment>
          ))}
        </code>
        <button
          type='button'
          onClick={copy}
          aria-label='Copy command'
          className={`pressable -m-1 inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-deep-blue-600 hover:bg-deep-blue-100 hover:text-deep-blue-900 ${FOCUS_RING}`}
        >
          <Icon
            key={copied ? 'copied' : 'copy'}
            size={16}
            aria-hidden='true'
            className={copied ? 'pop-in text-azure-radiance-700' : undefined}
          />
        </button>
      </div>
      <output className='mt-3 block text-sm leading-normal text-deep-blue-600'>
        {copied ? 'Copied.' : goal.result}
      </output>
    </div>
  );
};
