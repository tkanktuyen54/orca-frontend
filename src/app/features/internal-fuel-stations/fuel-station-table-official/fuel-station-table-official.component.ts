import { HlmButtonImports } from '../../../components/button';
import { HlmInput } from '../../../components/input/hlm-input';
import { HlmSelectImports } from '../../../components/select';
import { FuelStationRepresentativeComponent } from '../fuel-station-representative.component';
import { HlmLabel } from '../../../components/label/hlm-label';
import { HlmTableImports } from '../../../components/table/hlm-table';
import { HlmBadge } from '../../../components/badge/hlm-badge';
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
import { FormsModule } from '@angular/forms';
import { FuelStationApi } from '../fuel-station-api.service';
import { OFFICIAL_COLUMNS, VOLUME_COLUMNS } from '../fuel-station-list.constant';
import { FuelGroupField, groupFuelRows } from '../fuel-station-table.model';
import {
  FuelFilters,
  initials,
  liters,
  Representative,
  STATION_LABELS,
  StationRow,
  StationStatus,
} from '../fuel-station.model';

@Component({
  selector: 'app-fuel-station-table-official',
  imports: [
    HlmButtonImports,
    HlmInput,
    HlmSelectImports,
    FuelStationRepresentativeComponent,
    HlmLabel,
    HlmTableImports,
    HlmBadge,
    FormsModule,
  ],
  templateUrl: './fuel-station-table-official.component.html',
  styleUrl: '../fuel-station-table.scss',
  host: { class: 'block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FuelStationTableOfficialComponent {
  readonly rows = input.required<StationRow[]>();
  readonly visibleColumns = input.required<readonly string[]>();
  readonly search = input.required<string>();
  readonly filters = input.required<FuelFilters>();
  readonly representatives = input.required<Representative[]>();
  readonly groupField = input.required<FuelGroupField>();
  readonly showEmpty = input.required<boolean>();
  readonly searchChanged = output<string>();
  readonly filterChanged = output<Partial<FuelFilters>>();
  readonly detailRequested = output<number>();

  private readonly api = inject(FuelStationApi);
  protected readonly imageUrls = signal(new Map<string, string>());
  protected readonly officialColumns = OFFICIAL_COLUMNS;
  protected readonly numberColumns = VOLUME_COLUMNS;
  protected readonly stationLabels = STATION_LABELS;
  protected readonly initials = initials;
  protected readonly liters = liters;
  protected readonly statusLabel = (status: StationStatus) => STATION_LABELS[status];
  protected readonly representativeLabel = computed(() => {
    const labels = new Map(
      this.representatives().map((person) => [person.employeeId, person.fullName]),
    );
    return (id: number) => labels.get(id) ?? '';
  });
  protected readonly officialDisplay = computed(() => {
    const group = this.groupField();
    return groupFuelRows(
      this.rows(),
      group
        ? (row) => (group === 'status' ? STATION_LABELS[row.status] : row.representativeName || '—')
        : undefined,
    );
  });

  constructor() {
    effect((onCleanup) => {
      const paths = new Set(this.rows().map((row) => row.imageUrl));
      const objects = new Set<string>();
      const subscriptions = [...paths].flatMap((path) => {
        if (!path) return [];
        const id = /^\/api\/fuel-management\/v1\/internal-fuel-stations\/documents\/(\d+)$/.exec(
          path,
        )?.[1];
        if (!id) return [];
        return this.api.document(Number(id)).subscribe({
          next: (blob) => {
            if (!blob.type.startsWith('image/')) return;
            const url = URL.createObjectURL(blob);
            objects.add(url);
            this.imageUrls.update((previous) => new Map(previous).set(path, url));
          },
          error: () => {
            /* The template displays the default station image. */
          },
        });
      });
      onCleanup(() => {
        subscriptions.forEach((subscription) => subscription.unsubscribe());
        objects.forEach((url) => URL.revokeObjectURL(url));
        this.imageUrls.set(new Map());
      });
    });
  }

  protected visible(key: string): boolean {
    return this.visibleColumns().includes(key);
  }

  protected changeFilter<K extends keyof FuelFilters>(key: K, value: FuelFilters[K]): void {
    this.filterChanged.emit({ [key]: value });
  }

  protected fuelLevel(row: StationRow): string {
    const current = row.currentFuelLiters;
    if (current == null) return '';
    if (row.minimumPumpThresholdLiters != null && current <= row.minimumPumpThresholdLiters)
      return 'danger';
    if (row.poTriggerLiters != null && current <= row.poTriggerLiters) return 'warning';
    return 'success';
  }
}
