import { CdkMenu, CdkMenuItem, CdkMenuTrigger } from '@angular/cdk/menu';
import { ConnectedPosition } from '@angular/cdk/overlay';
import { HlmInput } from '../../../components/input/hlm-input';
import { HlmSelectImports } from '../../../components/select';
import { HlmTableImports } from '../../../components/table/hlm-table';
import { HlmCheckbox } from '../../../components/checkbox/hlm-checkbox';
import { HlmBadge } from '../../../components/badge/hlm-badge';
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
  RequestStatus,
} from '../fuel-station.model';

const rowActionOrder = ['reject', 'approve', 'update', 'submit', 'revoke', 'delete'] as const;

@Component({
  selector: 'app-fuel-station-table-request',
  imports: [
    CdkMenu,
    CdkMenuItem,
    CdkMenuTrigger,
    HlmInput,
    HlmSelectImports,
    HlmTableImports,
    HlmCheckbox,
    HlmBadge,
    FormsModule,
    HlmButtonImports,
  ],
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
  protected readonly menuPositions: ConnectedPosition[] = [
    { originX: 'end', originY: 'bottom', overlayX: 'end', overlayY: 'top', offsetY: 4 },
    { originX: 'end', originY: 'top', overlayX: 'end', overlayY: 'bottom', offsetY: -4 },
  ];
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
  protected readonly statusLabel = (status: RequestStatus) => REQUEST_LABELS[status];
  protected readonly creatorLabel = computed(() => {
    const labels = new Map(this.creators());
    return (id: number) => labels.get(id) ?? '';
  });
  protected readonly requestDisplay = computed(() => {
    const group = this.groupField();
    return groupFuelRows(
      this.rows(),
      group
        ? (row) =>
            group === 'status' ? REQUEST_LABELS[row.status] : row.createdByDisplayName || '—'
        : undefined,
    ).map((item) => {
      const available = item.row.availableActions;
      const menuActions = available.filter(
        (action) =>
          (action === 'revoke' &&
            (available.includes('approve') || available.includes('reject'))) ||
          (action === 'delete' && available.includes('update')),
      );
      const primaryActions = rowActionOrder.filter(
        (action) =>
          available.includes(action) &&
          !menuActions.includes(action) &&
          (action !== 'submit' || !available.includes('update')),
      );
      return { ...item, primaryActions, menuActions };
    });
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
