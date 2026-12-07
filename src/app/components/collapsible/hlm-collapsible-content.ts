import { Directive } from '@angular/core';
import { BrnCollapsibleContent, injectBrnCollapsible } from '@spartan-ng/brain/collapsible';
import { classes } from '../utils/hlm';

@Directive({
  selector: '[hlmCollapsibleContent],hlm-collapsible-content',
  exportAs: 'hlmCollapsibleContent',
  hostDirectives: [{ directive: BrnCollapsibleContent, inputs: ['id'] }],
  host: {
    'data-slot': 'collapsible-content',
    '[attr.hidden]': '_collapsible?.state() === "closed" ? "" : null',
  },
})
export class HlmCollapsibleContent {
  protected readonly _collapsible = injectBrnCollapsible();

  constructor() {
    classes(() => 'block data-[state=closed]:hidden');
  }
}
