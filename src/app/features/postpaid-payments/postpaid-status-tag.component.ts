import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { HlmBadge } from '../../components/badge/hlm-badge';
import {
  MONTH_STATUS_LABELS,
  MonthStatus,
  PERIOD_STATUS_LABELS,
  PeriodStatus,
} from './postpaid.model';

export type PostpaidStatusTag =
  { kind: 'period'; status: PeriodStatus } | { kind: 'month'; status: MonthStatus };

/** Tag trạng thái kỳ (Tag 1797:23167, có viền) hoặc trạng thái tháng (Status 1801:30821, không viền). */
@Component({
  selector: 'app-postpaid-status-tag',
  imports: [HlmBadge],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<span
    hlmBadge
    variant="outline"
    class="tag"
    [attr.data-kind]="kind()"
    [attr.data-status]="status()"
    ><span class="dot" aria-hidden="true"></span>{{ label() }}</span
  >`,
  styleUrls: ['./postpaid-ui.scss'],
  styles: `
    :host {
      display: inline-flex;
    }

    .tag {
      height: 24px;
      gap: 6px;
      padding: 4px 12px;
      border-radius: 100px;
      font-size: 12px;
      line-height: 16px;
    }

    .dot {
      flex: none;
      border-radius: 50%;
      background: currentColor;
    }

    [data-kind='period'] {
      font-weight: 600;

      .dot {
        width: 6px;
        height: 6px;
      }
    }

    [data-kind='month'] {
      border-color: transparent;
      border-radius: 36px;
      background: transparent;
      font-weight: 500;

      .dot {
        width: 8px;
        height: 8px;
      }
    }

    [data-kind='period'][data-status='settled'] {
      border-color: var(--pp-settled-border);
      background: var(--pp-settled-bg);
      color: var(--pp-settled-text);
    }
    [data-kind='period'][data-status='overdue'] {
      border-color: var(--pp-overdue-border);
      background: var(--pp-overdue-bg);
      color: var(--pp-overdue-text);
    }
    [data-kind='period'][data-status='unpaid'] {
      border-color: var(--pp-unpaid-border);
      background: var(--pp-unpaid-bg);
      color: var(--pp-unpaid-text);
    }
    [data-kind='period'][data-status='partiallyPaid'] {
      border-color: var(--pp-partially-paid-border);
      background: var(--pp-partially-paid-bg);
      color: var(--pp-partially-paid-text);
    }
    [data-kind='period'][data-status='open'] {
      border-color: var(--pp-open-border);
      background: var(--pp-open-bg);
      color: var(--pp-open-text);
    }

    [data-kind='month'][data-status='overdue'] {
      color: var(--pp-month-overdue);
    }
    [data-kind='month'][data-status='inProgress'] {
      color: var(--pp-month-in-progress);
    }
    [data-kind='month'][data-status='completed'] {
      color: var(--pp-month-completed);
    }
    [data-kind='month'][data-status='noTransaction'] {
      color: var(--pp-month-no-transaction);
    }
  `,
})
export class PostpaidStatusTagComponent {
  readonly kind = input<PostpaidStatusTag['kind']>('period');
  readonly status = input.required<PeriodStatus | MonthStatus>();

  protected readonly label = computed(() => {
    const status = this.status();
    return this.kind() === 'month'
      ? MONTH_STATUS_LABELS[status as MonthStatus]
      : PERIOD_STATUS_LABELS[status as PeriodStatus];
  });
}
