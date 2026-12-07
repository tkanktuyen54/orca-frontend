import type { BooleanInput } from '@angular/cdk/coercion';
import {
  afterNextRender,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  input,
  viewChild,
} from '@angular/core';
import {
  BrnComboboxAnchor,
  BrnComboboxPopoverTrigger,
  BrnComboboxTrigger,
} from '@spartan-ng/brain/combobox';
import type { ClassValue } from 'cn';
import { hlm } from '../utils/hlm';
import { HlmCombobox } from './hlm-combobox';

const triggerVariants = {
  default:
    'border-input bg-background text-foreground dark:bg-input/30 dark:hover:bg-input/50 focus-visible:border-ring data-[matches-spartan-invalid=true]:ring-destructive/20 data-[matches-spartan-invalid=true]:border-destructive data-placeholder:text-muted-foreground h-8 w-full justify-between gap-2 rounded-md border px-3 text-sm leading-[1.4] tracking-[-0.02em] data-[matches-spartan-invalid=true]:ring-3 [&>svg]:size-4 [&>svg]:text-foreground',
  title:
    'max-w-full gap-2 rounded-md text-[22px] leading-[1.4] font-semibold text-[#27272a] data-placeholder:text-[#a1a1aa] data-[matches-spartan-invalid=true]:text-destructive [&>svg]:size-6 [&>svg]:text-[#0f172a]',
} as const;

export type HlmComboboxTriggerVariant = keyof typeof triggerVariants;

let nextId = 0;

@Component({
  selector: 'hlm-combobox-trigger',
  exportAs: 'hlmComboboxTrigger',
  imports: [BrnComboboxTrigger, BrnComboboxPopoverTrigger, BrnComboboxAnchor],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'contents',
    'data-slot': 'combobox-trigger-host',
    '[attr.id]': 'null',
    '[attr.aria-label]': 'null',
    '[attr.aria-labelledby]': 'null',
    '[attr.aria-describedby]': 'null',
  },
  template: `
    <button
      #button
      brnComboboxTrigger
      brnComboboxPopoverTrigger
      brnComboboxAnchor
      data-slot="combobox-trigger"
      [id]="buttonId()"
      [forceInvalid]="forceInvalid()"
      [class]="_computedClass()"
      [attr.data-variant]="variant()"
      [attr.aria-label]="ariaLabel()"
      [attr.aria-labelledby]="ariaLabelledby()"
      [attr.aria-describedby]="ariaDescribedby()"
    >
      <ng-content />
      @if (variant() === 'title') {
        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path
            fill-rule="evenodd"
            clip-rule="evenodd"
            d="M6.2636 9.8636C6.61508 9.51213 7.18492 9.51213 7.5364 9.8636L12 14.3272L16.4636 9.8636C16.8151 9.51213 17.3849 9.51213 17.7364 9.8636C18.0879 10.2151 18.0879 10.7849 17.7364 11.1364L12.6364 16.2364C12.4676 16.4052 12.2387 16.5 12 16.5C11.7613 16.5 11.5324 16.4052 11.3636 16.2364L6.2636 11.1364C5.91213 10.7849 5.91213 10.2151 6.2636 9.8636Z"
          />
        </svg>
      } @else {
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      }
    </button>
  `,
})
export class HlmComboboxTrigger {
  private readonly _button = viewChild.required<ElementRef<HTMLButtonElement>>('button');

  readonly userClass = input<ClassValue>('', { alias: 'class' });
  readonly variant = input<HlmComboboxTriggerVariant>('default');
  readonly buttonId = input(`hlm-combobox-trigger-${++nextId}`, { alias: 'id' });
  readonly ariaLabel = input<string | null>(null, { alias: 'aria-label' });
  readonly ariaLabelledby = input<string | null>(null, { alias: 'aria-labelledby' });
  readonly ariaDescribedby = input<string | null>(null, { alias: 'aria-describedby' });
  readonly forceInvalid = input<boolean, BooleanInput>(false, { transform: booleanAttribute });

  protected readonly _computedClass = computed(() =>
    hlm(
      'focus-visible:ring-ring/50 inline-flex min-w-0 items-center text-left whitespace-nowrap transition-colors outline-none select-none focus-visible:ring-3 disabled:cursor-not-allowed disabled:opacity-50 [&>svg]:pointer-events-none [&>svg]:shrink-0',
      triggerVariants[this.variant()],
      this.userClass(),
    ),
  );

  constructor() {
    const combobox = inject(HlmCombobox, { optional: true });
    afterNextRender(() => combobox?.triggerElement.set(this._button().nativeElement));
  }
}
