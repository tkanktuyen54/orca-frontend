import type { BooleanInput, NumberInput } from '@angular/cdk/coercion';
import {
  afterNextRender,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  input,
  model,
  viewChild,
} from '@angular/core';
import {
  BrnCalendar,
  BrnCalendarCell,
  BrnCalendarCellButton,
  BrnCalendarGrid,
  BrnCalendarHeader,
  BrnCalendarNextButton,
  BrnCalendarPreviousButton,
  BrnCalendarWeek,
  BrnCalendarWeekday,
  injectBrnCalendarI18n,
  provideBrnCalendarI18n,
  type Weekday,
} from '@spartan-ng/brain/calendar';
import { injectDateAdapter } from '@spartan-ng/brain/date-time';
import type { ClassValue } from 'cn';
import { buttonVariants } from '../button/hlm-button';
import { hlm } from '../utils/hlm';
import { HLM_CALENDAR_VI_I18N } from './hlm-calendar-i18n';

@Component({
  selector: 'hlm-calendar',
  exportAs: 'hlmCalendar',
  imports: [
    BrnCalendar,
    BrnCalendarHeader,
    BrnCalendarNextButton,
    BrnCalendarPreviousButton,
    BrnCalendarWeekday,
    BrnCalendarWeek,
    BrnCalendarCellButton,
    BrnCalendarCell,
    BrnCalendarGrid,
  ],
  providers: [provideBrnCalendarI18n(HLM_CALENDAR_VI_I18N)],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'data-slot': 'calendar' },
  template: `
    <div
      brnCalendar
      [min]="min()"
      [max]="max()"
      [disabled]="disabled()"
      [(date)]="date"
      [dateDisabled]="dateDisabled()"
      [weekStartsOn]="weekStartsOn()"
      [defaultFocusedDate]="defaultFocusedDate()"
      [class]="_computedClass()"
    >
      <div class="relative flex h-8 items-center justify-center">
        <div brnCalendarHeader class="text-sm font-medium">{{ _heading() }}</div>
        <button brnCalendarPreviousButton [class]="_previousClass" data-slot="calendar-previous">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path d="m15 18-6-6 6-6" />
          </svg>
        </button>
        <button brnCalendarNextButton [class]="_nextClass" data-slot="calendar-next">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path d="m9 18 6-6-6-6" />
          </svg>
        </button>
      </div>
      <table brnCalendarGrid class="mt-3 w-full border-collapse">
        <thead>
          <tr class="flex">
            <th
              *brnCalendarWeekday="let weekday"
              scope="col"
              class="text-muted-foreground w-8 text-[0.8rem] font-normal"
              [attr.aria-label]="_i18n.config().labelWeekday(weekday)"
            >
              {{ _i18n.config().formatWeekdayName(weekday) }}
            </th>
          </tr>
        </thead>
        <tbody role="rowgroup">
          <tr *brnCalendarWeek="let week" class="mt-1 flex w-full">
            @for (day of week; track _dateAdapter.getTime(day)) {
              <td brnCalendarCell class="relative p-0 text-center text-sm">
                <button brnCalendarCellButton [date]="day" [class]="_cellClass">
                  {{ _dateAdapter.getDate(day) }}
                </button>
              </td>
            }
          </tr>
        </tbody>
      </table>
    </div>
  `,
})
export class HlmCalendar<T = Date> {
  protected readonly _i18n = injectBrnCalendarI18n();
  protected readonly _dateAdapter = injectDateAdapter<T>();
  private readonly _host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly _calendar = viewChild.required<BrnCalendar<T>>(BrnCalendar);

  readonly userClass = input<ClassValue>('', { alias: 'class' });
  readonly min = input<T>();
  readonly max = input<T>();
  readonly disabled = input<boolean, BooleanInput>(false, { transform: booleanAttribute });
  readonly date = model<T>();
  readonly dateDisabled = input<(date: T) => boolean>(() => false);
  readonly weekStartsOn = input<Weekday | undefined, NumberInput>(undefined, {
    transform: (value) =>
      value === undefined || value === null ? undefined : (Number(value) as Weekday),
  });
  readonly defaultFocusedDate = input<T>();
  readonly autoFocus = input<boolean, BooleanInput>(false, { transform: booleanAttribute });

  protected readonly _computedClass = computed(() => hlm('block w-fit p-3', this.userClass()));
  protected readonly _heading = computed(() => {
    const focused = this._calendar().focusedDate();
    return this._i18n
      .config()
      .formatHeader(this._dateAdapter.getMonth(focused), this._dateAdapter.getYear(focused));
  });
  private readonly _navClass = hlm(
    buttonVariants({ variant: 'ghost', size: 'icon-sm' }),
    'absolute disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4',
  );
  protected readonly _previousClass = hlm(this._navClass, 'start-0');
  protected readonly _nextClass = hlm(this._navClass, 'end-0');
  protected readonly _cellClass = hlm(
    'inline-flex size-8 items-center justify-center rounded-md p-0 text-sm font-normal outline-none transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 data-outside:text-muted-foreground data-today:bg-muted data-today:font-medium data-selected-single:bg-primary data-selected-single:text-primary-foreground data-disabled:pointer-events-none data-disabled:opacity-40',
  );

  constructor() {
    afterNextRender(() => {
      if (!this.autoFocus()) return;
      this._host.querySelector<HTMLElement>('[role="gridcell"][tabindex="0"]')?.focus();
    });
  }
}
