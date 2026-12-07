import { Directive } from '@angular/core';
import { BrnComboboxList } from '@spartan-ng/brain/combobox';
import { classes } from '../utils/hlm';

@Directive({
  selector: '[hlmComboboxList],hlm-combobox-list',
  exportAs: 'hlmComboboxList',
  hostDirectives: [{ directive: BrnComboboxList, inputs: ['id', 'aria-label'] }],
  host: { 'data-slot': 'combobox-list' },
})
export class HlmComboboxList {
  constructor() {
    classes(
      () =>
        'flex max-h-64 scroll-py-1 flex-col overflow-y-auto overscroll-contain data-empty:hidden',
    );
  }
}
