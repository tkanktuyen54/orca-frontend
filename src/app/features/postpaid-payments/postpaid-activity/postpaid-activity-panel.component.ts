import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { HlmButtonImports } from '../../../components/button';
import { HlmNativeDialog } from '../../../components/dialog/hlm-native-dialog';
import { PostpaidApi } from '../postpaid-api.service';
import { postpaidError } from '../postpaid-errors';
import { localDate, periodRange } from '../postpaid-format';
import { Activity, ActivityAction, PeriodSummary, POSTPAID_ICONS } from '../postpaid.model';

const ACTIVITY_ICONS: Record<ActivityAction, string> = {
  close: POSTPAID_ICONS.fileLockMuted,
  updateClosing: POSTPAID_ICONS.edit,
  recordPayment: POSTPAID_ICONS.creditCardSuccess,
  updatePayment: POSTPAID_ICONS.edit,
};

let nextId = 0;

/**
 * Panel Lịch sử hoạt động (SC-08, D20), sheet bên phải rộng 420; không có frame (D17).
 * `content` hiện nguyên câu BE đã điền (D24), kèm người thực hiện và ngày `dd/mm/yyyy` theo giờ Asia/Ho_Chi_Minh (K14).
 */
@Component({
  selector: 'app-postpaid-activity-panel',
  imports: [HlmNativeDialog, HlmButtonImports],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <dialog
      hlmNativeDialog
      variant="sheet"
      class="pp-dialog activity-sheet"
      [attr.aria-labelledby]="titleId"
      [attr.aria-describedby]="rangeId"
      (dismissed)="closed.emit()"
    >
      <header>
        <div class="heading">
          <h2 [id]="titleId">Lịch sử hoạt động</h2>
          <p class="range" [id]="rangeId">Kỳ {{ range() }}</p>
        </div>
        <button
          hlmBtn
          variant="outline"
          size="icon"
          type="button"
          class="pp-dialog-close"
          aria-label="Đóng"
          (click)="closed.emit()"
        >
          <img [src]="icons.close" alt="" width="16" height="16" />
        </button>
      </header>
      <div class="pp-dialog-body activity-body">
        @if (loading()) {
          <p class="activity-state" role="status">Đang tải lịch sử hoạt động…</p>
        } @else if (error()) {
          <div class="activity-state" role="alert">
            <p class="danger">{{ error() }}</p>
            <button hlmBtn variant="outline" type="button" class="retry" (click)="retry()">
              Thử lại
            </button>
          </div>
        } @else if (!activities().length) {
          <p class="activity-state">Chưa có lịch sử hoạt động.</p>
        } @else {
          <ol class="activity-list" aria-label="Lịch sử hoạt động">
            @for (activity of activities(); track activity.id) {
              <li class="activity" [attr.data-action]="activity.action">
                <span class="activity-icon" aria-hidden="true">
                  <img [src]="icon(activity)" alt="" width="16" height="16" />
                </span>
                <div class="activity-text">
                  <p class="activity-content">{{ activity.content }}</p>
                  <p class="activity-meta">
                    {{ activity.actor.fullName }} · {{ localDate(activity.occurredAt) }}
                  </p>
                </div>
              </li>
            }
          </ol>
        }
      </div>
    </dialog>
  `,
  styleUrls: ['../postpaid-ui.scss'],
  styles: `
    .activity-sheet {
      --sheet-width: 420px;

      border-radius: 0;

      > header {
        align-items: flex-start;
      }
    }

    .heading {
      display: grid;
      gap: 2px;
      min-width: 0;
    }

    .range {
      margin: 0;
      color: var(--pp-text-muted);
      font-size: 13px;
      font-weight: 500;
      line-height: 1.4;
    }

    .activity-body {
      flex: 1;
      align-content: start;
      padding: 20px 24px;
    }

    .activity-state {
      display: grid;
      justify-items: center;
      gap: 12px;
      margin: 0;
      padding: 32px 16px;
      color: var(--pp-text-muted);
      text-align: center;

      p {
        margin: 0;
      }
    }

    .danger {
      color: var(--pp-danger-text);
    }

    .retry[hlmBtn] {
      height: 32px;
      border-color: var(--pp-border-button);
      border-radius: 8px;
      color: #52525b;
      font-size: 13px;
      font-weight: 600;
    }

    .activity-list {
      margin: 0;
      padding: 0;
      list-style: none;
    }

    .activity {
      position: relative;
      display: grid;
      grid-template-columns: 28px minmax(0, 1fr);
      gap: 12px;
      padding-bottom: 20px;

      &:last-child {
        padding-bottom: 0;
      }

      &:not(:last-child)::after {
        position: absolute;
        top: 32px;
        bottom: 4px;
        left: 13.5px;
        width: 1px;
        background: var(--pp-border);
        content: '';
      }
    }

    .activity-icon {
      display: grid;
      place-items: center;
      width: 28px;
      height: 28px;
      border: 1px solid var(--pp-border);
      border-radius: 50%;
      background: #f1f3f4;
    }

    [data-action='recordPayment'] .activity-icon {
      border-color: #c7e0cd;
      background: var(--pp-primary-soft);
    }

    .activity-text {
      display: grid;
      gap: 2px;
      padding-top: 4px;

      p {
        margin: 0;
      }
    }

    .activity-content {
      color: var(--pp-text);
      font-size: 14px;
      font-weight: 500;
      line-height: 1.4;
      overflow-wrap: anywhere;
    }

    .activity-meta {
      color: var(--pp-text-muted);
      font-size: 12px;
      line-height: 1.4;
    }
  `,
})
export class PostpaidActivityPanelComponent {
  readonly period = input.required<PeriodSummary>();
  readonly closed = output<void>();

  private readonly api = inject(PostpaidApi);
  private readonly reload = signal(0);
  protected readonly activities = signal<Activity[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal('');

  protected readonly titleId = 'postpaid-activity-title-' + ++nextId;
  protected readonly rangeId = 'postpaid-activity-range-' + nextId;
  protected readonly icons = POSTPAID_ICONS;
  protected readonly localDate = localDate;
  protected readonly range = computed(() => periodRange(this.period()));

  constructor() {
    effect((onCleanup) => {
      const { id } = this.period();
      this.reload();
      this.activities.set([]);
      this.error.set('');
      if (id === null) {
        this.loading.set(false);
        return;
      }
      this.loading.set(true);
      let active = true;
      const subscription = this.api.activity(id).subscribe({
        next: (activities) => {
          this.activities.set(activities);
          this.loading.set(false);
        },
        error: async (error: unknown) => {
          const message = await postpaidError(error);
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

  protected icon(activity: Activity): string {
    return ACTIVITY_ICONS[activity.action] ?? POSTPAID_ICONS.activity;
  }

  protected retry(): void {
    this.reload.update((value) => value + 1);
  }
}
