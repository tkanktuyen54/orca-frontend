import { Directive } from '@angular/core';
import { BrnAvatarImage } from '@spartan-ng/brain/avatar';
import { classes } from '../utils/hlm';

@Directive({
  selector: 'img[hlmAvatarImage]',
  exportAs: 'hlmAvatarImage',
  hostDirectives: [BrnAvatarImage],
  host: { 'data-slot': 'avatar-image' },
})
export class HlmAvatarImage {
  constructor() {
    classes(() => 'aspect-square size-full object-cover');
  }
}
