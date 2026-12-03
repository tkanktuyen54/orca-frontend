import { Directive } from '@angular/core';
import { BrnSelectSeparator } from '@spartan-ng/brain/select';
import { classes } from '../utils/hlm';

@Directive({
  selector: '[hlmSelectSeparator],hlm-select-separator',
  exportAs: 'hlmSelectSeparator',
  hostDirectives: [{ directive: BrnSelectSeparator, inputs: ['orientation'] }],
  host: { 'data-slot': 'select-separator' },
})
export class HlmSelectSeparator {
  constructor() {
    classes(() => 'bg-border pointer-events-none my-1 h-px');
  }
}
