import { ChangeDetectionStrategy, Component } from '@angular/core';
import { BrnProgress } from '@spartan-ng/brain/progress';
import { classes } from '../utils/hlm';

@Component({
  selector: 'hlm-progress',
  exportAs: 'hlmProgress',
  changeDetection: ChangeDetectionStrategy.OnPush,
  hostDirectives: [{ directive: BrnProgress, inputs: ['value', 'max', 'getValueLabel'] }],
  host: { 'data-slot': 'progress' },
  template: '<ng-content />',
})
export class HlmProgress {
  constructor() {
    classes(
      () => 'relative flex h-2 w-full items-center overflow-hidden rounded-full bg-[#f1f3f4]',
    );
  }
}
