import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { BrnComboboxItem } from '@spartan-ng/brain/combobox';
import { classes } from '../utils/hlm';

@Component({
  selector: 'hlm-combobox-item',
  exportAs: 'hlmComboboxItem',
  changeDetection: ChangeDetectionStrategy.OnPush,
  hostDirectives: [{ directive: BrnComboboxItem, inputs: ['id', 'value', 'disabled'] }],
  host: { 'data-slot': 'combobox-item' },
  template: `
    <ng-content />
    @if (_active()) {
      <svg
        data-slot="combobox-item-indicator"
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
export class HlmComboboxItem {
  protected readonly _active = inject(BrnComboboxItem).active;

  constructor() {
    classes(
      () =>
        'data-highlighted:bg-accent data-highlighted:text-accent-foreground relative flex min-h-9 w-full cursor-default items-center gap-2.5 rounded-md py-2 ps-2 pe-9 text-sm leading-[1.4] tracking-[-0.02em] outline-hidden select-none aria-selected:font-medium data-disabled:pointer-events-none data-disabled:opacity-50 data-hidden:hidden [&_svg]:pointer-events-none [&_svg]:shrink-0 [&>[data-slot=combobox-item-indicator]]:text-primary [&>[data-slot=combobox-item-indicator]]:absolute [&>[data-slot=combobox-item-indicator]]:end-2 [&>[data-slot=combobox-item-indicator]]:size-4',
    );
  }
}
