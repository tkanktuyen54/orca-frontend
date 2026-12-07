import { ChangeDetectionStrategy, Component } from '@angular/core';
import { BrnAvatar } from '@spartan-ng/brain/avatar';
import { classes } from '../utils/hlm';

@Component({
  selector: 'hlm-avatar',
  exportAs: 'hlmAvatar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  hostDirectives: [BrnAvatar],
  host: { 'data-slot': 'avatar' },
  template: `
    <ng-content select="[hlmAvatarImage],[brnAvatarImage]" />
    <ng-content select="[hlmAvatarFallback],[brnAvatarFallback]" />
  `,
})
export class HlmAvatar {
  constructor() {
    classes(() => 'relative flex size-8 shrink-0 overflow-hidden rounded-full select-none');
  }
}
