import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { ClosingDialogRequest, Mutation } from '../postpaid.model';

/** Stub FE-1, chuyển cho FE-4. `closed` chỉ phát sau khi luồng huỷ D23 đã quyết định đóng. */
@Component({
  selector: 'app-postpaid-closing-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '',
})
export class PostpaidClosingDialogComponent {
  readonly request = input.required<ClosingDialogRequest>();
  readonly saved = output<Mutation>();
  readonly closed = output<void>();
}
