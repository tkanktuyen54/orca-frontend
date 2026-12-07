import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { HlmCardImports } from '../../../components/card';
import { money } from '../postpaid-format';
import { Overview, POSTPAID_ICONS } from '../postpaid.model';

type SummaryTone = 'total' | 'paid' | 'remaining';

/** Ba thẻ Nhánh A (1799:11910, 1799:11935, 1799:11960) theo `summary` của năm đang chọn (D14). */
@Component({
  selector: 'app-postpaid-summary-cards',
  imports: [HlmCardImports],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @for (card of cards(); track card.tone) {
      <div hlmCard class="summary-card" role="group" [attr.aria-label]="card.label">
        <span class="icon" [attr.data-tone]="card.tone">
          <img [src]="card.icon" alt="" width="28" height="28" />
        </span>
        <span class="text">
          <span class="label">{{ card.label }}</span>
          <span class="value" [attr.data-tone]="card.tone" [class.danger]="card.danger">{{
            card.value
          }}</span>
        </span>
      </div>
    }
  `,
  styleUrls: ['../postpaid-ui.scss'],
  styles: `
    :host {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 16px;
    }

    .summary-card[hlmCard] {
      flex-direction: row;
      align-items: center;
      gap: 12px;
      min-width: 0;
      padding: 16px;
      border: 1px solid var(--pp-border);
      border-radius: 12px;
      box-shadow: none;
      background: var(--pp-surface);
    }

    .icon {
      display: grid;
      flex: none;
      place-items: center;
      width: 48px;
      height: 48px;
      border-radius: 6px;

      &[data-tone='total'] {
        background: #ffe8dc;
      }
      &[data-tone='paid'] {
        background: #e3f0e6;
      }
      &[data-tone='remaining'] {
        background: #ffe0e0;
      }

      img {
        width: 28px;
        height: 28px;
      }
    }

    .text {
      display: flex;
      min-width: 0;
      flex-direction: column;
      gap: 2px;
    }

    .label {
      overflow: hidden;
      color: var(--pp-text-subtle);
      font-size: 12px;
      font-weight: 600;
      line-height: 16px;
      text-overflow: ellipsis;
      text-transform: uppercase;
      white-space: nowrap;
    }

    .value {
      color: var(--pp-text-strong);
      font-size: 22px;
      font-weight: 700;
      line-height: 28px;
      letter-spacing: 0.2px;
      white-space: nowrap;

      &[data-tone='paid'] {
        color: var(--pp-primary);
      }
      &.danger {
        color: var(--pp-danger);
      }
    }
  `,
})
export class PostpaidSummaryCardsComponent {
  readonly summary = input.required<Overview['summary']>();

  protected readonly cards = computed(() => {
    const { totalDebtAmount, paidAmount, remainingAmount } = this.summary();
    const card = (tone: SummaryTone, label: string, icon: string, amount: number) => ({
      tone,
      label,
      icon,
      value: money(amount),
      danger: tone === 'remaining' && amount > 0,
    });
    return [
      card('total', 'Tổng công nợ', POSTPAID_ICONS.cardTotal, totalDebtAmount),
      card('paid', 'Đã thanh toán', POSTPAID_ICONS.cardPaid, paidAmount),
      card('remaining', 'Còn phải trả', POSTPAID_ICONS.cardRemaining, remainingAmount),
    ];
  });
}
