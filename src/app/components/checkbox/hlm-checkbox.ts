import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { BrnCheckbox } from '@spartan-ng/brain/checkbox';

@Component({
  selector: 'hlm-checkbox',
  imports: [BrnCheckbox],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents', 'data-slot': 'checkbox' },
  template: `
    <brn-checkbox
      class="peer shrink-0 outline-none disabled:opacity-50 border-input dark:bg-input/30 data-checked:bg-primary data-checked:text-primary-foreground dark:data-checked:bg-primary data-checked:border-primary data-[matches-spartan-invalid=true]:aria-checked:border-primary data-[matches-spartan-invalid=true]:border-destructive dark:data-[matches-spartan-invalid=true]:border-destructive/50 focus-visible:border-ring focus-visible:ring-ring/50 data-[matches-spartan-invalid=true]:ring-destructive/20 dark:data-[matches-spartan-invalid=true]:ring-destructive/40 flex size-4 items-center justify-center rounded-[4px] border transition-colors group-has-disabled/field:opacity-50 focus-visible:ring-3 data-[matches-spartan-invalid=true]:ring-3"
      [id]="inputId()"
      [aria-label]="ariaLabel()"
      [checked]="checked()"
      [indeterminate]="indeterminate()"
      [disabled]="disabled()"
      (checkedChange)="checkedChange.emit($event)"
    >
      <span aria-hidden="true" class="text-xs leading-none">
        {{ indeterminate() ? '−' : checked() ? '✓' : '' }}
      </span>
    </brn-checkbox>
  `,
})
export class HlmCheckbox {
  readonly ariaLabel = input.required<string>({ alias: 'aria-label' });
  readonly inputId = input<string | null>(null);
  readonly checked = input(false);
  readonly indeterminate = input(false);
  readonly disabled = input(false);
  readonly checkedChange = output<boolean>();
}
