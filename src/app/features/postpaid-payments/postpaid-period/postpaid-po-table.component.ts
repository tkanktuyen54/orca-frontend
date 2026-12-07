import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { HlmAvatarImports } from '../../../components/avatar';
import { HlmTableContainer, HlmTableImports } from '../../../components/table/hlm-table';
import { initials, localDate, money } from '../postpaid-format';
import { PurchaseOrder } from '../postpaid.model';

/** `card`: bảng PO trong thẻ kỳ (1711:16491, 1943:9941). `dialog`: bảng trong modal Chốt có dòng tổng (1801:33825). */
export type PostpaidPoTableMode = 'card' | 'dialog';

const AVATAR_COLORS = ['#39995f', '#cfa000', '#3b7ad9', '#e2711d', '#7c5cd6', '#d14b8f'];

/**
 * Bảng PO giữ đúng thứ tự BE trả; dòng không có link, không nhận focus và không điều hướng (D16, O5).
 * FE-4 dùng `mode="dialog"` kèm `totalAmount` để có dòng chân "TỔNG CÔNG NỢ" và `loading` khi preview lại.
 */
@Component({
  selector: 'app-postpaid-po-table',
  imports: [HlmTableImports, HlmTableContainer, HlmAvatarImports],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      hlmTableContainer
      class="po-frame"
      [attr.data-mode]="mode()"
      [attr.aria-busy]="loading() || null"
    >
      <table
        hlmTable
        class="po-table"
        [attr.aria-labelledby]="labelledBy()"
        [attr.aria-label]="labelledBy() ? null : label()"
      >
        <thead hlmTHead>
          <tr hlmTr>
            <th hlmTh scope="col" class="col-time">Thời gian</th>
            <th hlmTh scope="col" class="col-code">Mã PO</th>
            @if (mode() === 'card') {
              <th hlmTh scope="col" class="col-owner">Người phụ trách</th>
            }
            <th hlmTh scope="col" class="col-amount">Giá trị</th>
          </tr>
        </thead>
        <tbody hlmTBody>
          @for (order of orders(); track order.id) {
            <tr hlmTr>
              <td hlmTd>{{ localDate(order.orderedAt) }}</td>
              <td hlmTd class="code">{{ order.code }}</td>
              @if (mode() === 'card') {
                <td hlmTd>
                  <span class="owner">
                    <hlm-avatar class="owner-avatar">
                      @if (order.responsible.avatarUrl; as url) {
                        <img hlmAvatarImage [src]="url" alt="" />
                      }
                      <span hlmAvatarFallback [style.background]="avatarColor(order)">{{
                        initials(order.responsible.fullName)
                      }}</span>
                    </hlm-avatar>
                    <span class="owner-name">{{ order.responsible.fullName }}</span>
                  </span>
                </td>
              }
              <td hlmTd class="amount">{{ money(order.amount) }}</td>
            </tr>
          } @empty {
            <tr hlmTr class="empty-row">
              <td hlmTd class="empty" [attr.colspan]="columns()">
                Không có đơn mua hàng trong kỳ.
              </td>
            </tr>
          }
        </tbody>
        @if (mode() === 'dialog' && totalAmount() !== null) {
          <tfoot>
            <tr hlmTr class="total-row">
              <th scope="row" [attr.colspan]="columns() - 1">Tổng công nợ</th>
              <td class="total">{{ money(totalAmount() ?? 0) }}</td>
            </tr>
          </tfoot>
        }
      </table>
    </div>
  `,
  styleUrls: ['../postpaid-ui.scss'],
  styles: `
    :host {
      display: block;
    }

    .po-frame {
      overflow: hidden auto;
      border: 1px solid var(--pp-border-input);
      border-radius: 12px;
      background: var(--pp-surface);
      transition: opacity 120ms ease;

      &[data-mode='dialog'] {
        border-color: var(--pp-border);
      }

      &[aria-busy='true'] {
        opacity: 0.55;
      }
    }

    .po-table {
      border-collapse: collapse;
      table-layout: fixed;
      color: var(--pp-text);
      font-size: 14px;
      line-height: 1.4;
      letter-spacing: -0.28px;
    }

    tr[hlmTr] {
      border: 0;

      &:hover {
        background: transparent;
      }
    }

    th[hlmTh] {
      position: relative;
      height: 40px;
      padding: 0 16px;
      background: #f4f4f5;
      color: var(--pp-text-muted);
      font-size: 13px;
      font-weight: 600;
      letter-spacing: -0.26px;
      text-transform: uppercase;

      &:not(:last-child)::after {
        position: absolute;
        top: 7px;
        right: 0;
        width: 1px;
        height: 26px;
        background: #d4d4d8;
        content: '';
      }
    }

    .col-time {
      width: 180px;
    }

    .col-code {
      width: 300px;
    }

    .col-amount {
      text-align: end;
    }

    [data-mode='dialog'] {
      .col-time {
        width: 146px;
      }

      .col-code {
        width: auto;
      }

      .col-amount {
        width: 34%;
      }
    }

    td[hlmTd] {
      height: 52px;
      padding: 0 16px;
      overflow: hidden;
      border-top: 1px solid var(--pp-border-input);
      text-overflow: ellipsis;
    }

    .amount {
      font-weight: 600;
      text-align: end;
    }

    [data-mode='dialog'] .amount {
      font-weight: 400;
    }

    .owner {
      display: flex;
      align-items: center;
      gap: 8px;
      min-width: 0;
    }

    .owner-avatar {
      width: 32px;
      height: 32px;
    }

    .owner-name {
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .empty {
      color: var(--pp-text-muted);
      text-align: center;
    }

    .total-row {
      background: #f4f4f5;

      th,
      td {
        height: 40px;
        padding: 0 16px;
        font-weight: 600;
      }

      th {
        color: var(--pp-text-muted);
        font-size: 13px;
        letter-spacing: -0.26px;
        text-align: start;
        text-transform: uppercase;
      }
    }

    .total {
      color: var(--pp-success);
      font-size: 16px;
      letter-spacing: -0.32px;
      text-align: end;
    }
  `,
})
export class PostpaidPurchaseOrderTableComponent {
  readonly orders = input.required<readonly PurchaseOrder[]>();
  readonly mode = input<PostpaidPoTableMode>('card');
  /** Chỉ dùng ở `mode="dialog"`; `null` thì không có dòng tổng. */
  readonly totalAmount = input<number | null>(null);
  /** Preview đang tải lại: làm mờ bảng và đặt `aria-busy`. */
  readonly loading = input(false);
  /** ID tiêu đề khối dùng làm tên bảng; thiếu thì dùng `label`. */
  readonly labelledBy = input<string | null>(null);
  readonly label = input('Đơn mua hàng');

  protected readonly columns = computed(() => (this.mode() === 'card' ? 4 : 3));
  protected readonly localDate = localDate;
  protected readonly money = money;
  protected readonly initials = initials;

  protected avatarColor(order: PurchaseOrder): string {
    return AVATAR_COLORS[Math.abs(order.responsible.employeeId) % AVATAR_COLORS.length];
  }
}
