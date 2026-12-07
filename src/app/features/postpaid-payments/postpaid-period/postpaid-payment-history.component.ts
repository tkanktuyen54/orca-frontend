import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { HlmButtonImports } from '../../../components/button';
import { localDateTime, money } from '../postpaid-format';
import { Payment, POSTPAID_ICONS } from '../postpaid.model';

let nextId = 0;

/**
 * Lịch sử thanh toán (1796:21124, danh sách 1796:21333), giữ thứ tự BE (lần mới nhất trước).
 * `<ol aria-labelledby>` trỏ tiêu đề khối (K4). Nút ✏️ chỉ có khi lần đó có `updatePayment` (D5, không có frame).
 */
@Component({
  selector: 'app-postpaid-payment-history',
  imports: [HlmButtonImports],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="payments">
      <h3 class="pp-section-title" [id]="titleId">Lịch sử thanh toán</h3>
      <ol class="payment-list" [attr.aria-labelledby]="titleId">
        @for (payment of payments(); track payment.id) {
          <li class="payment">
            <span class="timeline-head" aria-hidden="true"></span>
            <div class="chips">
              <span class="chip chip-no">
                <img [src]="icons.creditCardSuccess" alt="" width="14" height="14" />Lần
                {{ payment.no }}
              </span>
              <span class="chip chip-date">
                <img [src]="icons.calendarMuted" alt="" width="14" height="14" />{{
                  localDateTime(payment.paidAt)
                }}
              </span>
              @if (payment.availableActions.includes('updatePayment')) {
                <button
                  hlmBtn
                  variant="ghost"
                  size="icon-xs"
                  type="button"
                  class="edit"
                  [attr.aria-label]="'Chỉnh sửa lần thanh toán ' + payment.no"
                  (click)="edit.emit(payment)"
                >
                  <img [src]="icons.edit" alt="" width="16" height="16" />
                </button>
              }
            </div>
            <dl class="facts">
              <div>
                <dt>Tổng giá trị thanh toán:</dt>
                <dd>{{ money(payment.amount) }}</dd>
              </div>
              <div>
                <dt>Người ghi nhận:</dt>
                <dd>{{ payment.recordedBy.username }} - {{ payment.recordedBy.fullName }}</dd>
              </div>
            </dl>
          </li>
        }
      </ol>
    </section>
  `,
  styleUrls: ['../postpaid-ui.scss'],
  styles: `
    :host {
      display: block;
    }

    .payments {
      display: grid;
      gap: 8px;
    }

    .pp-section-title {
      margin: 0;
      color: var(--pp-text-muted);
      font-size: 14px;
      font-weight: 600;
      line-height: 1.4;
      text-transform: uppercase;
    }

    .payment-list {
      margin: 0;
      padding: 0;
      list-style: none;
    }

    .payment {
      position: relative;
      display: grid;
      gap: 8px;
      padding: 0 0 24px 26px;

      &:last-child {
        padding-bottom: 0;
      }

      &:not(:last-child)::after {
        position: absolute;
        top: 17px;
        bottom: 0;
        left: 5px;
        width: 1px;
        background: #c7e0cd;
        content: '';
      }
    }

    .timeline-head {
      position: absolute;
      top: 6px;
      left: 0;
      width: 10px;
      height: 10px;
      border: 2px solid var(--pp-success);
      border-radius: 100px;
      background: var(--pp-surface);
    }

    .chips {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .chip {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      padding: 4px 8px;
      border: 1px solid;
      border-radius: 6px;
      opacity: 0.8;
      font-size: 11px;
      font-weight: 600;
      line-height: 1.4;
      letter-spacing: -0.22px;
      white-space: nowrap;
    }

    .chip-no {
      border-color: #c7e0cd;
      background: var(--pp-primary-soft);
      color: var(--pp-success);
    }

    .chip-date {
      border-color: var(--pp-border-input);
      background: #f4f4f5;
      color: var(--pp-text-muted);
    }

    .edit[hlmBtn] {
      width: 24px;
      height: 24px;
      border-radius: 4px;
    }

    .facts {
      display: flex;
      flex-wrap: wrap;
      gap: 8px 103px;
      margin: 0;

      div {
        display: flex;
        align-items: flex-end;
        gap: 8px;
        min-width: 254px;
      }

      dt {
        color: var(--pp-text-muted);
        font-size: 12px;
        font-weight: 600;
        line-height: 16px;
      }

      dd {
        margin: 0;
        color: #171717;
        font-size: 14px;
        line-height: 20px;
        letter-spacing: -0.28px;
      }
    }
  `,
})
export class PostpaidPaymentHistoryComponent {
  readonly payments = input.required<readonly Payment[]>();
  readonly edit = output<Payment>();

  protected readonly titleId = 'postpaid-payments-' + ++nextId;
  protected readonly icons = POSTPAID_ICONS;
  protected readonly money = money;
  protected readonly localDateTime = localDateTime;
}
