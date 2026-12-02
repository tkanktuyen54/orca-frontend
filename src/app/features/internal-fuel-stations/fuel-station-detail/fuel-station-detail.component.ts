import { HttpErrorResponse } from '@angular/common/http';
import {
  Component,
  computed,
  DestroyRef,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { firstValueFrom, Observable } from 'rxjs';
import { HlmButtonImports } from '../../../components/button';
import { downloadFuelFile, FuelStationApi } from '../fuel-station-api.service';
import { FuelStationDialog } from '../fuel-station-dialog.directive';
import { fuelError, fuelMessage } from '../fuel-station-errors';
import { FuelStationHistoryComponent } from './fuel-station-history.component';
import {
  ACTION_LABELS,
  FuelPanel,
  initials,
  liters,
  localDate,
  percentage,
  REQUEST_LABELS,
  RequestAction,
  RequestDetail,
  STATION_LABELS,
  StationDetail,
} from '../fuel-station.model';

/** Drawer input: an official station or a creation request, with an optional action intent. */
export type FuelDetailTarget = Extract<FuelPanel, { kind: 'official' | 'request' }>;
/** Emitted when the user picks Chỉnh sửa or Gửi phê duyệt; the host opens Create/Edit. */
export type FuelDetailEdit = Extract<FuelPanel, { kind: 'edit' }>;
export type FuelTransition = 'approve' | 'reject' | 'revoke' | 'delete';

type OfficialDetail = StationDetail & { sourceRequestId?: number | null };
type View = 'detail' | 'history';
type Meter = { label: string; value: number | null; percent: number; tone: string };

const TRANSITIONS: readonly FuelTransition[] = ['revoke', 'reject', 'approve'];
const EDITS: readonly RequestAction[] = ['update', 'submit'];
const CLOSE_MS = 250;
const documentPath = /^\/api\/fuel-management\/v1\/internal-fuel-stations\/documents\/(\d+)$/;

export const TRANSITION_SUCCESS: Record<FuelTransition, string> = {
  approve: 'Đã phê duyệt thành công.',
  reject: 'Đã từ chối thành công.',
  revoke: 'Đã thu hồi thành công.',
  delete: 'Đã xoá thành công.',
};

@Component({
  selector: 'app-fuel-station-detail',
  imports: [FormsModule, HlmButtonImports, FuelStationDialog, FuelStationHistoryComponent],
  templateUrl: './fuel-station-detail.component.html',
  styleUrls: [
    '../fuel-station-ui.scss',
    './fuel-station-detail-sections.scss',
    './fuel-station-detail.component.scss',
  ],
})
export class FuelStationDetailComponent {
  readonly target = input.required<FuelDetailTarget>();
  readonly closed = output<void>();
  readonly changed = output<string>();
  readonly edit = output<FuelDetailEdit>();

  private readonly api = inject(FuelStationApi);
  private readonly reload = signal(0);
  private closeTimer?: ReturnType<typeof setTimeout>;
  private intent: FuelTransition | null = null;
  private loaded: FuelDetailTarget | null = null;

  protected readonly detail = signal<OfficialDetail | RequestDetail | null>(null);
  protected readonly loading = signal(true);
  protected readonly loadError = signal('');
  protected readonly notice = signal('');
  protected readonly view = signal<View>('detail');
  protected readonly menuOpen = signal(false);
  protected readonly closing = signal(false);
  protected readonly imageUrl = signal<string | null>(null);
  protected readonly downloadBusy = signal(false);
  protected readonly confirmation = signal<FuelTransition | null>(null);
  protected readonly reason = signal('');
  protected readonly actionBusy = signal(false);
  protected readonly actionError = signal('');
  protected readonly conflict = signal(false);

  protected readonly request = computed(() => {
    const detail = this.detail();
    return detail && this.target().kind === 'request' ? (detail as RequestDetail) : null;
  });
  protected readonly historyId = computed(() => {
    const detail = this.detail();
    if (!detail) return null;
    return this.request()?.id ?? (detail as OfficialDetail).sourceRequestId ?? null;
  });
  protected readonly status = computed(() => {
    const detail = this.detail();
    if (!detail) return null;
    const request = this.request();
    return request
      ? { key: request.status, label: REQUEST_LABELS[request.status] }
      : { key: detail.status, label: STATION_LABELS[(detail as OfficialDetail).status] };
  });
  protected readonly code = computed(() => {
    const code = this.detail()?.code || this.request()?.requestCode;
    return code ? '#' + code : 'N/A';
  });
  protected readonly available = computed(() => this.request()?.availableActions ?? []);
  protected readonly transitions = computed(() =>
    TRANSITIONS.filter((action) => this.available().includes(action)),
  );
  protected readonly edits = computed(() =>
    EDITS.filter((action) => this.available().includes(action)),
  );
  protected readonly menuActions = computed(() =>
    (['update', 'delete'] as const).filter((action) => this.available().includes(action)),
  );
  protected readonly tank = computed(() => this.detail()?.tanks?.[0] ?? null);
  protected readonly meters = computed<Meter[]>(() => {
    const detail = this.detail();
    const tank = this.tank();
    const capacity = detail?.totalCapacityLiters ?? tank?.capacityLiters ?? null;
    const row = (label: string, value: number | null | undefined, tone: string): Meter => ({
      label,
      value: value ?? null,
      percent: percentage(value, capacity),
      tone,
    });
    return [
      row('Dung tích tối đa', capacity, 'capacity'),
      row('Ngưỡng kích hoạt PO', detail?.poTriggerConfig?.triggerLiters, 'po'),
      row('Ngưỡng bơm tối thiểu', tank?.minimumPumpThreshold?.liters, 'pump'),
      row(
        'Lượng dầu hiện tại',
        detail?.currentVolumeLiters ?? tank?.currentVolumeLiters,
        'current',
      ),
    ];
  });

  protected readonly actionLabels = ACTION_LABELS;
  protected readonly actionIcons: Partial<Record<RequestAction, string>> = {
    update: 'edit',
    delete: 'remove',
  };
  protected readonly liters = liters;
  protected readonly localDate = localDate;
  protected readonly initials = initials;
  protected readonly sensorMessage = fuelMessage;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.closeTimer));
    effect((onCleanup) => {
      const target = this.target();
      this.reload();
      untracked(() => {
        if (this.loaded !== target) {
          this.loaded = target;
          this.intent = target.kind === 'request' ? (target.action ?? null) : null;
          this.detail.set(null);
          this.view.set('detail');
          this.notice.set('');
        }
        this.loading.set(true);
        this.loadError.set('');
      });
      let active = true;
      const source: Observable<OfficialDetail | RequestDetail> =
        target.kind === 'official'
          ? this.api.officialDetail(target.id)
          : this.api.requestDetail(target.id);
      const subscription = source.subscribe({
        next: (detail) => {
          this.detail.set(detail);
          this.loading.set(false);
          this.applyIntent();
        },
        error: async (error: unknown) => {
          const message = await fuelError(error);
          if (!active) return;
          this.detail.set(null);
          this.loadError.set(message);
          this.loading.set(false);
        },
      });
      onCleanup(() => {
        active = false;
        subscription.unsubscribe();
      });
    });
    effect((onCleanup) => {
      const id = documentPath.exec(this.detail()?.imageUrl ?? '')?.[1];
      let url: string | null = null;
      const subscription = id
        ? this.api.document(Number(id)).subscribe({
            next: (blob) => {
              if (!blob.type.startsWith('image/')) return;
              url = URL.createObjectURL(blob);
              this.imageUrl.set(url);
            },
            error: () => {
              /* Unavailable station images use the placeholder. */
            },
          })
        : null;
      onCleanup(() => {
        subscription?.unsubscribe();
        if (url) URL.revokeObjectURL(url);
        this.imageUrl.set(null);
      });
    });
  }

  protected close(): void {
    if (this.actionBusy() || this.closing()) return;
    const reduced =
      typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      this.closed.emit();
      return;
    }
    this.closing.set(true);
    this.closeTimer = setTimeout(() => this.closed.emit(), CLOSE_MS);
  }

  protected retry(): void {
    this.reload.update((value) => value + 1);
  }

  protected toggleHistory(): void {
    this.notice.set('');
    this.menuOpen.set(false);
    this.view.update((view) => (view === 'history' ? 'detail' : 'history'));
  }

  protected openEdit(action: RequestAction): void {
    this.menuOpen.set(false);
    const request = this.request();
    if (request && EDITS.includes(action) && this.available().includes(action)) {
      this.edit.emit({ kind: 'edit', id: request.id, submit: action === 'submit' || undefined });
    }
  }

  protected confirm(action: FuelTransition): void {
    this.menuOpen.set(false);
    if (!this.available().includes(action)) return;
    this.reason.set('');
    this.actionError.set('');
    this.conflict.set(false);
    this.confirmation.set(action);
  }

  protected dismissConfirmation(): void {
    if (!this.actionBusy()) this.confirmation.set(null);
  }

  protected reloadAfterConflict(): void {
    this.confirmation.set(null);
    this.retry();
  }

  protected async apply(): Promise<void> {
    const action = this.confirmation();
    const request = this.request();
    if (!action || !request || this.actionBusy()) return;
    const reason = this.reason().trim();
    if (action === 'reject' && !reason) {
      this.actionError.set('Vui lòng nhập lý do từ chối.');
      return;
    }
    this.actionBusy.set(true);
    this.actionError.set('');
    this.conflict.set(false);
    try {
      await firstValueFrom(
        this.api.transition(request.id, request.version, action, reason || undefined),
      );
      this.confirmation.set(null);
      this.changed.emit(TRANSITION_SUCCESS[action]);
    } catch (error) {
      this.conflict.set(error instanceof HttpErrorResponse && error.status === 409);
      this.actionError.set(await fuelError(error));
    } finally {
      this.actionBusy.set(false);
    }
  }

  protected async downloadBarem(): Promise<void> {
    const barem = this.tank()?.barem;
    if (!barem || this.downloadBusy()) return;
    this.downloadBusy.set(true);
    this.notice.set('');
    try {
      const blob = await firstValueFrom(this.api.document(barem.sourceFileDocumentId));
      downloadFuelFile(blob, barem.sourceFileName || 'barem.xlsx');
    } catch (error) {
      this.notice.set(await fuelError(error));
    } finally {
      this.downloadBusy.set(false);
    }
  }

  protected percentText(meter: Meter): string {
    return Math.round(meter.tone === 'capacity' ? 100 : meter.percent) + '%';
  }

  protected meterWidth(meter: Meter): number {
    if (meter.value == null) return 0;
    return meter.tone === 'capacity' ? 100 : meter.percent;
  }

  protected extension(name: string | null | undefined): string {
    return /\.([a-z0-9]+)$/i.exec(name ?? '')?.[1].toUpperCase() ?? 'FILE';
  }

  private applyIntent(): void {
    const action = this.intent;
    this.intent = null;
    if (!action) return;
    if (this.available().includes(action)) this.confirm(action);
    else this.notice.set(fuelMessage('InvalidTransition'));
  }
}
