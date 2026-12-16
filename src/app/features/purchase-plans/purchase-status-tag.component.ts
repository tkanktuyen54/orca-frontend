import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { AnyStatus, STATUS_LABELS, STATUS_TONES } from './purchase-plans.model';

/** Status 461:5085: chấm 8 px + chữ 12 medium; trong bảng (`compact`) bỏ padding như cột Trạng thái của 5167:21487. */
@Component({
  selector: 'app-purchase-status-tag',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class.compact]': 'compact()' },
  template: `<span class="tag" [attr.data-tone]="tone()" [attr.data-status]="status()">{{
    label()
  }}</span>`,
  styles: `
    :host {
      display: inline-flex;
    }
    .tag {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 4px 12px;
      border-radius: 36px;
      font:
        500 12px/1.4 'Inter Variable',
        'Inter',
        sans-serif;
      letter-spacing: -0.24px;
      white-space: nowrap;
    }
    .tag::before {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: currentColor;
      content: '';
    }
    :host(.compact) .tag {
      gap: 4px;
      padding: 0;
    }
    :host(.compact) .tag::before {
      width: 6px;
      height: 6px;
    }
    [data-tone='gray'] {
      color: #a1a1aa;
    }
    [data-tone='blue'] {
      color: #3374de;
    }
    [data-tone='red'] {
      color: #d60606;
    }
    [data-tone='green'] {
      color: #00984a;
    }
    [data-tone='orange'] {
      color: #e08700;
    }
  `,
})
export class PurchaseStatusTagComponent {
  readonly status = input.required<AnyStatus>();
  readonly compact = input(false);
  protected readonly label = computed(() => STATUS_LABELS[this.status()] ?? this.status());
  protected readonly tone = computed(() => STATUS_TONES[this.status()] ?? 'gray');
}
