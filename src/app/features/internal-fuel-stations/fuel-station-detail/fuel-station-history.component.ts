import { HlmBadge } from '../../../components/badge/hlm-badge';
import { Component, effect, inject, input, signal } from '@angular/core';
import { HlmButtonImports } from '../../../components/button';
import { FuelStationApi } from '../fuel-station-api.service';
import { fuelError } from '../fuel-station-errors';
import { HistoryEvent, localDate, REQUEST_LABELS } from '../fuel-station.model';

const HISTORY_LABELS: Record<string, string> = {
  create: 'Tạo yêu cầu',
  created: 'Tạo yêu cầu',
  saveDraft: 'Lưu nháp',
  draftSaved: 'Lưu nháp',
  update: 'Chỉnh sửa',
  updated: 'Chỉnh sửa',
  submit: 'Gửi phê duyệt',
  submitted: 'Gửi phê duyệt',
  approve: 'Phê duyệt',
  approved: 'Phê duyệt',
  reject: 'Từ chối phê duyệt',
  rejected: 'Từ chối phê duyệt',
  revoke: 'Thu hồi',
  revoked: 'Thu hồi',
};

export function historyLabel(event: HistoryEvent): string {
  return HISTORY_LABELS[event.action] ?? (REQUEST_LABELS[event.status] || event.action);
}

@Component({
  selector: 'app-fuel-station-history',
  imports: [HlmBadge, HlmButtonImports],
  styleUrls: ['./fuel-station-history.component.scss'],
  template: `
    @if (loading()) {
      <p class="detail-state" role="status">Đang tải lịch sử hoạt động…</p>
    } @else if (error()) {
      <div class="detail-state" role="alert">
        <p class="danger">{{ error() }}</p>
        <button hlmBtn variant="outline" type="button" (click)="retry()">Thử lại</button>
      </div>
    } @else if (!events().length) {
      <p class="detail-state">Chưa có lịch sử hoạt động.</p>
    } @else {
      <ol class="history-list" aria-label="Lịch sử hoạt động">
        @for (event of events(); track $index) {
          <li>
            <span class="history-dot" [attr.data-status]="event.status"></span>
            <div>
              <p class="history-title">
                <strong>{{ label(event) }}</strong>
                <span
                  hlmBadge
                  variant="secondary"
                  class="fuel-status-pill"
                  [attr.data-status]="event.status"
                  >{{ statusLabels[event.status] ?? event.status }}</span
                >
              </p>
              <p class="history-meta">
                {{ event.actorName || '—' }} · {{ localDate(event.occurredAtUtc) }}
              </p>
              @if (event.reason) {
                <p class="detail-note">{{ event.reason }}</p>
              }
            </div>
          </li>
        }
      </ol>
    }
  `,
})
export class FuelStationHistoryComponent {
  readonly requestId = input.required<number>();
  private readonly api = inject(FuelStationApi);
  private readonly reload = signal(0);
  protected readonly events = signal<HistoryEvent[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal('');
  protected readonly statusLabels: Record<string, string> = REQUEST_LABELS;
  protected readonly localDate = localDate;
  protected readonly label = historyLabel;

  constructor() {
    effect((onCleanup) => {
      const id = this.requestId();
      this.reload();
      this.loading.set(true);
      this.error.set('');
      let active = true;
      const subscription = this.api.history(id).subscribe({
        next: (events) => {
          this.events.set(events);
          this.loading.set(false);
        },
        error: async (error: unknown) => {
          const message = await fuelError(error);
          if (!active) return;
          this.error.set(message);
          this.loading.set(false);
        },
      });
      onCleanup(() => {
        active = false;
        subscription.unsubscribe();
      });
    });
  }

  protected retry(): void {
    this.reload.update((value) => value + 1);
  }
}
