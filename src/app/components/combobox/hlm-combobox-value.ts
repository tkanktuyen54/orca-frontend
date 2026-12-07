import { Directive } from '@angular/core';
import { BrnComboboxValue } from '@spartan-ng/brain/combobox';
import { classes } from '../utils/hlm';

@Directive({
  selector: '[hlmComboboxValue],hlm-combobox-value',
  exportAs: 'hlmComboboxValue',
  hostDirectives: [{ directive: BrnComboboxValue, inputs: ['placeholder'] }],
  host: { 'data-slot': 'combobox-value' },
})
export class HlmComboboxValue {
  constructor() {
    classes(() => 'min-w-0 truncate data-hidden:hidden');
  }
}
