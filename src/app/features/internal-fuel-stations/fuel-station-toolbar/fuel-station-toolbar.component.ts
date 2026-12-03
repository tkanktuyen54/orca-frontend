import { HlmInput } from '../../../components/input/hlm-input';
import { HlmSelectImports } from '../../../components/select';
import { FuelStationRepresentativeComponent } from '../fuel-station-representative.component';
import { HlmLabel } from '../../../components/label/hlm-label';
import { HlmCheckbox } from '../../../components/checkbox/hlm-checkbox';
import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HlmButtonImports } from '../../../components/button';
import { OFFICIAL_COLUMNS, REQUEST_COLUMNS, VOLUME_COLUMNS } from '../fuel-station-list.constant';
import { FuelGroupField } from '../fuel-station-table.model';
import {
  FuelFilters,
  FuelTab,
  REQUEST_LABELS,
  RequestStatus,
  Representative,
  STATION_LABELS,
  StationStatus,
} from '../fuel-station.model';

export type FuelToolbarMenu = 'filter' | 'group' | 'columns';

@Component({
  selector: 'app-fuel-station-toolbar',
  imports: [
    HlmInput,
    HlmSelectImports,
    FuelStationRepresentativeComponent,
    HlmLabel,
    HlmCheckbox,
    FormsModule,
    HlmButtonImports,
  ],
  templateUrl: './fuel-station-toolbar.component.html',
  styleUrl: './fuel-station-toolbar.component.scss',
  host: { class: 'block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FuelStationToolbarComponent {
  readonly tab = input.required<FuelTab>();
  readonly search = input.required<string>();
  readonly filters = input.required<FuelFilters>();
  readonly menu = input.required<FuelToolbarMenu | null>();
  readonly groupField = input.required<FuelGroupField>();
  readonly visibleColumns = input.required<readonly string[]>();
  readonly representatives = input.required<Representative[]>();
  readonly creators = input.required<[number, string][]>();
  readonly exportBusy = input.required<boolean>();
  readonly canCreate = input.required<boolean>();

  readonly searchChanged = output<string>();
  readonly filterChanged = output<Partial<FuelFilters>>();
  readonly filtersCleared = output<void>();
  readonly menuChanged = output<FuelToolbarMenu | null>();
  readonly groupChanged = output<FuelGroupField>();
  readonly columnToggled = output<string>();
  readonly exportRequested = output<void>();
  readonly createRequested = output<void>();

  protected readonly columns = computed(() =>
    this.tab() === 'official' ? OFFICIAL_COLUMNS : REQUEST_COLUMNS,
  );
  protected readonly numberColumns = VOLUME_COLUMNS;
  protected readonly stationStatusLabel = (status: StationStatus) => STATION_LABELS[status];
  protected readonly requestStatusLabel = (status: RequestStatus) => REQUEST_LABELS[status];
  protected readonly representativeLabel = computed(() => {
    const labels = new Map(
      this.representatives().map((person) => [person.employeeId, person.fullName]),
    );
    return (id: number) => labels.get(id) ?? '';
  });
  protected readonly creatorLabel = computed(() => {
    const labels = new Map(this.creators());
    return (id: number) => labels.get(id) ?? '';
  });

  protected changeFilter<K extends keyof FuelFilters>(key: K, value: FuelFilters[K]): void {
    this.filterChanged.emit({ [key]: value });
  }

  protected toggleMenu(menu: FuelToolbarMenu): void {
    this.menuChanged.emit(this.menu() === menu ? null : menu);
  }
}
