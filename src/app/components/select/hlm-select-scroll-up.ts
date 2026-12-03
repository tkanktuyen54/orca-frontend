import { ChangeDetectionStrategy, Component } from '@angular/core';
import { BrnSelectScrollUp } from '@spartan-ng/brain/select';
import { classes } from '../utils/hlm';

@Component({
  selector: 'hlm-select-scroll-up',
  exportAs: 'hlmSelectScrollUp',
  changeDetection: ChangeDetectionStrategy.OnPush,
  hostDirectives: [BrnSelectScrollUp],
  template: `
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <path d="m18 15-6-6-6 6" />
    </svg>
  `,
})
export class HlmSelectScrollUp {
  constructor() {
    classes(
      () =>
        'bg-popover sticky top-0 z-10 flex w-full cursor-default items-center justify-center py-1 data-hidden:hidden [&_svg]:size-4',
    );
  }
}
