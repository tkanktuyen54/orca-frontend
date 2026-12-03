import { FlexibleConnectedPositionStrategy } from '@angular/cdk/overlay';
import { Directive, ElementRef, forwardRef, inject, signal } from '@angular/core';
import { BrnOverlay, provideBrnOverlayDefaultOptions } from '@spartan-ng/brain/overlay';
import {
  BRN_POPOVER_OVERLAY_DEFAULT_OPTIONS,
  BrnPopover,
  provideBrnPopoverConfig,
  provideBrnPopoverDefaultOptions,
} from '@spartan-ng/brain/popover';
import { BrnSelect } from '@spartan-ng/brain/select';
import { classes } from '../utils/hlm';

@Directive({
  selector: '[hlmSelectPopover]',
  providers: [
    { provide: BrnPopover, useExisting: forwardRef(() => HlmSelectPopover) },
    { provide: BrnOverlay, useExisting: forwardRef(() => HlmSelectPopover) },
    provideBrnOverlayDefaultOptions(BRN_POPOVER_OVERLAY_DEFAULT_OPTIONS),
  ],
})
export class HlmSelectPopover extends BrnPopover {
  private readonly _host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  override getPositionStrategy() {
    const strategy = super.getPositionStrategy();
    const dialog = this._host.closest('dialog');
    return dialog && strategy instanceof FlexibleConnectedPositionStrategy
      ? strategy.withPopoverLocation({ type: 'parent', element: dialog })
      : strategy;
  }
}

@Directive({
  selector: '[hlmSelect],hlm-select',
  exportAs: 'hlmSelect',
  providers: [
    provideBrnPopoverConfig({ align: 'start', sideOffset: 6 }),
    provideBrnPopoverDefaultOptions({ role: null }),
  ],
  hostDirectives: [
    {
      directive: BrnSelect,
      inputs: ['disabled', 'value', 'isItemEqualToValue', 'itemToString'],
      outputs: ['valueChange'],
    },
    {
      directive: HlmSelectPopover,
      inputs: [
        'align',
        'closeOnOutsidePointerEvents',
        'sideOffset',
        'state',
        'offsetX',
        'scrollStrategy',
      ],
      outputs: ['stateChanged', 'closed'],
    },
  ],
  host: { 'data-slot': 'select' },
})
export class HlmSelect {
  readonly triggerElement = signal<HTMLElement | undefined>(undefined);

  constructor() {
    classes(() => 'block');
  }
}
