import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  input,
  signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { HlmButtonImports } from '../../../components/button';
import { POSTPAID_ICONS, PostpaidToastTone } from '../postpaid.model';

/** SC-01: toast góc trên phải, tự ẩn sau 3 giây (K3). */
export const POSTPAID_TOAST_MS = 3000;

export interface PostpaidToast {
  message: string;
  tone: PostpaidToastTone;
}

@Component({
  selector: 'app-postpaid-shell',
  imports: [RouterLink, HlmButtonImports],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './postpaid-shell.component.html',
  styleUrls: ['../postpaid-ui.scss', './postpaid-shell.component.scss'],
})
export class PostpaidShellComponent {
  /** `lookups.actor.fullName`, dùng làm `title` của avatar. */
  readonly actorName = input<string | null>(null);

  protected readonly icons = POSTPAID_ICONS;
  protected readonly collapsed = signal(
    typeof matchMedia === 'function' && matchMedia('(max-width: 760px)').matches,
  );
  protected readonly toast = signal<PostpaidToast | null>(null);
  private toastTimer?: ReturnType<typeof setTimeout>;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.toastTimer));
  }

  /** Hiện toast thành công (`role="status"`) hoặc lỗi (`role="alert"`); toast mới thay toast cũ. */
  notify(message: string, tone: PostpaidToastTone = 'success'): void {
    clearTimeout(this.toastTimer);
    this.toast.set({ message, tone });
    this.toastTimer = setTimeout(() => this.toast.set(null), POSTPAID_TOAST_MS);
  }
}
