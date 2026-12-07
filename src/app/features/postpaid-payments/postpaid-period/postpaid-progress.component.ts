import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { HlmProgressImports } from '../../../components/progress';
import { money } from '../postpaid-format';
import { PaymentProgress } from '../postpaid.model';

let nextId = 0;

/**
 * Tiến độ thanh toán (1761:11362; quá hạn 1761:11326). Số liệu lấy nguyên từ BE (D19).
 * Cả khối là `role="group"` tên "Tiến độ thanh toán" (K4); nhãn viết thường trong DOM, chữ hoa dựng bằng CSS.
 */
@Component({
  selector: 'app-postpaid-progress',
  imports: [HlmProgressImports],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let value = progress();
    <section
      class="progress"
      role="group"
      [attr.aria-labelledby]="titleId"
      [attr.data-overdue]="value.isOverdue"
    >
      <h3 class="pp-section-title" [id]="titleId">Tiến độ thanh toán</h3>
      <div class="progress-card">
        <div class="row labels">
          <span>Đã thanh toán</span>
          <span>{{ value.isOverdue ? 'Quá hạn' : 'Còn lại' }}</span>
        </div>
        <div class="row amounts">
          <span class="paid">{{ money(value.paidAmount) }}</span>
          <span class="rest">{{ money(value.remainingAmount) }}</span>
        </div>
        <hlm-progress
          class="bar"
          aria-label="Tỷ lệ đã thanh toán"
          [value]="value.paidPercent"
          [getValueLabel]="valueLabel()"
        >
          <span hlmProgressIndicator class="bar-paid"></span>
          @if (value.isOverdue) {
            <span class="bar-overdue" aria-hidden="true"></span>
          }
        </hlm-progress>
        <div class="row captions">
          <span class="paid">{{ value.paidPercent }}% tổng công nợ</span>
          <span class="rest"
            >{{ value.remainingPercent }}%{{ value.isOverdue ? ' quá hạn' : '' }}</span
          >
        </div>
      </div>
    </section>
  `,
  styleUrls: ['../postpaid-ui.scss'],
  styles: `
    :host {
      display: block;
    }

    .progress {
      display: grid;
      gap: 12px;
    }

    .pp-section-title {
      margin: 0;
      color: var(--pp-text-muted);
      font-size: 14px;
      font-weight: 600;
      line-height: 1.4;
      text-transform: uppercase;
    }

    .progress-card {
      display: grid;
      gap: 4px;
      padding: 12px;
      border: 1px solid var(--pp-border);
      border-radius: 12px;
      background: var(--pp-surface);
    }

    .row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      white-space: nowrap;
    }

    .labels {
      color: var(--pp-text-muted);
      font-size: 12px;
      font-weight: 600;
      line-height: 16px;
    }

    .amounts {
      font-size: 20px;
      font-weight: 600;
      line-height: 1.4;
      letter-spacing: -0.4px;

      .paid {
        color: var(--pp-success);
      }

      .rest {
        color: #4e5256;
      }
    }

    .captions {
      font-size: 13px;
      font-weight: 500;
      line-height: 1.4;
      letter-spacing: -0.26px;

      .paid {
        color: var(--pp-success);
      }

      .rest {
        color: var(--pp-text-muted);
      }
    }

    [data-overdue='true'] {
      .amounts {
        font-size: 22px;
        letter-spacing: -0.44px;
      }

      .rest {
        color: var(--pp-danger);
      }

      .bar-paid {
        border-radius: 100px 0 0 100px;
      }
    }

    .bar {
      gap: 2px;
    }

    .bar-paid {
      flex: none;
    }

    .bar-overdue {
      flex: 1;
      height: 100%;
      border-radius: 0 100px 100px 0;
      background: var(--pp-danger);
    }
  `,
})
export class PostpaidProgressComponent {
  readonly progress = input.required<PaymentProgress>();

  protected readonly titleId = 'postpaid-progress-' + ++nextId;
  protected readonly money = money;
  protected readonly valueLabel = computed(() => {
    const { isOverdue, remainingPercent } = this.progress();
    return (value: number) =>
      `Đã thanh toán ${value}%, ${isOverdue ? 'quá hạn' : 'còn lại'} ${remainingPercent}%`;
  });
}
