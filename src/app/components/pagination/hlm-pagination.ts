import { Directive } from '@angular/core';
import { classes } from '../utils/hlm';

@Directive({
  selector: 'nav[hlmPagination]',
  host: { 'data-slot': 'pagination' },
})
export class HlmPagination {
  constructor() {
    classes(() => 'flex flex-wrap items-center justify-center gap-0.5');
  }
}

@Directive({
  selector: '[hlmPaginationEllipsis]',
  host: { 'data-slot': 'pagination-ellipsis', 'aria-hidden': 'true' },
})
export class HlmPaginationEllipsis {
  constructor() {
    classes(() => 'inline-flex size-8 items-center justify-center');
  }
}
