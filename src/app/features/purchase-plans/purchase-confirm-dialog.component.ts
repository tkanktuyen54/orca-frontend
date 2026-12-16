import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { HlmButtonImports } from '../../components/button';
import { HlmNativeDialog } from '../../components/dialog/hlm-native-dialog';

let nextId = 0;

/** Hộp xác nhận (huỷ đơn, xoá, rời màn có thay đổi). Esc và bấm nền tương đương nút huỷ. */
@Component({
  selector: 'app-purchase-confirm-dialog',
  imports: [HlmNativeDialog, HlmButtonImports],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <dialog
      hlmNativeDialog
      variant="alert-dialog"
      class="pu-dialog"
      [attr.aria-labelledby]="titleId"
      [attr.aria-describedby]="messageId"
      (dismissed)="cancelled.emit()"
    >
      <header>
        <h2 [id]="titleId">{{ title() }}</h2>
      </header>
      <div class="pu-dialog-body">
        <p [id]="messageId">{{ message() }}</p>
      </div>
      <footer>
        <button
          hlmBtn
          variant="outline"
          class="pu-button pu-button-outline"
          type="button"
          autofocus
          (click)="cancelled.emit()"
        >
          {{ cancelLabel() }}
        </button>
        <button
          hlmBtn
          [variant]="tone() === 'danger' ? 'destructive' : 'default'"
          class="pu-button"
          type="button"
          [disabled]="busy()"
          (click)="confirmed.emit()"
        >
          {{ confirmLabel() }}
        </button>
      </footer>
    </dialog>
  `,
  styleUrls: ['./purchase-ui.scss'],
})
export class PurchaseConfirmDialogComponent {
  readonly title = input.required<string>();
  readonly message = input.required<string>();
  readonly confirmLabel = input('Xác nhận');
  readonly cancelLabel = input('Quay lại');
  readonly tone = input<'danger' | 'primary'>('danger');
  readonly busy = input(false);
  readonly confirmed = output<void>();
  readonly cancelled = output<void>();

  protected readonly titleId = 'purchase-confirm-title-' + ++nextId;
  protected readonly messageId = 'purchase-confirm-message-' + nextId;
}
