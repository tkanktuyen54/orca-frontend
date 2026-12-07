import { Directive } from '@angular/core';
import { BrnComboboxGroup } from '@spartan-ng/brain/combobox';
import { classes } from '../utils/hlm';

@Directive({
  selector: '[hlmComboboxGroup],hlm-combobox-group',
  exportAs: 'hlmComboboxGroup',
  hostDirectives: [BrnComboboxGroup],
  host: { 'data-slot': 'combobox-group' },
})
export class HlmComboboxGroup {
  constructor() {
    classes(() => 'flex flex-col data-hidden:hidden');
  }
}
