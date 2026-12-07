import { Directive } from '@angular/core';
import { BrnComboboxInput } from '@spartan-ng/brain/combobox';
import { classes } from '../utils/hlm';

@Directive({
  selector: 'input[hlmComboboxInput]',
  exportAs: 'hlmComboboxInput',
  hostDirectives: [{ directive: BrnComboboxInput, inputs: ['id', 'aria-invalid', 'forceInvalid'] }],
  host: { 'data-slot': 'combobox-input' },
})
export class HlmComboboxInput {
  constructor() {
    classes(
      () =>
        'border-input placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-ring/50 mb-1 h-8 w-full min-w-0 shrink-0 rounded-md border bg-transparent px-2.5 text-sm leading-[1.4] tracking-[-0.02em] outline-none focus-visible:ring-3 disabled:cursor-not-allowed disabled:opacity-50',
    );
  }
}
