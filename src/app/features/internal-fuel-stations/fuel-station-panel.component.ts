import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import {
  FuelDetailEdit,
  FuelStationDetailComponent,
} from './fuel-station-detail/fuel-station-detail.component';
import { FuelStationEditorComponent } from './fuel-station-editor/fuel-station-editor.component';
import { FuelPanel, Representative } from './fuel-station.model';

@Component({
  selector: 'app-fuel-station-panel',
  imports: [FuelStationDetailComponent, FuelStationEditorComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let target = panel();
    @if (target.kind === 'create' || target.kind === 'edit') {
      <app-fuel-station-editor
        [panel]="target"
        [representatives]="representatives()"
        (closed)="closed.emit()"
        (changed)="changed.emit($event)"
      />
    } @else {
      <app-fuel-station-detail
        [target]="target"
        (closed)="closed.emit()"
        (changed)="changed.emit($event)"
        (edit)="edit.emit($event)"
      />
    }
  `,
})
export class FuelStationPanelComponent {
  readonly panel = input.required<FuelPanel>();
  readonly representatives = input<Representative[]>([]);
  readonly closed = output<void>();
  readonly changed = output<string>();
  readonly edit = output<FuelDetailEdit>();
}
