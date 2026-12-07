import { forwardRef } from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

/**
 * Dusk garden pill button. Styles live in dusk-garden.css (`.tlp-btn--*`) so
 * links that only need the look (`<Link className="tlp-btn tlp-btn--moon">`)
 * stay identical to this component.
 *
 * Variant names from earlier revamps are kept as aliases so old call sites
 * keep rendering: default/dark/form -> primary, pink -> accent,
 * glow/lime -> moon, secondary -> soft, outlinePink -> outline,
 * ghost/quiet/link -> the quiet text styles below.
 * Use `accent` at most once per view, for the paid action.
 */
const buttonVariants = cva('tlp-btn', {
  variants: {
    variant: {
      primary: 'tlp-btn--primary',
      accent: 'tlp-btn--accent',
      moon: 'tlp-btn--moon',
      soft: 'tlp-btn--soft',
      outline: 'tlp-btn--outline',
      ghostLight: 'tlp-btn--ghostLight',
      // aliases
      default: 'tlp-btn--primary',
      dark: 'tlp-btn--primary',
      form: 'tlp-btn--primary',
      pink: 'tlp-btn--accent',
      glow: 'tlp-btn--moon',
      lime: 'tlp-btn--moon',
      secondary: 'tlp-btn--soft',
      outlinePink: 'tlp-btn--outline',
      ghost: 'bg-transparent text-ink-soft hover:text-ink',
      quiet: 'bg-transparent text-ink-muted hover:text-ink',
      link: 'bg-transparent px-0 text-clay-deep underline-offset-4 hover:underline',
    },
    size: {
      default: '',
      sm: 'tlp-btn--sm',
      lg: 'tlp-btn--lg',
      xl: 'tlp-btn--lg',
      app: 'tlp-btn--app',
      icon: 'h-10 w-10 !p-0',
    },
    block: {
      true: 'tlp-btn--block',
      false: '',
    },
  },
  defaultVariants: {
    variant: 'primary',
    size: 'default',
    block: false,
  },
});

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, block, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button';
    return <Comp className={cn(buttonVariants({ variant, size, block }), className)} ref={ref} {...props} />;
  },
);
Button.displayName = 'Button';

export { Button, buttonVariants };
