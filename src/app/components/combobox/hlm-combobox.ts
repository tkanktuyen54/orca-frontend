import { Directive, signal } from '@angular/core';
import { BrnCombobox } from '@spartan-ng/brain/combobox';
import { provideBrnPopoverConfig } from '@spartan-ng/brain/popover';
import { HlmSelectPopover } from '../select/hlm-select';
import { classes } from '../utils/hlm';

export const hlmComboboxKeepAll = (): boolean => true;

@Directive({
  selector: '[hlmCombobox],hlm-combobox',
  exportAs: 'hlmCombobox',
  providers: [provideBrnPopoverConfig({ align: 'start', sideOffset: 6 })],
  hostDirectives: [
    {
      directive: BrnCombobox,
      inputs: [
        'disabled',
        'value',
        'search',
        'filter',
        'filterOptions',
        'isItemEqualToValue',
        'itemToString',
        'isSingleValuePresent',
        'autoHighlight',
        'closeOnSelect',
      ],
      outputs: ['valueChange', 'searchChange'],
    },
    {
      directive: HlmSelectPopover,
      inputs: ['align', 'sideOffset', 'offsetX', 'closeOnOutsidePointerEvents', 'state'],
      outputs: ['stateChanged', 'closed'],
    },
  ],
  host: { 'data-slot': 'combobox' },
})
export class HlmCombobox {
  readonly triggerElement = signal<HTMLElement | undefined>(undefined);

  constructor() {
    classes(() => 'block');
  }
}
