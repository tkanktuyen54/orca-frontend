import { ChangeDetectionStrategy, Component, inject, input, output, signal } from '@angular/core';
import { Observable } from 'rxjs';
import { purchaseProblem } from '../purchase-errors';
import { formatDateTime } from '../purchase-format';
import { Activity } from '../purchase-plans.model';
import { PurchaseApi } from '../purchase-api.service';

/** Nhóm nút Lịch sử + ⋯ ở góc phải header (394:10387): popover lịch sử mới nhất trước và menu thao tác phụ. */
@Component({
  selector: 'app-purchase-history',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="anchor">
      <div
        class="flex h-8 items-center rounded-[8px] border border-pu-200 bg-white [&>button]:grid [&>button]:h-[30px] [&>button]:cursor-pointer [&>button]:place-items-center [&>button]:px-1.5"
      >
        <button type="button" aria-label="Lịch sử" [attr.aria-expanded]="open()" (click)="toggle()">
          <img src="purchase-plans/clock-clockwise.svg" alt="" width="20" height="20" />
        </button>
        @if (menu().length) {
          <button
            type="button"
            aria-label="Thao tác khác"
            [attr.aria-expanded]="menuOpen()"
            (click)="menuOpen.set(!menuOpen()); open.set(false)"
          >
            <img src="purchase-plans/ellipsis.svg" alt="" width="16" height="16" />
          </button>
        }
      </div>
      @if (menuOpen()) {
        <div class="pu-menu" role="menu" aria-label="Thao tác khác">
          @for (item of menu(); track item.key) {
            <button
              type="button"
              role="menuitem"
              [class.danger]="item.danger"
              (click)="menuOpen.set(false); selected.emit(item.key)"
            >
              {{ item.label }}
            </button>
          }
        </div>
      }
      @if (open()) {
        <section class="popover" aria-label="Lịch sử">
          <h2>Lịch sử</h2>
          @if (error(); as message) {
            <p role="alert">{{ message }}</p>
          } @else if (!items()) {
            <p role="status">Đang tải…</p>
          } @else {
            <ol>
              @for (item of items(); track item.id) {
                <li>
                  <strong>{{ item.actor?.fullName ?? 'Hệ thống' }}</strong>
                  <span>{{ item.content }}</span>
                  <time>{{ dateTime(item.occurredAt) }}</time>
                </li>
              } @empty {
                <li>Chưa có lịch sử.</li>
              }
            </ol>
          }
        </section>
      }
    </div>
  `,
  styleUrls: ['../purchase-ui.scss', '../purchase-page.scss'],
  styles: `
    .anchor {
      position: relative;
    }
    .popover {
      position: absolute;
      top: calc(100% + 6px);
      right: 0;
      z-index: 5;
      width: min(340px, calc(100vw - 72px));
      max-height: 420px;
      overflow: auto;
      padding: 12px 16px;
      border: 1px solid #e4e4e7;
      border-radius: 12px;
      background: #fff;
      box-shadow: 0 8px 24px rgb(39 39 42 / 15%);
    }
    h2 {
      margin-bottom: 8px;
      font-size: 15px;
      font-weight: 700;
    }
    ol {
      display: grid;
      gap: 10px;
      margin: 0;
      padding: 0;
      list-style: none;
    }
    li {
      display: grid;
      gap: 2px;
      padding-inline-start: 10px;
      border-inline-start: 2px solid #c6e3cd;
      font-size: 13px;
    }
    time {
      color: #a1a1aa;
      font-size: 12px;
    }
  `,
})
export class PurchaseHistoryComponent {
  readonly kind = input.required<'requests' | 'plans' | 'orders'>();
  readonly subjectId = input.required<number>();
  readonly menu = input<{ key: string; label: string; danger?: boolean }[]>([]);
  readonly selected = output<string>();
  protected readonly menuOpen = signal(false);

  private readonly api = inject(PurchaseApi);
  protected readonly open = signal(false);
  protected readonly items = signal<Activity[] | null>(null);
  protected readonly error = signal<string | null>(null);
  protected readonly dateTime = formatDateTime;

  protected toggle(): void {
    this.menuOpen.set(false);
    this.open.set(!this.open());
    if (!this.open()) return;
    this.items.set(null);
    this.error.set(null);
    const id = this.subjectId();
    const request: Observable<Activity[]> =
      this.kind() === 'requests'
        ? this.api.requestActivities(id)
        : this.kind() === 'plans'
          ? this.api.planActivities(id)
          : this.api.orderActivities(id);
    request.subscribe({
      next: (items) => this.items.set(items),
      error: async (error) => this.error.set((await purchaseProblem(error)).message),
    });
  }
}
