import type { BooleanInput } from '@angular/cdk/coercion';
import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  forwardRef,
  inject,
  input,
  model,
  signal,
  viewChild,
} from '@angular/core';
import {
  type ControlValueAccessor,
  NG_VALIDATORS,
  NG_VALUE_ACCESSOR,
  type ValidationErrors,
  type Validator,
} from '@angular/forms';
import {
  BrnDateInput,
  type BrnDatePickerBase,
  provideBrnDatePicker,
} from '@spartan-ng/brain/date-picker';
import {
  type BrnPopover,
  BrnPopoverContent,
  provideBrnPopoverConfig,
  provideBrnPopoverDefaultOptions,
} from '@spartan-ng/brain/popover';
import { HlmCalendar } from '../calendar/hlm-calendar';
import { HlmSelectPopover } from '../select/hlm-select';
import {
  dateRangeError,
  dateToIso,
  formatDisplayDate,
  type HlmDateError,
  isoToDate,
  normalizeIsoDate,
  parseDisplayDate,
} from './hlm-date-format';

@Component({
  selector: 'hlm-date-input',
  exportAs: 'hlmDateInput',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block', 'data-slot': 'date-input' },
  template: `
    <div
      data-slot="date-input-control"
      class="flex h-8 w-full min-w-0 items-center gap-2 rounded-[8px] border border-[#e4e4e7] bg-white px-3 transition-colors focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50 has-[input[aria-invalid=true]]:border-destructive has-[input[aria-invalid=true]]:ring-3 has-[input[aria-invalid=true]]:ring-destructive/20 has-disabled:cursor-not-allowed has-disabled:opacity-50"
    >
      <input
        #input
        type="text"
        inputmode="numeric"
        autocomplete="off"
        maxlength="10"
        class="min-w-0 flex-1 bg-transparent text-sm leading-[1.4] tracking-[-0.02em] text-[#171a1f] outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed"
        [id]="inputId()"
        [value]="_inputValue()"
        [placeholder]="placeholder()"
        [disabled]="_disabled()"
        [attr.aria-label]="ariaLabel()"
        [attr.aria-labelledby]="ariaLabelledby()"
        [attr.aria-describedby]="ariaDescribedby()"
        [attr.aria-invalid]="_invalid() ? 'true' : null"
        [attr.data-matches-spartan-invalid]="_invalid() ? 'true' : null"
        (input)="_handleInputChange($event)"
        (focus)="_handleFocus()"
        (blur)="_handleBlur()"
        (click)="_handleClick()"
        (keydown.enter)="_handleEnter($event)"
        (keydown.alt.arrowdown)="_openFromKeyboard($event)"
      />
      <button
        type="button"
        data-slot="date-input-calendar"
        class="-me-1 grid size-6 shrink-0 place-items-center rounded-md text-[#09090b] outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none"
        aria-haspopup="dialog"
        [attr.aria-label]="calendarAriaLabel()"
        [attr.aria-expanded]="_expanded()"
        [attr.aria-controls]="_expanded() ? _popover().id() : null"
        [disabled]="_disabled()"
        (click)="_toggle()"
      >
        <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
          <path
            d="M13 2H11.5V1.5C11.5 1.36739 11.4473 1.24021 11.3536 1.14645C11.2598 1.05268 11.1326 1 11 1C10.8674 1 10.7402 1.05268 10.6464 1.14645C10.5527 1.24021 10.5 1.36739 10.5 1.5V2H5.5V1.5C5.5 1.36739 5.44732 1.24021 5.35355 1.14645C5.25979 1.05268 5.13261 1 5 1C4.86739 1 4.74021 1.05268 4.64645 1.14645C4.55268 1.24021 4.5 1.36739 4.5 1.5V2H3C2.73478 2 2.48043 2.10536 2.29289 2.29289C2.10536 2.48043 2 2.73478 2 3V13C2 13.2652 2.10536 13.5196 2.29289 13.7071C2.48043 13.8946 2.73478 14 3 14H13C13.2652 14 13.5196 13.8946 13.7071 13.7071C13.8946 13.5196 14 13.2652 14 13V3C14 2.73478 13.8946 2.48043 13.7071 2.29289C13.5196 2.10536 13.2652 2 13 2ZM4.5 3V3.5C4.5 3.63261 4.55268 3.75979 4.64645 3.85355C4.74021 3.94732 4.86739 4 5 4C5.13261 4 5.25979 3.94732 5.35355 3.85355C5.44732 3.75979 5.5 3.63261 5.5 3.5V3H10.5V3.5C10.5 3.63261 10.5527 3.75979 10.6464 3.85355C10.7402 3.94732 10.8674 4 11 4C11.1326 4 11.2598 3.94732 11.3536 3.85355C11.4473 3.75979 11.5 3.63261 11.5 3.5V3H13V5H3V3H4.5ZM13 13H3V6H13V13Z"
          />
        </svg>
      </button>
    </div>
  `,
})
export class HlmDateInput extends BrnDateInput<string> {
  private readonly _picker = inject(HlmDatePicker);

  readonly text = computed(() => this._inputValue());
  protected readonly _expanded = computed(() => this._popover().stateComputed() === 'open');
  protected readonly _invalid = computed(
    () => this.ariaInvalidInput() ?? (this.forceInvalid() || this._picker.error() !== null),
  );

  protected parseValue(value: string): string | null {
    return this._picker.parse(value);
  }

  protected formatInputValue(value: string): string {
    return formatDisplayDate(value);
  }

  protected override _commitDate(): void {
    this._picker.commitText(this._inputValue());
    super._commitDate();
  }

  syncText(): void {
    this._inputValue.set(this._picker.formattedDate() ?? '');
  }

  protected _toggle(): void {
    this._popover().toggle();
  }

  protected _openFromKeyboard(event: Event): void {
    event.preventDefault();
    this._open();
  }
}

let nextId = 0;

@Component({
  selector: 'hlm-date-picker',
  exportAs: 'hlmDatePicker',
  imports: [HlmDateInput, HlmCalendar, BrnPopoverContent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => HlmDatePicker), multi: true },
    { provide: NG_VALIDATORS, useExisting: forwardRef(() => HlmDatePicker), multi: true },
    provideBrnDatePicker(forwardRef(() => HlmDatePicker)),
    provideBrnPopoverConfig({ align: 'start', sideOffset: 6 }),
    provideBrnPopoverDefaultOptions({ autoFocus: false }),
  ],
  hostDirectives: [
    {
      directive: HlmSelectPopover,
      inputs: ['align', 'sideOffset'],
      outputs: ['stateChanged', 'closed'],
    },
  ],
  host: {
    class: 'block',
    'data-slot': 'date-picker',
    '[attr.aria-label]': 'null',
    '[attr.aria-labelledby]': 'null',
    '[attr.aria-describedby]': 'null',
    '[attr.aria-invalid]': 'null',
  },
  template: `
    <hlm-date-input
      [inputId]="inputId()"
      [placeholder]="placeholder()"
      [aria-label]="ariaLabel()"
      [aria-labelledby]="ariaLabelledby()"
      [aria-describedby]="ariaDescribedby()"
      [aria-invalid]="ariaInvalid()"
      [forceInvalid]="forceInvalid()"
      [calendarAriaLabel]="calendarAriaLabel()"
      [showClear]="false"
    />
    <div
      *brnPopoverContent
      data-slot="date-picker-content"
      class="bg-popover text-popover-foreground rounded-lg border shadow-[0_4px_40px_0_rgb(0_0_0/0.1)]"
    >
      <hlm-calendar
        autoFocus
        [date]="_calendarDate()"
        [min]="_minDate()"
        [max]="_maxDate()"
        [defaultFocusedDate]="_focusDate()"
        (dateChange)="_pick($event)"
      />
    </div>
  `,
})
export class HlmDatePicker implements ControlValueAccessor, Validator, BrnDatePickerBase<string> {
  private readonly _brnPopover: BrnPopover = inject(HlmSelectPopover);
  private readonly _input = viewChild(HlmDateInput);
  private _onChange?: (value: string | null) => void;
  private _onTouched?: () => void;
  private _onValidatorChange?: () => void;

  readonly date = model<string | null>(null);
  readonly min = input<string | null>(null);
  readonly max = input<string | null>(null);
  readonly disabled = input<boolean, BooleanInput>(false, { transform: booleanAttribute });
  readonly inputId = input(`hlm-date-picker-${++nextId}`);
  readonly placeholder = input('dd/mm/yyyy');
  readonly ariaLabel = input<string | null>(null, { alias: 'aria-label' });
  readonly ariaLabelledby = input<string | null>(null, { alias: 'aria-labelledby' });
  readonly ariaDescribedby = input<string | null>(null, { alias: 'aria-describedby' });
  readonly ariaInvalid = input<boolean | undefined, BooleanInput>(undefined, {
    alias: 'aria-invalid',
    transform: (v: BooleanInput) => (v === '' || v === undefined ? undefined : booleanAttribute(v)),
  });
  readonly forceInvalid = input<boolean, BooleanInput>(false, { transform: booleanAttribute });
  readonly calendarAriaLabel = input('Mở lịch');

  private readonly _formDisabled = signal(false);
  private readonly _committedText = signal('');
  private readonly _min = computed(() => normalizeIsoDate(this.min()));
  private readonly _max = computed(() => normalizeIsoDate(this.max()));
  private readonly _value = computed(() => normalizeIsoDate(this.date()));

  readonly popover = computed(() => this._brnPopover);
  readonly value = this._value;
  readonly disabledState = computed(() => this.disabled() || this._formDisabled());
  readonly hasDate = computed(() => this._value() !== null);
  readonly formattedDate = computed(() => {
    const value = this._value();
    return value ? formatDisplayDate(value) : undefined;
  });
  readonly inputText = computed(() => this._input()?.text() ?? '');
  readonly error = computed<HlmDateError | null>(() => {
    const value = this._value();
    if (value) return dateRangeError(value, this._min(), this._max());
    const text = this._committedText();
    if (!text) return null;
    const parsed = parseDisplayDate(text);
    return parsed ? dateRangeError(parsed, this._min(), this._max()) : 'format';
  });

  protected readonly _calendarDate = computed(() => {
    const value = this._value();
    return value ? isoToDate(value) : undefined;
  });
  protected readonly _minDate = computed(() => {
    const min = this._min();
    return min ? isoToDate(min) : undefined;
  });
  protected readonly _maxDate = computed(() => {
    const max = this._max();
    return max ? isoToDate(max) : undefined;
  });
  protected readonly _focusDate = computed(() =>
    this._value() ? undefined : (this._maxDate() ?? this._minDate()),
  );

  parse(text: string): string | null {
    const parsed = parseDisplayDate(text);
    return parsed && !dateRangeError(parsed, this._min(), this._max()) ? parsed : null;
  }

  commitText(text: string): void {
    this._committedText.set(text.trim());
    this._onValidatorChange?.();
  }

  updateDate(value: string | null): void {
    if (value === this._value()) return;
    this.date.set(value);
    this._onChange?.(value);
  }

  touched(): void {
    this._onTouched?.();
  }

  protected _pick(date: Date | undefined): void {
    if (date) {
      const value = dateToIso(date);
      this.commitText(formatDisplayDate(value));
      this.updateDate(value);
      this.touched();
    }
    this._brnPopover.close();
  }

  writeValue(value: string | null): void {
    this._committedText.set('');
    this.date.set(normalizeIsoDate(value));
    this._input()?.syncText();
  }

  registerOnChange(fn: (value: string | null) => void): void {
    this._onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this._onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this._formDisabled.set(isDisabled);
  }

  validate(): ValidationErrors | null {
    switch (this.error()) {
      case 'format':
        return { dateFormat: true };
      case 'min':
        return { dateMin: { min: this._min() } };
      case 'max':
        return { dateMax: { max: this._max() } };
      default:
        return null;
    }
  }

  registerOnValidatorChange(fn: () => void): void {
    this._onValidatorChange = fn;
  }
}
