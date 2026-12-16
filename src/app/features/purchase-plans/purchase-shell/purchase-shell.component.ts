import { BreakpointObserver } from '@angular/cdk/layout';
import {
  ChangeDetectionStrategy,
  Component,
  inject,
  Injectable,
  input,
  linkedSignal,
  signal,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { HlmButtonImports } from '../../../components/button';
import { PURCHASE_ICONS } from '../purchase-plans.model';

export const PURCHASE_TOAST_MS = 3000;
export type PurchaseToastTone = 'success' | 'error';

/** Toast SC-01 góc trên phải, tự ẩn sau 3 giây; một instance cho mọi màn Mua dầu nên toast còn sau khi điều hướng. */
@Injectable({ providedIn: 'root' })
export class PurchaseToaster {
  readonly toast = signal<{ message: string; tone: PurchaseToastTone } | null>(null);
  private timer?: ReturnType<typeof setTimeout>;

  notify(message: string, tone: PurchaseToastTone = 'success'): void {
    clearTimeout(this.timer);
    this.toast.set({ message, tone });
    this.timer = setTimeout(() => this.toast.set(null), PURCHASE_TOAST_MS);
  }
}

/** Topbar "Mua dầu" + sidebar Quản lý cây dầu › Mua dầu (frame 542:7351). */
@Component({
  selector: 'app-purchase-shell',
  imports: [RouterLink, HlmButtonImports],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './purchase-shell.component.html',
  styleUrls: ['../purchase-ui.scss', './purchase-shell.component.scss'],
})
export class PurchaseShellComponent {
  readonly actorName = input<string | null>(null);
  readonly title = input('Mua dầu');

  protected readonly icons = PURCHASE_ICONS;
  private readonly narrow = toSignal(inject(BreakpointObserver).observe('(max-width: 760px)'), {
    requireSync: true,
  });
  protected readonly collapsed = linkedSignal(() => this.narrow().matches);
  protected readonly toaster = inject(PurchaseToaster);

  notify(message: string, tone: PurchaseToastTone = 'success'): void {
    this.toaster.notify(message, tone);
  }
}
