import { Directive } from '@angular/core';
import { BrnAvatarFallback } from '@spartan-ng/brain/avatar';
import { classes } from '../utils/hlm';

@Directive({
  selector: '[hlmAvatarFallback]',
  exportAs: 'hlmAvatarFallback',
  hostDirectives: [BrnAvatarFallback],
  host: { 'data-slot': 'avatar-fallback' },
})
export class HlmAvatarFallback {
  constructor() {
    classes(
      () =>
        'flex size-full items-center justify-center rounded-full bg-[#39995f] text-sm leading-[1.4] font-bold tracking-[-0.02em] text-white',
    );
  }
}
