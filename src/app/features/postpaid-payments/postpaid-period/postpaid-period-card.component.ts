import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  linkedSignal,
  model,
  output,
} from '@angular/core';
import { HlmCollapsibleImports } from '../../../components/collapsible';
import { businessDate, localDate, money, periodRange } from '../postpaid-format';
import { PostpaidStatusTagComponent } from '../postpaid-status-tag.component';
import { DueState, PeriodActionEvent, PeriodSummary, POSTPAID_ICONS } from '../postpaid.model';
import { PostpaidPeriodDetailComponent } from './postpaid-period-detail.component';

let nextId = 0;

const DUE_ICONS: Record<DueState, string> = {
  none: POSTPAID_ICONS.calendar,
  normal: POSTPAID_ICONS.calendar,
  dueSoon: POSTPAID_ICONS.calendarDueSoon,
  overdue: POSTPAID_ICONS.calendarOverdue,
};

/**
 * Thẻ kỳ (M4–M9): `<article aria-labelledby>` trỏ chuỗi header, nút header là trigger của Helm collapsible (K4).
 * Thân thẻ (`app-postpaid-period-detail`) chỉ dựng và tải khi mở. `open-period = null` thì bỏ cả thẻ (D22).
 */
@Component({
  selector: 'app-postpaid-period-card',
  imports: [HlmCollapsibleImports, PostpaidStatusTagComponent, PostpaidPeriodDetailComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[attr.data-status]': 'period().status', '[hidden]': 'missing()' },
  templateUrl: './postpaid-period-card.component.html',
  styleUrls: ['../postpaid-ui.scss', './postpaid-period-card.component.scss'],
})
export class PostpaidPeriodCardComponent {
  readonly period = input.required<PeriodSummary>();
  readonly expanded = model(false);
  readonly action = output<PeriodActionEvent>();

  protected readonly headingId = 'postpaid-period-heading-' + ++nextId;
  protected readonly icons = POSTPAID_ICONS;
  /** Đặt lại mỗi khi overview truyền kỳ mới. */
  protected readonly missing = linkedSignal({ source: this.period, computation: () => false });

  protected readonly range = computed(() => periodRange(this.period()));
  protected readonly closing = computed(() => {
    const period = this.period();
    return period.status === 'open' || !period.closedAt
      ? 'Đang mở'
      : 'Chốt ' + localDate(period.closedAt);
  });
  protected readonly amount = computed(() => {
    const total = this.period().totalAmount;
    return total ? money(total) : '-';
  });
  protected readonly tentative = computed(() => {
    const period = this.period();
    return period.isTentative && period.totalAmount > 0;
  });
  protected readonly dueState = computed<DueState>(() => {
    const { dueDate, dueState } = this.period();
    return dueDate ? dueState : 'none';
  });
  protected readonly dueText = computed(() => {
    const { dueDate } = this.period();
    const state = this.dueState();
    if (state === 'none' || !dueDate) return 'Chưa có hạn thanh toán';
    const text = 'Hạn: ' + businessDate(dueDate);
    if (state === 'dueSoon') return text + ' - Sắp đến hạn';
    if (state === 'overdue') return text + ' - quá hạn';
    return text;
  });
  protected readonly dueIcon = computed(() => DUE_ICONS[this.dueState()]);
}
