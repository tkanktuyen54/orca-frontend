import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import { HlmButtonImports } from '../../components/button';
import { HlmNativeDialog } from '../../components/dialog/hlm-native-dialog';
import { HlmTextarea } from '../../components/textarea/hlm-textarea';
import { MAX_NOTE_LENGTH } from './purchase-plans.model';

let nextId = 0;

/** Từ chối một hoặc nhiều yêu cầu: lý do bắt buộc, tối đa 1000 ký tự (UC12.01.04, từ chối hàng loạt UC12.01.01). */
@Component({
  selector: 'app-purchase-reject-dialog',
  imports: [HlmNativeDialog, HlmButtonImports, HlmTextarea],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <dialog
      hlmNativeDialog
      class="pu-dialog"
      [attr.aria-labelledby]="titleId"
      (dismissed)="cancelled.emit()"
    >
      <header>
        <h2 [id]="titleId">
          {{ count() > 1 ? 'Từ chối ' + count() + ' yêu cầu' : 'Từ chối kế hoạch mua dầu' }}
        </h2>
      </header>
      <div class="pu-dialog-body">
        <label class="pu-field-label" [for]="fieldId"
          >Lý do từ chối <span class="required">*</span></label
        >
        <textarea
          hlmTextarea
          [id]="fieldId"
          rows="4"
          [maxLength]="max"
          placeholder="Nhập lý do từ chối…"
          [attr.aria-invalid]="error() ? true : null"
          [attr.aria-describedby]="error() ? errorId : null"
          [value]="reason()"
          (input)="reason.set($any($event.target).value); touched.set(true)"
        ></textarea>
        <div class="counter">
          @if (error(); as message) {
            <span class="pu-field-error" [id]="errorId">{{ message }}</span>
          }
          <span>{{ reason().length }}/{{ max }}</span>
        </div>
        @if (serverError(); as message) {
          <p class="pu-field-error" role="alert">{{ message }}</p>
        }
      </div>
      <footer>
        <button
          hlmBtn
          variant="outline"
          class="pu-button pu-button-outline"
          type="button"
          (click)="cancelled.emit()"
        >
          Quay lại
        </button>
        <button
          hlmBtn
          variant="destructive"
          class="pu-button"
          type="button"
          [disabled]="busy()"
          (click)="submit()"
        >
          Từ chối
        </button>
      </footer>
    </dialog>
  `,
  styleUrls: ['./purchase-ui.scss'],
  styles: `
    textarea {
      min-height: 96px;
    }
    .counter {
      display: flex;
      justify-content: space-between;
      gap: 8px;
      color: var(--pu-text-muted);
      font-size: 12px;

      span:last-child {
        margin-inline-start: auto;
      }
    }
  `,
})
export class PurchaseRejectDialogComponent {
  readonly count = input(1);
  readonly busy = input(false);
  readonly serverError = input<string | null>(null);
  readonly confirmed = output<string>();
  readonly cancelled = output<void>();

  protected readonly max = MAX_NOTE_LENGTH;
  protected readonly reason = signal('');
  protected readonly touched = signal(false);
  protected readonly error = computed(() =>
    this.touched() && !this.reason().trim() ? 'Vui lòng nhập lý do từ chối.' : null,
  );
  protected readonly titleId = 'purchase-reject-title-' + ++nextId;
  protected readonly fieldId = 'purchase-reject-reason-' + nextId;
  protected readonly errorId = 'purchase-reject-error-' + nextId;

  protected submit(): void {
    this.touched.set(true);
    if (this.reason().trim()) this.confirmed.emit(this.reason().trim());
  }
}
