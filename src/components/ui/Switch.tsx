'use client';

import * as React from 'react';
import * as SwitchPrimitives from '@radix-ui/react-switch';
import { cn } from '@/lib/utils';

const Switch = React.forwardRef<
  React.ElementRef<typeof SwitchPrimitives.Root>,
  React.ComponentPropsWithoutRef<typeof SwitchPrimitives.Root>
>(({ className, ...props }, ref) => (
  <SwitchPrimitives.Root
    className={cn(
      // Matches .tlp-switch: a 44x24 pill track, line when off, sage-deep when on.
      'peer relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors duration-150 disabled:cursor-default disabled:opacity-50 data-[state=checked]:bg-sage-deep data-[state=unchecked]:bg-line',
      className
    )}
    {...props}
    ref={ref}
  >
    <SwitchPrimitives.Thumb
      className={cn(
        'pointer-events-none block h-[18px] w-[18px] rounded-full bg-card shadow-[0_1px_2px_rgba(35,38,58,.25)] transition-transform duration-[260ms] ease-[cubic-bezier(.22,.61,.36,1)] data-[state=checked]:translate-x-[23px] data-[state=unchecked]:translate-x-[3px]'
      )}
    />
  </SwitchPrimitives.Root>
));
Switch.displayName = SwitchPrimitives.Root.displayName;

export { Switch };
