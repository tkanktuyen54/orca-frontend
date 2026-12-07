import type { BooleanInput } from '@angular/cdk/coercion';
import { booleanAttribute, ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { BrnRadio, type BrnRadioChange } from '@spartan-ng/brain/radio-group';
import { classes } from '../utils/hlm';

@Component({
  selector: 'hlm-radio',
  exportAs: 'hlmRadio',
  imports: [BrnRadio],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    'data-slot': 'radio',
    '[attr.id]': 'null',
    '[attr.aria-label]': 'null',
    '[attr.aria-labelledby]': 'null',
    '[attr.aria-describedby]': 'null',
  },
  template: `
    <label
      class="group/radio flex cursor-pointer items-center gap-2 text-sm leading-[1.4] tracking-[-0.02em] text-[#171a1f] has-disabled:cursor-not-allowed has-disabled:opacity-50"
    >
      <brn-radio
        class="flex shrink-0"
        [id]="inputId()"
        [value]="value()"
        [disabled]="disabled()"
        [required]="required()"
        [aria-label]="ariaLabel()"
        [aria-labelledby]="ariaLabelledby()"
        [aria-describedby]="ariaDescribedby()"
        (change)="change.emit($event)"
      >
        <span
          indicator
          data-slot="radio-indicator"
          aria-hidden="true"
          class="flex size-4 items-center justify-center rounded-full border border-[#757575] bg-white transition-colors group-has-focus-visible/radio:ring-3 group-has-focus-visible/radio:ring-ring/50 group-has-checked/radio:border-[#2e7449] group-has-checked/radio:bg-[#f4f4f5] in-[[aria-invalid=true]]:border-destructive"
        >
          <span
            class="hidden size-2.5 rounded-full bg-[#2e7449] group-has-checked/radio:block"
          ></span>
        </span>
      </brn-radio>
      <span data-slot="radio-label" class="min-w-0 flex-1"><ng-content /></span>
    </label>
  `,
})
export class HlmRadio<T = unknown> {
  readonly value = input.required<T>();
  readonly inputId = input<string | undefined>(undefined, { alias: 'id' });
  readonly disabled = input<boolean, BooleanInput>(false, { transform: booleanAttribute });
  readonly required = input<boolean, BooleanInput>(false, { transform: booleanAttribute });
  readonly ariaLabel = input<string | undefined>(undefined, { alias: 'aria-label' });
  readonly ariaLabelledby = input<string | undefined>(undefined, { alias: 'aria-labelledby' });
  readonly ariaDescribedby = input<string | undefined>(undefined, { alias: 'aria-describedby' });
  readonly change = output<BrnRadioChange<T>>();

  constructor() {
    classes(() => 'block');
  }
}
