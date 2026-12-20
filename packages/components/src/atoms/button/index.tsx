import { type VariantProps, cva } from 'class-variance-authority';
import {
  Button as AriaButton,
  type ButtonProps as AriaButtonProps,
} from 'react-aria-components';
import { cn } from '../../primitives/cn';
import { FOCUS_RING } from '../../primitives/focus';

export const buttonVariants = cva(
  `inline-flex items-center justify-center gap-2 rounded-full text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${FOCUS_RING}`,
  {
    variants: {
      variant: {
        primary:
          'glass-primary bg-deep-blue-500 text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.15)] hover:bg-deep-blue-600',
        secondary:
          'glass-secondary border border-deep-blue-200 bg-white text-deep-blue-900 hover:bg-deep-blue-50',
        ghost:
          'text-deep-blue-600 hover:bg-deep-blue-100/70 hover:text-deep-blue-900',
      },
      size: {
        default: 'px-6 py-3',
        icon: 'size-9',
        compact: 'whitespace-nowrap px-3.5 py-2 sm:px-4.5',
      },
    },
    defaultVariants: { variant: 'primary', size: 'default' },
  },
);

export const BUTTON_PRIMARY = buttonVariants({ variant: 'primary' });
export const BUTTON_SECONDARY = buttonVariants({ variant: 'secondary' });

type Props = Omit<AriaButtonProps, 'className'> &
  VariantProps<typeof buttonVariants> & { className?: string; title?: string };

export const Button = ({ variant, size, className, ...props }: Props) => (
  <AriaButton
    {...props}
    className={cn(buttonVariants({ variant, size }), className)}
  />
);
