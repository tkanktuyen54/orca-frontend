import { ChangeDetectionStrategy, Component, computed, input, model, output } from '@angular/core';
import { HlmButtonImports } from '../../../components/button';
import { HlmCollapsibleImports } from '../../../components/collapsible';
import { money, monthLabel } from '../postpaid-format';
import { PostpaidPeriodCardComponent } from '../postpaid-period/postpaid-period-card.component';
import { PostpaidStatusTagComponent } from '../postpaid-status-tag.component';
import { MonthSummary, PeriodActionEvent, PeriodSummary, POSTPAID_ICONS } from '../postpaid.model';

/** Khoá ổn định của thẻ kỳ trong tháng; kỳ Chưa chốt chưa có `id` (D22). */
export function periodKey(period: Pick<PeriodSummary, 'id' | 'month'>): string {
  return period.month + ':' + (period.id ?? 'open');
}

export type MonthPeriodsState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; periods: PeriodSummary[] };

/** Hàng tháng: thu gọn 1797:23117, mở 1801:30817 kèm danh sách kỳ 1797:23155 trên timeline 1827:11292. */
@Component({
  selector: 'app-postpaid-month-row',
  imports: [
    HlmButtonImports,
    HlmCollapsibleImports,
    PostpaidPeriodCardComponent,
    PostpaidStatusTagComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './postpaid-month-row.component.html',
  styleUrls: ['../postpaid-ui.scss', './postpaid-month-row.component.scss'],
})
export class PostpaidMonthRowComponent {
  readonly month = input.required<MonthSummary>();
  readonly expanded = model(false);
  readonly state = input<MonthPeriodsState | null>(null);
  readonly expandedPeriods = input<ReadonlySet<string>>(new Set());
  readonly periodToggle = output<{ key: string; expanded: boolean }>();
  readonly retry = output<void>();
  readonly action = output<PeriodActionEvent>();

  protected readonly icons = POSTPAID_ICONS;
  protected readonly money = money;
  protected readonly periodKey = periodKey;
  protected readonly label = computed(() => monthLabel(this.month().month));
  protected readonly periods = computed(() => {
    const state = this.state();
    return state?.status === 'ready' ? state.periods : null;
  });
  protected readonly error = computed(() => {
    const state = this.state();
    return state?.status === 'error' ? state.message : null;
  });
}
