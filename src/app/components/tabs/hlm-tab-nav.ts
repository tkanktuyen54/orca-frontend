import { Directive } from '@angular/core';
import { classes } from '../utils/hlm';

// Navigation buttons retain their button semantics and pressed state.
@Directive({
  selector: 'nav[hlmTabNav]',
  host: { 'data-slot': 'tabs-list', 'data-variant': 'line' },
})
export class HlmTabNav {
  constructor() {
    classes(() => 'inline-flex items-center gap-1 p-[3px] text-muted-foreground');
  }
}

@Directive({
  selector: 'button[hlmTabNavTrigger]',
  host: { 'data-slot': 'tabs-trigger' },
})
export class HlmTabNavTrigger {
  constructor() {
    classes(
      () =>
        'relative inline-flex h-8 items-center justify-center gap-1.5 whitespace-nowrap rounded-md border border-transparent px-3 py-0.5 text-sm font-medium outline-none transition-colors hover:text-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-pressed:text-foreground aria-pressed:after:opacity-100 after:absolute after:inset-x-0 after:-bottom-1 after:h-0.5 after:bg-primary after:opacity-0 after:transition-opacity',
    );
  }
}
