import { Directive } from '@angular/core';
import { BrnProgressIndicator } from '@spartan-ng/brain/progress';
import { classes } from '../utils/hlm';

@Directive({
  selector: 'hlm-progress-indicator,[hlmProgressIndicator]',
  exportAs: 'hlmProgressIndicator',
  hostDirectives: [BrnProgressIndicator],
  host: { 'data-slot': 'progress-indicator' },
})
export class HlmProgressIndicator {
  constructor() {
    classes(() => 'block h-full rounded-full bg-[#39995f] transition-[width]');
  }
}
