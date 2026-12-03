import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { BrnSelectItem } from '@spartan-ng/brain/select';
import { classes } from '../utils/hlm';

@Component({
  selector: 'hlm-select-item',
  exportAs: 'hlmSelectItem',
  changeDetection: ChangeDetectionStrategy.OnPush,
  hostDirectives: [{ directive: BrnSelectItem, inputs: ['id', 'disabled', 'value'] }],
  host: { 'data-slot': 'select-item' },
  template: `
    <ng-content />
    @if (_active()) {
      <svg
        data-slot="select-item-indicator"
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <path d="M20 6 9 17l-5-5" />
      </svg>
    }
  `,
})
export class HlmSelectItem {
  private readonly _brnSelectItem = inject(BrnSelectItem);

  protected readonly _active = this._brnSelectItem.active;

  constructor() {
    classes(
      () =>
        'data-highlighted:bg-accent data-highlighted:text-accent-foreground relative flex w-full min-h-9 cursor-default items-center gap-2.5 py-2 ps-4 pe-10 text-sm leading-[1.4] tracking-[-0.02em] outline-hidden select-none aria-selected:font-medium data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&>[data-slot=select-item-indicator]]:text-primary [&>[data-slot=select-item-indicator]]:absolute [&>[data-slot=select-item-indicator]]:end-4 [&>[data-slot=select-item-indicator]]:size-4',
    );
  }
}
