import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HlmButtonImports } from '../../../components/button';
import { REQUEST_COLUMNS } from '../fuel-station-list.constant';
import { FuelGroupField, FuelRequestSelection, groupFuelRows } from '../fuel-station-table.model';
import {
  ACTION_LABELS,
  FuelFilters,
  initials,
  localDate,
  REQUEST_LABELS,
  RequestAction,
  RequestRow,
} from '../fuel-station.model';

@Component({
  selector: 'app-fuel-station-table-request',
  imports: [FormsModule, HlmButtonImports],
  templateUrl: './fuel-station-table-request.component.html',
  styleUrls: ['../fuel-station-table.scss', './fuel-station-table-request.component.scss'],
  host: { class: 'block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FuelStationTableRequestComponent {
  readonly rows = input.required<RequestRow[]>();
  readonly visibleColumns = input.required<readonly string[]>();
  readonly search = input.required<string>();
  readonly filters = input.required<FuelFilters>();
  readonly creators = input.required<[number, string][]>();
  readonly groupField = input.required<FuelGroupField>();
  readonly showEmpty = input.required<boolean>();
  readonly selection = input.required<FuelRequestSelection>();
  readonly searchChanged = output<string>();
  readonly filterChanged = output<Partial<FuelFilters>>();
  readonly dateFilterRequested = output<void>();
  readonly detailRequested = output<number>();
  readonly actionRequested = output<{ id: number; action: RequestAction }>();
  readonly allSelected = output<boolean>();
  readonly rowSelected = output<{ row: RequestRow; checked: boolean }>();

  protected readonly requestColumns = REQUEST_COLUMNS;
  protected readonly requestLabels = REQUEST_LABELS;
  protected readonly actions = ACTION_LABELS;
  protected readonly actionIcons: Record<RequestAction, string> = {
    update: 'edit',
    submit: 'plus',
    delete: 'remove',
    revoke: 'recall',
    approve: 'approve',
    reject: 'reject',
  };
  protected readonly initials = initials;
  protected readonly localDate = localDate;
  protected readonly requestDisplay = computed(() => {
    const group = this.groupField();
    return groupFuelRows(
      this.rows(),
      group
        ? (row) =>
            group === 'status' ? REQUEST_LABELS[row.status] : row.createdByDisplayName || '—'
        : undefined,
    );
  });

  protected visible(key: string): boolean {
    return this.visibleColumns().includes(key);
  }

  protected changeFilter<K extends keyof FuelFilters>(key: K, value: FuelFilters[K]): void {
    this.filterChanged.emit({ [key]: value });
  }

  protected eligible(row: RequestRow): boolean {
    return row.status === 'pendingApproval' && row.availableActions.includes('approve');
  }
}
