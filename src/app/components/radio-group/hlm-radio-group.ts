import { Directive } from '@angular/core';
import { BrnRadioGroup } from '@spartan-ng/brain/radio-group';
import { classes } from '../utils/hlm';

@Directive({
  selector: '[hlmRadioGroup],hlm-radio-group',
  exportAs: 'hlmRadioGroup',
  hostDirectives: [
    {
      directive: BrnRadioGroup,
      inputs: ['name', 'value', 'disabled', 'required', 'aria-invalid'],
      outputs: ['valueChange', 'change'],
    },
  ],
  host: { 'data-slot': 'radio-group' },
})
export class HlmRadioGroup {
  constructor() {
    classes(() => 'grid gap-4');
  }
}
