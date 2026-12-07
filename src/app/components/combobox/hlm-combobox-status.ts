import { Directive } from '@angular/core';
import { BrnComboboxStatus } from '@spartan-ng/brain/combobox';
import { classes } from '../utils/hlm';

@Directive({
  selector: '[hlmComboboxStatus],hlm-combobox-status',
  exportAs: 'hlmComboboxStatus',
  hostDirectives: [BrnComboboxStatus],
  host: { 'data-slot': 'combobox-status' },
})
export class HlmComboboxStatus {
  constructor() {
    classes(
      () => 'text-muted-foreground flex items-center justify-center gap-2 py-2 text-center text-sm',
    );
  }
}
