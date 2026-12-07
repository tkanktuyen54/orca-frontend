import { Directive } from '@angular/core';
import { BrnComboboxSeparator } from '@spartan-ng/brain/combobox';
import { classes } from '../utils/hlm';

@Directive({
  selector: '[hlmComboboxSeparator],hlm-combobox-separator',
  exportAs: 'hlmComboboxSeparator',
  hostDirectives: [{ directive: BrnComboboxSeparator, inputs: ['orientation'] }],
  host: { 'data-slot': 'combobox-separator' },
})
export class HlmComboboxSeparator {
  constructor() {
    classes(() => 'bg-border pointer-events-none -mx-1 my-1 h-px');
  }
}
