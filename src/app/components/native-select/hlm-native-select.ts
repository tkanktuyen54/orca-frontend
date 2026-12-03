import { Directive } from '@angular/core';
import { BrnInput } from '@spartan-ng/brain/input';
import { classes } from '../utils/hlm';

// Keep Angular's select value accessor on the native element for [ngValue] options.
@Directive({
  selector: 'select[hlmNativeSelect]',
  hostDirectives: [{ directive: BrnInput, inputs: ['id', 'forceInvalid', 'aria-invalid'] }],
  host: { 'data-slot': 'native-select' },
})
export class HlmNativeSelect {
  constructor() {
    classes(
      () =>
        'border-input placeholder:text-muted-foreground selection:bg-primary selection:text-primary-foreground dark:bg-input/30 dark:hover:bg-input/50 focus-visible:border-ring focus-visible:ring-ring/50 data-[matches-spartan-invalid=true]:ring-destructive/20 dark:data-[matches-spartan-invalid=true]:ring-destructive/40 data-[matches-spartan-invalid=true]:border-destructive dark:data-[matches-spartan-invalid=true]:border-destructive/50 h-8 w-full min-w-0 appearance-none rounded-lg border bg-transparent py-1 ps-2.5 pe-8 text-sm transition-colors select-none focus-visible:ring-3 data-[matches-spartan-invalid=true]:ring-3 data-[size=sm]:h-7 data-[size=sm]:rounded-[min(var(--radius-md),10px)] data-[size=sm]:py-0.5 outline-none disabled:pointer-events-none disabled:opacity-50',
    );
  }
}
