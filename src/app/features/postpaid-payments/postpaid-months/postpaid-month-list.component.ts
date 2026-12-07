import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
} from '@angular/core';
import { Subscription } from 'rxjs';
import { PostpaidApi } from '../postpaid-api.service';
import { postpaidError } from '../postpaid-errors';
import { IsoMonth, MonthSummary, PeriodActionEvent } from '../postpaid.model';
import { MonthPeriodsState, PostpaidMonthRowComponent } from './postpaid-month-row.component';

export { periodKey } from './postpaid-month-row.component';

/**
 * Bảng công nợ chi tiết (M2, M4): giữ thứ tự `months` của BE (D10), mở sẵn tháng hiện tại (D9) và
 * chỉ tải kỳ của tháng khi mở. Đổi `scope` (NCC hoặc năm) thì xoá cache và trạng thái mở.
 */
@Component({
  selector: 'app-postpaid-month-list',
  imports: [PostpaidMonthRowComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @for (month of months(); track month.month) {
      <app-postpaid-month-row
        [month]="month"
        [expanded]="expandedMonths().has(month.month)"
        (expandedChange)="toggle(month.month, $event)"
        [state]="periods()[month.month] ?? null"
        [expandedPeriods]="expandedPeriods()"
        (periodToggle)="togglePeriod($event.key, $event.expanded)"
        (retry)="load(month.month)"
        (action)="action.emit($event)"
      />
    }
  `,
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      gap: 16px;
    }
  `,
})
export class PostpaidMonthListComponent {
  private readonly api = inject(PostpaidApi);

  readonly supplierId = input.required<number>();
  readonly months = input.required<MonthSummary[]>();
  /** `supplierId:year` của dữ liệu đang hiện. */
  readonly scope = input.required<string>();
  readonly action = output<PeriodActionEvent>();

  protected readonly expandedMonths = signal<ReadonlySet<IsoMonth>>(new Set());
  protected readonly periods = signal<Readonly<Record<IsoMonth, MonthPeriodsState>>>({});
  protected readonly expandedPeriods = signal<ReadonlySet<string>>(new Set());
  private readonly requests = new Map<IsoMonth, Subscription>();
  private readonly tokens = new Map<IsoMonth, number>();
  private token = 0;

  constructor() {
    effect(() => {
      this.scope();
      untracked(() => this.reset());
    });
    inject(DestroyRef).onDestroy(() => this.cancelAll());
  }

  protected toggle(month: IsoMonth, expanded: boolean): void {
    this.expandedMonths.update((set) => toggled(set, month, expanded));
    if (expanded && !this.periods()[month]) this.load(month);
  }

  protected togglePeriod(key: string, expanded: boolean): void {
    this.expandedPeriods.update((set) => toggled(set, key, expanded));
  }

  /** Tải kỳ của tháng; lần tải lại giữ danh sách cũ tới khi có kết quả để thẻ kỳ không bị dựng lại. */
  load(month: IsoMonth): void {
    this.requests.get(month)?.unsubscribe();
    const token = ++this.token;
    this.tokens.set(month, token);
    const current = this.periods()[month];
    if (current?.status !== 'ready') this.setState(month, { status: 'loading' });
    this.requests.set(
      month,
      this.api.monthPeriods(this.supplierId(), month).subscribe({
        next: ({ periods }) => {
          if (this.tokens.get(month) === token) this.setState(month, { status: 'ready', periods });
        },
        error: async (error: unknown) => {
          const message = await postpaidError(error);
          if (this.tokens.get(month) === token) this.setState(month, { status: 'error', message });
        },
      }),
    );
  }

  /**
   * Sau mutation hoặc khi đóng dialog: tải lại các tháng đang mở trong `months`, xoá cache của tháng
   * đang đóng, rồi mở lại thẻ kỳ `reopen` (và tháng chứa nó).
   */
  refresh(months: IsoMonth[], reopen?: { month: IsoMonth; key: string }): void {
    const expanded = this.expandedMonths();
    for (const month of new Set(months)) {
      if (expanded.has(month)) this.load(month);
      else this.forget(month);
    }
    if (!reopen) return;
    this.togglePeriod(reopen.key, true);
    if (!this.expandedMonths().has(reopen.month)) this.toggle(reopen.month, true);
  }

  private reset(): void {
    this.cancelAll();
    this.periods.set({});
    this.expandedPeriods.set(new Set());
    const current = this.months()
      .filter((month) => month.isCurrentMonth)
      .map((month) => month.month);
    this.expandedMonths.set(new Set(current));
    current.forEach((month) => this.load(month));
  }

  private forget(month: IsoMonth): void {
    this.requests.get(month)?.unsubscribe();
    this.requests.delete(month);
    this.tokens.delete(month);
    this.periods.update(({ [month]: _, ...rest }) => rest);
  }

  private cancelAll(): void {
    this.requests.forEach((request) => request.unsubscribe());
    this.requests.clear();
    this.tokens.clear();
  }

  private setState(month: IsoMonth, state: MonthPeriodsState): void {
    this.periods.update((periods) => ({ ...periods, [month]: state }));
  }
}

function toggled<T>(set: ReadonlySet<T>, value: T, on: boolean): ReadonlySet<T> {
  if (set.has(value) === on) return set;
  const next = new Set(set);
  if (on) next.add(value);
  else next.delete(value);
  return next;
}
