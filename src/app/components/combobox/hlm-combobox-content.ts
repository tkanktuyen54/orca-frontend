import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { BrnComboboxContent } from '@spartan-ng/brain/combobox';
import { classes } from '../utils/hlm';
import { HlmCombobox } from './hlm-combobox';

@Component({
  selector: 'hlm-combobox-content',
  exportAs: 'hlmComboboxContent',
  changeDetection: ChangeDetectionStrategy.OnPush,
  hostDirectives: [{ directive: BrnComboboxContent, inputs: ['id'] }],
  host: { 'data-slot': 'combobox-content', '[style.font-family]': '_fontFamily' },
  template: '<ng-content />',
})
export class HlmComboboxContent {
  private readonly _trigger = inject(HlmCombobox, { optional: true })?.triggerElement();
  protected readonly _fontFamily = this._trigger
    ? getComputedStyle(this._trigger).fontFamily
    : null;

  constructor() {
    classes(
      () =>
        'group/combobox-content bg-popover text-popover-foreground border-border data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 relative flex max-h-80 w-max max-w-[min(28rem,calc(100vw-2rem))] min-w-[max(var(--brn-combobox-width,0px),18rem)] flex-col overflow-hidden rounded-lg border p-1 shadow-[0_4px_40px_0_rgb(0_0_0/0.1)] duration-100 dark:shadow-[0_4px_40px_0_rgb(0_0_0/0.4)]',
    );
  }
}
