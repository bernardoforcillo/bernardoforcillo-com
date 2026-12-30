import { MotionConfig, motion } from 'motion/react';
import { useEffect, useId, useRef } from 'react';

type Props<T extends string> = {
  legend: string;
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
};

/** One choice out of a few; the highlight slides to it, as in the nav. */
export const PillRadios = <T extends string>({
  legend,
  options,
  value,
  onChange,
  className = '',
}: Props<T>) => {
  const id = useId();
  const fieldset = useRef<HTMLFieldSetElement>(null);

  // A choice made on the prerendered page, before React took over, only shows
  // in the DOM: pick it up once.
  // biome-ignore lint/correctness/useExhaustiveDependencies: only on mount.
  useEffect(() => {
    const checked =
      fieldset.current?.querySelector<HTMLInputElement>('input:checked');
    const early = options.find((option) => option.value === checked?.value);
    if (early && early.value !== value) onChange(early.value);
  }, []);

  return (
    <MotionConfig reducedMotion='user'>
      <fieldset ref={fieldset} className={`flex flex-wrap gap-1 ${className}`}>
        <legend className='sr-only'>{legend}</legend>
        {options.map((option) => {
          const selected = option.value === value;
          return (
            <label
              key={option.value}
              className={`relative inline-flex min-h-9 cursor-pointer items-center rounded-full px-2.5 text-sm sm:px-3.5 font-medium transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-azure-radiance-700 ${selected ? 'text-deep-blue-900' : 'text-deep-blue-600 hover:text-deep-blue-900'}`}
            >
              <input
                type='radio'
                name={id}
                value={option.value}
                checked={selected}
                onChange={() => onChange(option.value)}
                className='sr-only'
              />
              {selected ? (
                <motion.span
                  layoutId={id}
                  aria-hidden='true'
                  transition={{ type: 'spring', stiffness: 500, damping: 40 }}
                  className='absolute inset-0 rounded-full bg-deep-blue-100'
                />
              ) : null}
              <span className='relative'>{option.label}</span>
            </label>
          );
        })}
      </fieldset>
    </MotionConfig>
  );
};
