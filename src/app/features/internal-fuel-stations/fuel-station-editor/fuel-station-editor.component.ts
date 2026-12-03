import { HlmInput } from '../../../components/input/hlm-input';
import { HlmSelectImports } from '../../../components/select';
import { FuelStationRepresentativeComponent } from '../fuel-station-representative.component';
import { HlmLabel } from '../../../components/label/hlm-label';
import { HlmTextarea } from '../../../components/textarea/hlm-textarea';
import { HlmTableImports } from '../../../components/table/hlm-table';
import { HlmNativeDialog } from '../../../components/dialog/hlm-native-dialog';
import { DecimalPipe, NgTemplateOutlet } from '@angular/common';
import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  Injector,
  input,
  OnInit,
  output,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { firstValueFrom, Observable } from 'rxjs';
import { HlmButtonImports } from '../../../components/button';
import { downloadFuelFile, FuelStationApi } from '../fuel-station-api.service';
import { EditorErrors, EditorField, editorError } from './fuel-station-editor-errors';
import { fuelMessage } from '../fuel-station-errors';
import {
  BaremCurve,
  FuelPanel,
  interpolateVolume,
  liters,
  localDate,
  percentage,
  ProfileInput,
  Representative,
  RequestDetail,
  SensorOption,
  SensorReading,
} from '../fuel-station.model';

type EditorPanel = Extract<FuelPanel, { kind: 'edit' | 'create' }>;
type CheckResult = SensorReading & { isLinked?: boolean };
type Operation = 'load' | 'save' | 'submit' | 'sensor' | 'barem' | 'image' | 'download';

interface EditorValues {
  name: string;
  address: string;
  representative: number | null;
  note: string;
  sensor: string;
  capacity: number | null;
  thresholdMode: 'liters' | 'height';
  threshold: number | null;
  average: number | null;
  leadTime: number | null;
  minimumStock: number | null;
}

interface BaremAttachment {
  id: number;
  name: string;
  size?: number;
}

const emptyForm: EditorValues = {
  name: '',
  address: '',
  representative: null,
  note: '',
  sensor: '',
  capacity: null,
  thresholdMode: 'liters',
  threshold: null,
  average: null,
  leadTime: null,
  minimumStock: null,
};

const fieldOrder: EditorField[] = [
  'name',
  'representative',
  'address',
  'note',
  'image',
  'sensor',
  'barem',
  'capacity',
  'currentVolume',
  'threshold',
  'average',
  'leadTime',
  'minimumStock',
];

const previewPageSize = 10;

@Component({
  selector: 'app-fuel-station-editor',
  imports: [
    HlmInput,
    HlmSelectImports,
    FuelStationRepresentativeComponent,
    HlmLabel,
    HlmTextarea,
    HlmTableImports,
    HlmNativeDialog,
    FormsModule,
    DecimalPipe,
    NgTemplateOutlet,
    HlmButtonImports,
  ],
  templateUrl: './fuel-station-editor.component.html',
  styleUrls: [
    '../fuel-station-ui.scss',
    './fuel-station-editor.component.scss',
    './fuel-station-editor-attachments.scss',
    './fuel-station-editor-capacity.scss',
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FuelStationEditorComponent implements OnInit {
  readonly panel = input.required<EditorPanel>();
  readonly representatives = input<Representative[]>([]);
  readonly closed = output<void>();
  readonly changed = output<string>();

  private readonly api = inject(FuelStationApi);
  private readonly destroyRef = inject(DestroyRef);
  private readonly injector = inject(Injector);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly draft = signal<RequestDetail | undefined>(undefined);
  private readonly serverErrors = signal<EditorErrors>({});
  private readonly validation = signal<'save' | 'submit' | null>(null);

  protected readonly form = signal<EditorValues>({ ...emptyForm });
  protected readonly operation = signal<Operation | null>(null);
  protected readonly banner = signal('');
  protected readonly loadFailed = signal(false);
  protected readonly sensorOptions = signal<SensorOption[]>([]);
  protected readonly sensorOptionsError = signal('');
  protected readonly loadingSensors = signal(false);
  protected readonly reading = signal<CheckResult | null>(null);
  protected readonly sensorCheckFailed = signal(false);
  protected readonly imageFileId = signal<number | null>(null);
  protected readonly imageUrl = signal('');
  protected readonly barem = signal<BaremAttachment | null>(null);
  protected readonly curve = signal<BaremCurve | null>(null);
  protected readonly previewOpen = signal(false);
  protected readonly previewPage = signal(0);
  protected readonly dragging = signal(false);
  protected readonly formatLiters = liters;
  protected readonly formatDate = localDate;
  protected readonly percent = percentage;

  protected readonly title = computed(() =>
    this.panel().kind === 'create' ? 'Tạo mới cây dầu nội bộ' : 'Chỉnh sửa yêu cầu cây dầu nội bộ',
  );
  protected readonly representativeOptions = computed(() => {
    const draftRepresentative = this.draft()?.representative;
    const options = this.representatives();
    return draftRepresentative &&
      !options.some((item) => item.employeeId === draftRepresentative.employeeId)
      ? [...options, draftRepresentative]
      : options;
  });
  protected readonly representativeById = computed(
    () => new Map(this.representativeOptions().map((person) => [person.employeeId, person])),
  );
  protected readonly representativeLabel = computed(() => {
    const people = this.representativeById();
    return (id: number) => people.get(id)?.fullName ?? '';
  });
  protected readonly sensorChoices = computed(() => {
    const key = this.form().sensor;
    const options = this.sensorOptions();
    return key && !options.some((option) => option.sensorExternalId === key)
      ? [...options, { sensorExternalId: key, code: key, name: this.reading()?.name || key }]
      : options;
  });
  protected readonly sensorLabel = computed(() => {
    const labels = new Map(
      this.sensorChoices().map((sensor) => [
        sensor.sensorExternalId,
        sensor.name !== sensor.code ? `${sensor.name} - ${sensor.code}` : sensor.name,
      ]),
    );
    return (key: string) => labels.get(key) ?? key;
  });
  protected readonly currentVolume = computed(
    () => this.curve()?.currentVolume?.currentVolumeLiters ?? null,
  );
  protected readonly thresholdLiters = computed(() => {
    const { threshold, thresholdMode } = this.form();
    if (threshold === null || thresholdMode === 'liters') return threshold;
    return interpolateVolume(this.curve()?.points ?? [], threshold);
  });
  protected readonly trigger = computed(() => {
    const { average, leadTime, minimumStock } = this.form();
    if (average === null || leadTime === null || minimumStock === null) return null;
    if (average < 0 || minimumStock < 0 || leadTime < 0 || !Number.isInteger(leadTime)) return null;
    const result = average * leadTime + minimumStock;
    return Number.isFinite(result) ? result : null;
  });
  protected readonly errors = computed<EditorErrors>(() => ({
    ...this.validate(this.validation()),
    ...this.serverErrors(),
  }));
  protected readonly isEditable = computed(
    () =>
      this.panel().kind === 'create' || Boolean(this.draft()?.availableActions.includes('update')),
  );
  protected readonly canSubmit = computed(
    () =>
      this.panel().kind === 'create' || Boolean(this.draft()?.availableActions.includes('submit')),
  );
  protected readonly previewPoints = computed(() => {
    const start = this.previewPage() * previewPageSize;
    return this.curve()?.points.slice(start, start + previewPageSize) ?? [];
  });
  protected readonly previewPageCount = computed(() =>
    Math.ceil((this.curve()?.points.length ?? 0) / previewPageSize),
  );

  constructor() {
    this.destroyRef.onDestroy(() => this.replaceImageUrl());
  }

  ngOnInit(): void {
    void this.loadSensorOptions();
    const panel = this.panel();
    if (panel.kind === 'edit') {
      void this.loadDraft();
      return;
    }
    this.focus('name');
  }

  protected close(): void {
    if (!this.operation()) this.closed.emit();
  }

  protected set<K extends keyof EditorValues>(field: K, value: EditorValues[K]): void {
    if (this.form()[field] === value) return;
    this.form.update((form) => ({ ...form, [field]: value }));
    this.clearErrors(field === 'thresholdMode' ? 'threshold' : field);
    if (field === 'sensor') {
      this.reading.set(null);
      this.sensorCheckFailed.set(false);
      this.clearVolume();
      this.clearErrors('barem', 'currentVolume');
    }
    if (field === 'capacity') this.clearErrors('currentVolume', 'threshold');
  }

  protected changeThresholdMode(mode: EditorValues['thresholdMode']): void {
    if (this.form().thresholdMode === mode) return;
    this.set('thresholdMode', mode);
    this.set('threshold', null);
  }

  protected async loadSensorOptions(): Promise<void> {
    if (this.loadingSensors()) return;
    this.loadingSensors.set(true);
    this.sensorOptionsError.set('');
    try {
      this.sensorOptions.set(await this.result(this.api.sensors()));
    } catch (error) {
      const result = await editorError(error);
      if (!this.destroyRef.destroyed) this.sensorOptionsError.set(result.summary);
    } finally {
      this.loadingSensors.set(false);
    }
  }

  protected async loadDraft(): Promise<void> {
    const panel = this.panel();
    if (panel.kind !== 'edit') return;
    await this.run('load', async () => {
      this.loadFailed.set(false);
      this.validation.set(null);
      this.serverErrors.set({});
      const draft = await this.result(this.api.draft(panel.id));
      this.draft.set(draft);
      const tank = draft.tanks?.[0];
      const thresholdMode = tank?.minimumPumpThreshold?.mode ?? 'liters';
      this.form.set({
        name: draft.name ?? '',
        address:
          draft.location?.address?.fullAddress || draft.location?.address?.addressLine1 || '',
        representative: draft.representative?.employeeId ?? null,
        note: draft.note ?? '',
        sensor: tank?.sensor?.externalSensorKey || tank?.sensor?.sensorExternalId || '',
        capacity: tank?.capacityLiters ?? draft.totalCapacityLiters ?? null,
        thresholdMode,
        threshold:
          (thresholdMode === 'height'
            ? tank?.minimumPumpThreshold?.heightCm
            : tank?.minimumPumpThreshold?.liters) ?? null,
        average: draft.poTriggerConfig?.averageDailyDispensingLiters ?? null,
        leadTime: draft.poTriggerConfig?.supplierLeadTimeDays ?? null,
        minimumStock: draft.poTriggerConfig?.minimumStockLiters ?? null,
      });
      this.imageFileId.set(draft.imageFileId ?? null);
      this.barem.set(
        tank?.barem
          ? { id: tank.barem.sourceFileDocumentId, name: tank.barem.sourceFileName }
          : null,
      );
      this.curve.set(null);
      this.reading.set(null);
      this.sensorCheckFailed.set(false);

      const image = this.restoreImage();
      const sensor = this.form().sensor;
      if (sensor) await this.refreshSensor(sensor);
      if (this.barem() && !this.curve()) {
        const pairedIssues = this.serverErrors().barem;
        await this.refreshBarem();
        if (this.curve() && pairedIssues) {
          this.serverErrors.update((errors) => ({ ...errors, barem: pairedIssues }));
        }
      }
      await image;

      if (panel.submit && this.canSubmit()) {
        this.validation.set('submit');
        this.focusFirstError();
      }
    });
  }

  protected async checkSensor(): Promise<void> {
    const key = this.form().sensor;
    if (!key || !this.isEditable()) return;
    await this.run('sensor', () => this.refreshSensor(key));
  }

  protected readingError(reading: CheckResult): string {
    if (reading.isLinked) return fuelMessage('SensorAlreadyLinked');
    if (!reading.isConnected)
      return fuelMessage(reading.messageCode ?? 'SensorNotOnline', reading.message);
    if (reading.lastHeightCm == null) {
      return fuelMessage(reading.messageCode ?? 'SensorReadingRequired', reading.message);
    }
    return '';
  }

  protected async pickImage(inputElement: HTMLInputElement): Promise<void> {
    const file = inputElement.files?.[0];
    inputElement.value = '';
    if (!file || !this.isEditable()) return;
    this.clearErrors('image');
    await this.run(
      'image',
      async () => {
        const result = await this.result(this.api.uploadImage(file));
        this.imageFileId.set(result.fileDocumentId);
        this.replaceImageUrl(file);
      },
      'image',
    );
  }

  protected removeImage(): void {
    this.imageFileId.set(null);
    this.replaceImageUrl();
    this.clearErrors('image');
  }

  protected async pickBarem(inputElement: HTMLInputElement): Promise<void> {
    const file = inputElement.files?.[0];
    inputElement.value = '';
    if (file) await this.uploadBarem(file);
  }

  protected async dropBarem(event: DragEvent): Promise<void> {
    event.preventDefault();
    this.dragging.set(false);
    const file = event.dataTransfer?.files[0];
    if (file) await this.uploadBarem(file);
  }

  protected dragBarem(event: DragEvent): void {
    event.preventDefault();
    if (this.isEditable() && !this.operation()) this.dragging.set(true);
  }

  protected removeBarem(): void {
    this.barem.set(null);
    this.curve.set(null);
    this.previewOpen.set(false);
    this.clearErrors('barem', 'currentVolume', 'threshold');
  }

  protected async togglePreview(): Promise<void> {
    this.previewOpen.update((open) => !open);
    if (this.previewOpen() && !this.curve()) {
      await this.run('barem', () => this.refreshBarem(this.checkedSensor()));
    }
  }

  protected movePreviewPage(delta: number): void {
    this.previewPage.update((page) => page + delta);
  }

  protected fieldIssues(field: EditorField): string[] | undefined {
    return this.errors()[field];
  }

  protected poValue(field: 'average' | 'leadTime' | 'minimumStock'): number | null {
    return this.form()[field];
  }

  protected async download(kind: 'template' | 'barem'): Promise<void> {
    const attachment = this.barem();
    if (kind === 'barem' && !attachment) return;
    await this.run('download', async () => {
      const blob = await this.result(
        attachment && kind === 'barem' ? this.api.document(attachment.id) : this.api.template(),
      );
      downloadFuelFile(blob, kind === 'barem' && attachment ? attachment.name : 'barem-mau.xlsx');
    });
  }

  protected async save(submit: boolean): Promise<void> {
    if (this.operation() || (submit ? !this.canSubmit() : !this.isEditable())) return;
    const mode = submit ? 'submit' : 'save';
    this.validation.set(mode);
    this.banner.set('');
    const invalid = this.validate(mode);
    if (Object.keys(invalid).length) {
      this.focusFirstError(invalid);
      return;
    }

    this.serverErrors.set({});
    await this.run(mode, async () => {
      const changes = this.profileInput();
      await this.result(
        submit ? this.api.submit(changes, this.draft()) : this.api.saveDraft(changes, this.draft()),
      );
      this.changed.emit(submit ? 'Gửi phê duyệt yêu cầu thành công.' : 'Lưu bản nháp thành công.');
    });
  }

  private validate(mode: 'save' | 'submit' | null): EditorErrors {
    if (!mode) return {};
    const {
      name,
      address,
      representative,
      note,
      sensor,
      capacity,
      threshold,
      thresholdMode,
      average,
      leadTime,
      minimumStock,
    } = this.form();
    const errors: EditorErrors = {};
    const requireValue = mode === 'submit';
    const required = (field: EditorField, missing: boolean, message: string) => {
      if (requireValue && missing) errors[field] = [message];
    };
    const nonnegative = (field: EditorField, value: number | null) => {
      if (value !== null && (!Number.isFinite(value) || value < 0)) {
        errors[field] = ['Nhập giá trị lớn hơn hoặc bằng 0.'];
      }
    };

    required('name', !name.trim(), 'Nhập tên cây dầu.');
    required('representative', representative === null, 'Chọn người đại diện.');
    required('address', !address.trim(), 'Nhập địa chỉ.');
    if (name.trim().length > 40) errors.name = ['Tên cây dầu tối đa 40 ký tự.'];
    if (note.trim().length > 1000) errors.note = ['Ghi chú tối đa 1.000 ký tự.'];

    required('sensor', !sensor, 'Chọn sensor Igas.');
    if (requireValue && sensor && !this.checkedSensor()) {
      const reading = this.reading();
      errors.sensor = [
        (reading && this.readingError(reading)) || 'Kiểm tra kết nối sensor và lấy số đo.',
      ];
    }
    required('barem', !this.barem(), 'Tải lên file barem dầu.');
    if (requireValue && this.barem() && this.checkedSensor() && this.currentVolume() === null) {
      errors.barem = ['Kiểm tra lại số đo của sensor với file barem.'];
    }

    required('capacity', capacity === null, 'Nhập dung tích tối đa.');
    required('threshold', threshold === null, 'Nhập ngưỡng bơm tối thiểu.');
    required('average', average === null, 'Nhập lượng dầu cấp phát bình quân ngày.');
    required('leadTime', leadTime === null, 'Nhập thời hạn giao hàng.');
    required('minimumStock', minimumStock === null, 'Nhập lượng dầu tồn tối thiểu.');
    if (capacity !== null && (!Number.isFinite(capacity) || capacity <= 0)) {
      errors.capacity = ['Dung tích tối đa phải lớn hơn 0.'];
    }
    nonnegative('threshold', threshold);
    nonnegative('average', average);
    nonnegative('leadTime', leadTime);
    nonnegative('minimumStock', minimumStock);
    if (
      leadTime !== null &&
      !errors.leadTime &&
      (leadTime > 2_147_483_647 || !Number.isInteger(leadTime))
    ) {
      errors.leadTime = ['Nhập số ngày nguyên hợp lệ.'];
    }

    if (requireValue) {
      const current = this.currentVolume();
      const thresholdVolume = this.thresholdLiters();
      const curve = this.curve();
      if (capacity !== null && current !== null && current > capacity) {
        errors.currentVolume = ['Lượng dầu hiện tại không được vượt dung tích tối đa.'];
      }
      if (
        threshold !== null &&
        thresholdMode === 'height' &&
        curve &&
        thresholdVolume === null &&
        !errors.threshold
      ) {
        errors.threshold = [
          threshold < curve.minHeightCm
            ? fuelMessage('HeightBelowRange')
            : fuelMessage('HeightAboveRange'),
        ];
      }
      if (
        capacity !== null &&
        thresholdVolume !== null &&
        thresholdVolume >= capacity &&
        !errors.threshold
      ) {
        errors.threshold = ['Ngưỡng bơm tối thiểu phải nhỏ hơn dung tích tối đa.'];
      }
      if (
        average !== null &&
        leadTime !== null &&
        minimumStock !== null &&
        this.trigger() === null &&
        !errors.average &&
        !errors.leadTime &&
        !errors.minimumStock
      ) {
        errors.minimumStock = ['Ngưỡng kích hoạt PO vượt giá trị cho phép.'];
      }
    }
    return errors;
  }

  private profileInput(): ProfileInput {
    const form = this.form();
    return {
      name: form.name.trim() || null,
      location: form.address.trim() ? { address: { fullAddress: form.address.trim() } } : null,
      representativeEmployeeId: form.representative,
      note: form.note.trim() || null,
      imageFileId: this.imageFileId(),
      poTriggerConfig: {
        averageDailyDispensingLiters: form.average,
        supplierLeadTimeDays: form.leadTime,
        minimumStockLiters: form.minimumStock,
      },
      tanks: [
        {
          operation: 'added',
          capacityLiters: form.capacity,
          sensor: form.sensor ? { vendor: 'igas', externalSensorKey: form.sensor } : null,
          baremFileId: this.barem()?.id ?? null,
          minimumPumpThreshold:
            form.threshold === null
              ? null
              : form.thresholdMode === 'height'
                ? { mode: 'height', heightCm: form.threshold }
                : { mode: 'liters', liters: form.threshold },
        },
      ],
    };
  }

  private async refreshSensor(key: string): Promise<void> {
    this.clearErrors('sensor', 'barem', 'currentVolume');
    this.reading.set(null);
    this.sensorCheckFailed.set(false);
    this.clearVolume();
    try {
      const reading = await this.result(this.api.checkSensor(key));
      this.reading.set(reading);
      this.sensorCheckFailed.set(Boolean(this.readingError(reading)));
    } catch (error) {
      this.sensorCheckFailed.set(true);
      await this.showError(error, 'sensor');
      return;
    }
    if (this.barem() && this.checkedSensor()) await this.refreshBarem(key);
  }

  private checkedSensor(): string {
    const reading = this.reading();
    return reading && !this.readingError(reading) ? this.form().sensor : '';
  }

  private async uploadBarem(file: File): Promise<void> {
    if (!this.isEditable() || this.operation()) return;
    this.clearErrors('barem', 'currentVolume', 'threshold');
    const validationCode = !/\.xlsx$/i.test(file.name)
      ? 'BaremUploadFileTypeUnsupported'
      : file.size > 10 * 1024 * 1024
        ? 'BaremUploadFileTooLarge'
        : file.size === 0
          ? 'BaremUploadFileRequired'
          : null;
    if (validationCode) {
      this.serverErrors.update((errors) => ({ ...errors, barem: [fuelMessage(validationCode)] }));
      return;
    }

    await this.run(
      'barem',
      async () => {
        // Keep a parsed workbook available for saving a draft even when the sensor is offline.
        const curve = await this.result(this.api.uploadBarem(file));
        this.barem.set({
          id: curve.fileDocumentId,
          name: curve.originalFileName,
          size: curve.size,
        });
        this.curve.set(curve);
        this.previewPage.set(0);
        if (this.checkedSensor()) await this.refreshBarem(this.checkedSensor());
      },
      'barem',
    );
  }

  private async refreshBarem(key = ''): Promise<void> {
    const attachment = this.barem();
    if (!attachment) return;
    this.clearErrors('barem', 'currentVolume', 'threshold');
    try {
      const curve = await this.result(this.api.previewBarem(attachment.id, key));
      this.curve.set(curve);
      this.previewPage.set(0);
    } catch (error) {
      await this.showError(error, 'barem');
    }
  }

  private clearVolume(): void {
    this.curve.update((curve) =>
      curve?.currentVolume ? { ...curve, currentVolume: null } : curve,
    );
  }

  private async restoreImage(): Promise<void> {
    const id = this.imageFileId();
    this.replaceImageUrl();
    if (id === null) return;
    try {
      this.replaceImageUrl(await this.result(this.api.document(id)));
    } catch {
      if (!this.destroyRef.destroyed) {
        this.serverErrors.update((errors) => ({
          ...errors,
          image: ['Không thể tải ảnh đại diện. Vui lòng thay ảnh hoặc xóa ảnh cũ.'],
        }));
      }
    }
  }

  private replaceImageUrl(blob?: Blob): void {
    const previousUrl = this.imageUrl();
    if (previousUrl) URL.revokeObjectURL(previousUrl);
    if (!this.destroyRef.destroyed) this.imageUrl.set(blob ? URL.createObjectURL(blob) : '');
  }

  private async run(
    operation: Operation,
    work: () => Promise<void>,
    field?: EditorField,
  ): Promise<void> {
    if (this.operation()) return;
    this.operation.set(operation);
    this.banner.set('');
    try {
      await work();
    } catch (error) {
      if (!this.destroyRef.destroyed) {
        if (operation === 'load') this.loadFailed.set(true);
        await this.showError(error, field);
        if (operation === 'save' || operation === 'submit') this.focusFirstError();
      }
    } finally {
      this.operation.set(null);
    }
  }

  private async showError(error: unknown, field?: EditorField): Promise<void> {
    const result = await editorError(error, field);
    if (this.destroyRef.destroyed) return;
    this.serverErrors.update((errors) => ({ ...errors, ...result.fields }));
    if (result.summary) this.banner.set(result.summary);
  }

  private clearErrors(...fields: EditorField[]): void {
    this.serverErrors.update((previous) => {
      const errors = { ...previous };
      for (const field of fields) delete errors[field];
      return errors;
    });
  }

  private focusFirstError(errors = this.errors()): void {
    const field = fieldOrder.find((item) => errors[item]?.length);
    if (field) this.focus(field);
  }

  private focus(field: EditorField): void {
    afterNextRender(() => this.host.querySelector<HTMLElement>('#fuel-editor-' + field)?.focus(), {
      injector: this.injector,
    });
  }

  private result<T>(source: Observable<T>): Promise<T> {
    return firstValueFrom(source.pipe(takeUntilDestroyed(this.destroyRef)));
  }
}
