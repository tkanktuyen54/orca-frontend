import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { HlmCardImports } from '../../../components/card';
import { HlmProgressImports } from '../../../components/progress';
import { money } from '../postpaid-format';
import { DepositSummary, POSTPAID_ICONS } from '../postpaid.model';

/**
 * Khối cọc Nhánh B (thẻ 1799:18472, banner 1799:18505) thay ba thẻ. Số liệu, `level` và số kỳ quá hạn
 * do BE tính trên mọi năm (D21); FE hiện nguyên, chỉ giới hạn độ dài thanh ở 100%.
 */
@Component({
  selector: 'app-postpaid-deposit-card',
  imports: [HlmCardImports, HlmProgressImports],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div hlmCard class="deposit-card" [attr.data-level]="deposit().level">
      <div class="row">
        <span class="label">Đã dùng</span>
        <span class="label">{{ exceeded() ? 'Quá' : 'Còn lại' }}</span>
      </div>
      <div class="row">
        <span class="amount used">{{ money(deposit().usedAmount) }}</span>
        <span class="amount" [class.danger]="exceeded()">{{
          money(exceeded() ? deposit().exceededAmount : deposit().remainingAmount)
        }}</span>
      </div>
      <hlm-progress
        class="bar"
        aria-label="Tỷ lệ cọc đã dùng"
        [value]="barValue()"
        [max]="100"
        [getValueLabel]="valueLabel"
      >
        <hlm-progress-indicator class="fill" />
      </hlm-progress>
      <div class="row notes">
        <span>{{ deposit().usedPercent }}% tổng cọc</span>
        <span class="total"
          ><strong>{{ money(deposit().depositAmount) }}</strong> tổng</span
        >
        <span [class.danger]="exceeded()"
          >{{ exceeded() ? deposit().exceededPercent : deposit().remainingPercent }}%</span
        >
      </div>
    </div>
    @if (deposit().overduePeriodCount > 0) {
      <p class="banner" role="alert">
        <img [src]="warningIcon" alt="" width="20" height="20" />
        <span>Có {{ deposit().overduePeriodCount }} kỳ quá hạn thanh toán - cần xử lý ngay</span>
      </p>
    }
  `,
  styleUrls: ['../postpaid-ui.scss'],
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    .deposit-card[hlmCard] {
      gap: 4px;
      padding: 12px;
      border: 1px solid var(--pp-border);
      border-radius: 12px;
      box-shadow: none;
      background: var(--pp-surface);
    }

    .row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
    }

    .label {
      color: var(--pp-text-muted);
      font-size: 12px;
      font-weight: 600;
      line-height: 16px;
    }

    .amount {
      color: #4e5256;
      font-size: 20px;
      font-weight: 600;
      line-height: 1.4;
      letter-spacing: -0.4px;
      white-space: nowrap;
    }

    // "Đã dùng" theo level (K14): dưới ngưỡng xanh, từ ngưỡng trở lên #202124.
    .used {
      color: var(--pp-text-strong);
    }
    [data-level='normal'] .used {
      color: var(--pp-success);
    }

    .amount.danger,
    .notes .danger {
      color: var(--pp-danger-text);
    }

    .bar {
      height: 8px;
      border-radius: 100px;
      background: #f1f3f4;
    }

    .fill {
      border-radius: 100px;
      background: var(--pp-danger);
    }
    [data-level='normal'] .fill {
      background: var(--pp-success);
    }

    .notes {
      color: var(--pp-text-muted);
      font-size: 13px;
      font-weight: 500;
      line-height: 1.4;
      letter-spacing: -0.26px;
      white-space: nowrap;
    }

    .total {
      color: #09150d;

      strong {
        font-weight: 700;
      }
    }

    // Toast message _ fail 1799:18505.
    .banner {
      display: flex;
      align-items: center;
      gap: 4px;
      margin: 0;
      padding: 10px 12px;
      border: 1px solid var(--pp-danger-border);
      border-radius: 8px;
      background: var(--pp-danger-soft);
      color: var(--pp-danger-text);
      font-size: 14px;
      line-height: 1.4;
      letter-spacing: -0.28px;

      img {
        flex: none;
        width: 20px;
        height: 20px;
      }
    }
  `,
})
export class PostpaidDepositCardComponent {
  readonly deposit = input.required<DepositSummary>();

  protected readonly money = money;
  protected readonly warningIcon = POSTPAID_ICONS.warning;
  protected readonly exceeded = computed(() => this.deposit().level === 'exceeded');
  /** Thanh progress không nhận giá trị lớn hơn `max` (#39); phần trên 100% chỉ nằm trong nhãn. */
  protected readonly barValue = computed(() =>
    Math.min(100, Math.max(0, this.deposit().usedPercent)),
  );
  protected readonly valueLabel = () => this.deposit().usedPercent + '% tổng cọc';
}
