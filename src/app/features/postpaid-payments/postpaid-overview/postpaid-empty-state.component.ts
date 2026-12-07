import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { HlmButtonImports } from '../../../components/button';
import { POSTPAID_ICONS } from '../postpaid.model';

/** Empty state 1801:31726 (chưa chọn NCC) và thông báo lỗi tải kèm "Thử lại" (không có frame, D17). */
@Component({
  selector: 'app-postpaid-empty-state',
  imports: [HlmButtonImports],
  host: { '[attr.data-kind]': 'kind()' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (kind() === 'empty') {
      <img class="art" [src]="art" alt="" width="82.7063" height="82" />
      <div class="text">
        <p class="title">{{ title() }}</p>
        <p class="message">{{ message() }}</p>
      </div>
    } @else {
      <p class="error" role="alert">{{ message() }}</p>
      <button hlmBtn variant="outline" type="button" class="retry" (click)="retry.emit()">
        Thử lại
      </button>
    }
  `,
  styleUrls: ['../postpaid-ui.scss'],
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 24px;
      text-align: center;
    }

    :host([data-kind='empty']) {
      margin-top: 184px;
    }

    :host([data-kind='error']) {
      gap: 12px;
      padding: 24px 16px;
    }

    .art {
      width: 82.7063px;
      height: 82px;
      margin: -1px 0;
    }

    .text {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    p {
      margin: 0;
      line-height: 1.4;
    }

    .title {
      color: #09090b;
      font-size: 14px;
      font-weight: 600;
    }

    .message {
      color: #52525b;
      font-size: 13px;
    }

    .error {
      color: var(--pp-danger-text);
      font-size: 14px;
      white-space: pre-line;
    }

    .retry[hlmBtn] {
      border-color: var(--pp-border-button);
      border-radius: 4px;
      color: #52525b;
      font-size: 12px;
      font-weight: 700;
    }
  `,
})
export class PostpaidEmptyStateComponent {
  readonly kind = input<'empty' | 'error'>('empty');
  readonly title = input('');
  readonly message = input('');
  readonly retry = output<void>();

  protected readonly art = POSTPAID_ICONS.emptyState;
}
