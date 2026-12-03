import type { BooleanInput } from '@angular/cdk/coercion';
import {
  afterNextRender,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  input,
  viewChild,
} from '@angular/core';
import { BrnFieldControlDescribedBy } from '@spartan-ng/brain/field';
import { BrnSelectTrigger, injectBrnSelectBase } from '@spartan-ng/brain/select';
import type { ClassValue } from 'cn';
import { hlm } from '../utils/hlm';
import { HlmSelect } from './hlm-select';

@Component({
  selector: 'hlm-select-trigger',
  exportAs: 'hlmSelectTrigger',
  imports: [BrnSelectTrigger, BrnFieldControlDescribedBy],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'contents',
    'data-slot': 'select-trigger-host',
    '[attr.aria-label]': 'null',
    '[attr.aria-describedby]': 'null',
  },
  template: `
    <button
      #button
      brnSelectTrigger
      [aria-describedby]="ariaDescribedBy()"
      brnFieldControlDescribedBy
      [forceInvalid]="forceInvalid()"
      [id]="buttonId()"
      [class]="_computedClass()"
      [aria-invalid]="ariaInvalidInput()"
      [attr.aria-label]="ariaLabel()"
      [attr.data-size]="size()"
      data-slot="select-trigger"
    >
      <ng-content />
      <svg
        data-slot="select-icon"
        xmlns="http://www.w3.org/2000/svg"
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
    </button>
  `,
})
export class HlmSelectTrigger {
  private static _id = 0;
  private readonly _select = injectBrnSelectBase();
  private readonly _button = viewChild.required<ElementRef<HTMLButtonElement>>('button');

  public readonly userClass = input<ClassValue>('', { alias: 'class' });
  protected readonly _computedClass = computed(() =>
    hlm(
      'border-input bg-background text-foreground dark:bg-input/30 dark:hover:bg-input/50 focus-visible:border-ring focus-visible:ring-ring/50 data-[matches-spartan-invalid=true]:ring-destructive/20 dark:data-[matches-spartan-invalid=true]:ring-destructive/40 data-[matches-spartan-invalid=true]:border-destructive dark:data-[matches-spartan-invalid=true]:border-destructive/50 data-placeholder:text-muted-foreground flex h-8 w-full min-w-0 items-center justify-between gap-2 rounded-md border px-3 text-left text-sm leading-[1.4] tracking-[-0.02em] whitespace-nowrap transition-colors outline-none select-none focus-visible:ring-3 data-[matches-spartan-invalid=true]:ring-3 data-[size=sm]:h-7 disabled:cursor-not-allowed disabled:opacity-50 *:data-[slot=select-value]:line-clamp-1 *:data-[slot=select-value]:min-w-0 *:data-[slot=select-value]:flex-1 *:data-[slot=select-value]:truncate *:data-[slot=select-placeholder]:flex-1 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-foreground',
      this.userClass(),
    ),
  );

  public readonly buttonId = input<string>(`hlm-select-trigger-${HlmSelectTrigger._id++}`);

  public readonly size = input<'default' | 'sm'>('default');

  public readonly ariaLabel = input<string | null>(null, { alias: 'aria-label' });

  public readonly ariaDescribedBy = input<string | null>(null, { alias: 'aria-describedby' });

  /** Whether to force the trigger into an invalid state. */
  public readonly forceInvalid = input<boolean, BooleanInput>(false, {
    transform: booleanAttribute,
  });

  /** Manual override for aria-invalid. When not set, auto-detects from the parent autocomplete error state. */
  public readonly ariaInvalidInput = input<boolean | undefined, BooleanInput>(undefined, {
    transform: (v: BooleanInput) => (v === '' || v === undefined ? undefined : booleanAttribute(v)),
    alias: 'aria-invalid',
  });

  constructor() {
    const hlmSelect = inject(HlmSelect, { optional: true });
    afterNextRender(() => hlmSelect?.triggerElement.set(this._button().nativeElement));
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const commitEmptyOption = (event: KeyboardEvent) => {
      if ((event.key !== 'Enter' && event.key !== ' ') || !this._select.isExpanded()) return;
      const item = this._select.keyManager.activeItem;
      const value = item?.value();
      if (!item || item.disabled || (value !== null && value !== undefined)) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      this._select.select(value);
    };
    host.addEventListener('keydown', commitEmptyOption, { capture: true });
    inject(DestroyRef).onDestroy(() =>
      host.removeEventListener('keydown', commitEmptyOption, { capture: true }),
    );
  }
}
