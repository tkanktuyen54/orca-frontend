import type { BooleanInput } from '@angular/cdk/coercion';
import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
} from '@angular/core';
import { BrnSelectContent, BrnSelectList } from '@spartan-ng/brain/select';
import { classes, hlm } from '../utils/hlm';
import { HlmSelect } from './hlm-select';
import { HlmSelectScrollDown } from './hlm-select-scroll-down';
import { HlmSelectScrollUp } from './hlm-select-scroll-up';

@Component({
  selector: 'hlm-select-content',
  exportAs: 'hlmSelectContent',
  imports: [HlmSelectScrollUp, HlmSelectScrollDown, BrnSelectList],
  changeDetection: ChangeDetectionStrategy.OnPush,
  hostDirectives: [BrnSelectContent],
  host: { 'data-slot': 'select-content', '[style.font-family]': '_fontFamily' },
  template: `
    @if (showScroll()) {
      <hlm-select-scroll-up />
    }

    <div brnSelectList [class]="_computedListboxClasses()">
      <ng-content />
    </div>

    @if (showScroll()) {
      <hlm-select-scroll-down />
    }
  `,
})
export class HlmSelectContent {
  protected readonly _computedListboxClasses = computed(() => hlm('flex flex-col'));

  private readonly _trigger = inject(HlmSelect, { optional: true })?.triggerElement();
  protected readonly _fontFamily = this._trigger
    ? getComputedStyle(this._trigger).fontFamily
    : null;

  public readonly showScroll = input<boolean, BooleanInput>(false, { transform: booleanAttribute });

  constructor() {
    classes(
      () =>
        'bg-popover text-popover-foreground border-border data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 relative flex max-h-72 w-max max-w-[min(24rem,calc(100vw-2rem))] min-w-(--brn-select-width) flex-col overflow-x-hidden overflow-y-auto overscroll-contain rounded-md border shadow-[0_4px_40px_0_rgb(0_0_0/0.1)] duration-100 dark:shadow-[0_4px_40px_0_rgb(0_0_0/0.4)]',
    );
  }
}
