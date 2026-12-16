import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { formatLiters, formatMoney, supplierMark } from '../purchase-format';
import { Line } from '../purchase-plans.model';

/**
 * Dòng NCC chỉ đọc (394:10387: số thứ tự + logo + tên), chế độ duyệt có radio 24 px và tag ƯU ĐÃI NHẤT (397:11853), kế hoạch đã duyệt
 * có tag ĐÃ CHỌN, dòng khác xám (399:5296). Khối số liệu 4 cột canh phải, vạch ngăn 32 px.
 */
@Component({
  selector: 'app-purchase-lines-view',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ul
      class="lines"
      [attr.data-mode]="mode()"
      [attr.role]="mode() === 'approve' ? 'radiogroup' : null"
      aria-label="Nhà cung cấp đề xuất"
    >
      @for (line of lines(); track line.id; let index = $index) {
        <li
          class="line flex min-h-[73px] items-center gap-2.5 border-b border-pu-200 bg-white px-[15px] py-3 font-purchase last:min-h-[72px] last:border-0 max-xl:flex-wrap"
          [attr.data-line-id]="line.id"
          [class.selected]="line.id === selectedLineId()"
          [class.faded]="
            mode() === 'decided' && selectedLineId() !== null && line.id !== selectedLineId()
          "
        >
          @if (mode() === 'approve') {
            <label class="radio">
              <input
                type="radio"
                name="purchase-line"
                [checked]="line.id === selectedLineId()"
                [attr.aria-label]="'Chọn ' + (line.supplier?.name ?? 'nhà cung cấp')"
                (change)="selected.emit(line.id)"
              />
              <img
                [src]="
                  line.id === selectedLineId()
                    ? 'purchase-plans/radio-on.svg'
                    : 'purchase-plans/radio-off.svg'
                "
                alt=""
                width="24"
                height="24"
              />
            </label>
          } @else if (mode() === 'view') {
            <span class="index">{{ index + 1 }}</span>
          }
          <div class="flex min-w-0 flex-1 items-center gap-2.5">
            <span class="mark" aria-hidden="true">{{ mark(line.supplier?.name) }}</span>
            <div class="name grid min-w-0 gap-1">
              <div class="flex flex-wrap items-center gap-2">
                <strong>{{
                  line.supplier
                    ? line.supplier.code + ' - ' + line.supplier.name
                    : 'Chưa chọn nhà cung cấp'
                }}</strong>
                @if (mode() === 'approve' && line.id === bestLineId()) {
                  <span class="tag best"
                    ><img src="purchase-plans/tag.svg" alt="" width="14" height="14" />ƯU ĐÃI
                    NHẤT</span
                  >
                }
                @if (mode() === 'decided' && line.id === selectedLineId()) {
                  <span class="tag chosen"
                    ><img
                      src="purchase-plans/check-circle-green.svg"
                      alt=""
                      width="14"
                      height="14"
                    />ĐÃ CHỌN</span
                  >
                }
              </div>
              <small>{{ line.supplier?.companyName }}</small>
            </div>
          </div>
          <dl class="stats">
            <div>
              <dt>Số lượng</dt>
              <dd>{{ liters(line.quantityLiters) }}</dd>
            </div>
            <div>
              <dt>Chiết khấu</dt>
              <dd class="discount">
                {{ money(line.discountAmount) }} ({{ line.discountPercent ?? 0 }}%)
              </dd>
            </div>
            <div>
              <dt>Thuế VAT</dt>
              <dd class="vat">{{ money(line.vatAmount) }}</dd>
            </div>
            <div>
              <dt>Thành tiền</dt>
              <dd class="total">{{ money(line.totalAmount) }}</dd>
            </div>
          </dl>
        </li>
      }
    </ul>
  `,
  styles: `
    [data-mode='approve'] .line.selected,
    [data-mode='decided'] .line.selected {
      background: #f2f8f3;
    }
    [data-mode='decided'] .line.faded,
    [data-mode='decided'] .line.faded .name strong {
      color: #a1a1aa;
    }
    [data-mode='decided'] .line.faded .mark {
      background: #d4d4d8;
    }
    .radio {
      position: relative;
      display: flex;
      flex: none;
      cursor: pointer;
    }
    .radio input {
      position: absolute;
      inset: 0;
      margin: 0;
      opacity: 0;
      cursor: pointer;
    }
    .radio input:focus-visible + img {
      outline: 2px solid #39995f;
      outline-offset: 2px;
      border-radius: 50%;
    }
    .index {
      flex: none;
      min-width: 12px;
      color: #09090b;
      font:
        600 14px/1.4 'Inter Variable',
        'Inter',
        sans-serif;
    }
    .mark {
      display: grid;
      flex: none;
      width: 36px;
      height: 36px;
      place-items: center;
      border-radius: 8px;
      background: #39995f;
      color: #fff;
      font:
        700 14px/1.4 'Inter Variable',
        'Inter',
        sans-serif;
    }
    .name strong {
      color: #09090b;
      font:
        600 14px/1.4 'Inter Variable',
        'Inter',
        sans-serif;
      text-transform: uppercase;
    }
    .name small {
      overflow: hidden;
      color: #a1a1aa;
      font:
        500 12px/1.4 'Inter Variable',
        'Inter',
        sans-serif;
      letter-spacing: -0.24px;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .tag {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 4px 8px;
      border: 1px solid;
      border-radius: 4px;
      font:
        600 10px/1.4 'Inter Variable',
        'Inter',
        sans-serif;
      letter-spacing: -0.2px;
      text-transform: uppercase;
      white-space: nowrap;
    }
    .best {
      border-color: #ffec99;
      background: #fff5ca;
      color: #ae8200;
    }
    .chosen {
      border-color: #c6e3cd;
      background: #dbeede;
      color: #00984a;
    }
    .stats {
      display: grid;
      grid-template-columns: 1fr minmax(100px, max-content) minmax(84px, max-content) minmax(
          84px,
          max-content
        );
      flex: none;
      align-items: center;
      gap: 48px;
      width: 560px;
      margin: 0;
    }
    .stats div {
      display: grid;
      flex: 1;
      justify-items: end;
      gap: 8px;
      min-width: 0;
    }
    .stats div + div {
      position: relative;
    }
    .stats div + div::before {
      position: absolute;
      top: 50%;
      left: -24px;
      width: 1px;
      height: 32px;
      background: #d4d4d8;
      content: '';
      transform: translateY(-50%);
    }
    dt {
      color: #71717a;
      font:
        500 12px/1.4 'Inter Variable',
        'Inter',
        sans-serif;
    }
    dd {
      margin: 0;
      color: #27272a;
      font:
        400 14px/1.4 'Inter Variable',
        'Inter',
        sans-serif;
      letter-spacing: -0.28px;
      overflow-wrap: anywhere;
      text-align: right;
    }
    .line:not(.faded) .discount {
      color: #d60606;
    }
    .line:not(.faded) .vat {
      color: #da4000;
    }
    .total {
      font-weight: 700;
    }
    .line:not(.faded) .total {
      color: #00984a;
    }
    [data-mode='decided'] .line.faded dd {
      color: #71717a;
    }
    @media (min-width: 1280px) {
      .stats div {
        max-width: 128px;
        justify-self: end;
        width: 100%;
      }
      [data-mode='approve'] .stats {
        margin-right: 24px;
      }
      [data-mode='view'] .stats {
        margin-right: 4px;
      }
      [data-mode='decided'] .stats {
        grid-template-columns: 1fr minmax(92px, max-content) minmax(92px, max-content) minmax(
            112px,
            max-content
          );
        gap: 36px;
      }
      [data-mode='decided'] .stats div + div::before {
        left: -12px;
      }
    }
    @media (width < 1280px) {
      .stats {
        grid-template-columns: repeat(4, minmax(0, 1fr));
        width: 100%;
        gap: 12px;
      }
      .stats div + div::before {
        left: -6px;
      }
    }
    @media (max-width: 639px) {
      .stats {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
      .stats div:nth-child(odd)::before {
        display: none;
      }
    }
  `,
})
export class PurchaseLinesViewComponent {
  readonly lines = input.required<Line[]>();
  readonly bestLineId = input<number | null>(null);
  readonly selectedLineId = input<number | null>(null);
  readonly mode = input<'view' | 'approve' | 'decided'>('view');
  readonly selected = output<number>();

  protected readonly money = formatMoney;
  protected readonly liters = formatLiters;
  protected readonly mark = supplierMark;
}
