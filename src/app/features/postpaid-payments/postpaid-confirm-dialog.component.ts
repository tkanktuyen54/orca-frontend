import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { HlmButtonImports } from '../../components/button';
import { HlmNativeDialog } from '../../components/dialog/hlm-native-dialog';
import { CONFIRM_CANCEL_TEXT } from './postpaid.model';

let nextId = 0;

/**
 * Hộp xác nhận huỷ SC-03 (D23), render bên trong modal Chốt hoặc Thanh toán bằng `@if`.
 * `showModal()` đưa hộp lên trên modal cha; Esc và bấm nền đi qua `dismissed` và tương đương "Tiếp tục nhập".
 * Khi bị gỡ, `HlmNativeDialog` trả focus về phần tử đã mở hộp nếu phần tử đó còn trong DOM.
 */
@Component({
  selector: 'app-postpaid-confirm-dialog',
  imports: [HlmNativeDialog, HlmButtonImports],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <dialog
      hlmNativeDialog
      variant="alert-dialog"
      class="pp-dialog pp-confirm"
      [attr.aria-labelledby]="titleId"
      [attr.aria-describedby]="messageId"
      (dismissed)="cancelled.emit()"
    >
      <header>
        <h2 [id]="titleId">{{ title() }}</h2>
      </header>
      <div class="pp-dialog-body">
        <p [id]="messageId">{{ message() }}</p>
      </div>
      <footer>
        <button
          hlmBtn
          variant="outline"
          class="pp-dialog-button pp-dialog-button-outline"
          type="button"
          autofocus
          (click)="cancelled.emit()"
        >
          {{ cancelLabel() }}
        </button>
        <button
          hlmBtn
          variant="destructive"
          class="pp-dialog-button"
          type="button"
          (click)="confirmed.emit()"
        >
          {{ confirmLabel() }}
        </button>
      </footer>
    </dialog>
  `,
  styleUrls: ['./postpaid-ui.scss'],
  styles: `
    .pp-confirm {
      width: min(400px, calc(100% - 2rem));
    }

    .pp-confirm p {
      color: #3f3f46;
    }
  `,
})
export class PostpaidConfirmDialogComponent {
  readonly title = input<string>(CONFIRM_CANCEL_TEXT.title);
  readonly message = input<string>(CONFIRM_CANCEL_TEXT.message);
  readonly confirmLabel = input<string>(CONFIRM_CANCEL_TEXT.confirmLabel);
  readonly cancelLabel = input<string>(CONFIRM_CANCEL_TEXT.cancelLabel);
  readonly confirmed = output<void>();
  readonly cancelled = output<void>();

  protected readonly titleId = 'postpaid-confirm-title-' + ++nextId;
  protected readonly messageId = 'postpaid-confirm-message-' + nextId;
}
