import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { FuelStationApi } from '../fuel-station-api.service';
import { FuelStationEditorComponent } from './fuel-station-editor.component';
import { BaremCurve, Representative, RequestDetail, SensorReading } from '../fuel-station.model';

const api = '/api/fuel-management/v1';
const stations = api + '/internal-fuel-stations';
const requests = api + '/internal-fuel-station-requests';
const creation = api + '/internal-fuel-station-creation-requests';
const stamp = '2026-10-10T07:00:00Z';

globalThis.ResizeObserver ??= class {
  observe(): void {}
  unobserve(): void {}
  disconnect(): void {}
} as unknown as typeof ResizeObserver;
Element.prototype.scrollIntoView ??= function (): void {};
const sensorKey = 'IGAS-DEMO-001';
const otherSensorKey = 'IGAS-DEMO-002';
const representative: Representative = {
  employeeId: 7,
  employeeCode: 'ANH02',
  fullName: 'Nguyễn Thị Ngọc Ánh',
  positionTitle: 'Điều hành',
};
const reading: SensorReading = {
  sensorExternalId: sensorKey,
  name: 'Hà Đông',
  isConnected: true,
  status: 'online',
  lastReadingAtUtc: stamp,
  responseTimeMs: 18,
  lastHeightCm: 42,
  lastVolumeLiters: null,
  messageCode: 'volumeSensorUnlinked',
  message: null,
};
const barem: BaremCurve = {
  originalFileName: 'hang-do.xlsx',
  pointCount: 11,
  minHeightCm: 0,
  maxHeightCm: 100,
  minVolumeLiters: 0,
  maxVolumeLiters: 5000,
  points: Array.from({ length: 11 }, (_, i) => ({
    sortOrder: i + 1,
    heightCm: 10 * i,
    volumeLiters: 500 * i,
  })),
};
const draft: RequestDetail = {
  id: 22,
  requestCode: 'YC-22',
  code: null,
  status: 'draft',
  version: 4,
  draftRevisionId: 8,
  reason: null,
  createdAtUtc: stamp,
  updatedAtUtc: stamp,
  createdById: 2,
  createdByDisplayName: 'Người lập yêu cầu',
  availableActions: ['update', 'submit', 'delete'],
  name: 'Cây dầu Hà Đông',
  location: { address: { fullAddress: 'Hà Đông, Hà Nội' } },
  representative,
  imageFileId: null,
  imageUrl: null,
  note: null,
  totalCapacityLiters: 5000,
  currentVolumeLiters: null,
  poTriggerConfig: {
    averageDailyDispensingLiters: 100,
    supplierLeadTimeDays: 3,
    minimumStockLiters: 500,
    triggerLiters: 800,
  },
  tanks: [
    {
      id: 1,
      capacityLiters: 5000,
      currentVolumeLiters: null,
      sensor: reading,
      barem: {
        sourceFileDocumentId: 12,
        sourceFileName: barem.originalFileName,
        pointCount: barem.pointCount,
      },
      minimumPumpThreshold: { mode: 'height', heightCm: 15, liters: 750 },
    },
  ],
};
const mutation = {
  id: 22,
  version: 5,
  draftRevisionId: 9,
  revision: null,
  officialStationId: null,
  workflow: { state: 'draft', availableActions: ['update', 'submit'] },
};
const envelope = <T>(data: T) => ({ isSuccess: true, data });

describe('FuelStationEditorComponent', () => {
  let fixture: ComponentFixture<FuelStationEditorComponent>;
  let http: HttpTestingController;
  let page: HTMLElement;
  const changed = vi.fn();
  const originalShowModal = Object.getOwnPropertyDescriptor(
    HTMLDialogElement.prototype,
    'showModal',
  );

  async function update(): Promise<void> {
    await new Promise<void>((resolve) => setTimeout(resolve, 0));
    await fixture.whenStable();
    fixture.detectChanges();
  }

  async function open(
    panel: { kind: 'create' } | { kind: 'edit'; id: number; submit?: boolean } = { kind: 'create' },
  ) {
    TestBed.configureTestingModule({
      imports: [FuelStationEditorComponent],
      providers: [FuelStationApi, provideHttpClient(), provideHttpClientTesting()],
    });
    changed.mockClear();
    TestBed.inject(FuelStationApi).useActor('creator');
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(FuelStationEditorComponent);
    fixture.componentRef.setInput('panel', panel);
    fixture.componentRef.setInput('representatives', [representative]);
    fixture.componentInstance.changed.subscribe(changed);
    page = fixture.nativeElement;
    fixture.detectChanges();
    const options = http.expectOne(stations + '/sensors/igas/options');
    expect(options.request.headers.get('X-Fuel-Actor')).toBe('creator');
    options.flush(
      envelope([
        { sensorExternalId: sensorKey, code: sensorKey, name: 'Hà Đông' },
        { sensorExternalId: otherSensorKey, code: otherSensorKey, name: 'Cầu Giấy' },
      ]),
    );
    if (panel.kind === 'create') await update();
  }

  function control<T extends HTMLElement = HTMLInputElement>(field: string): T {
    return page.querySelector<T>('#fuel-editor-' + field)!;
  }

  function fill(field: string, value: string): void {
    const input = control(field);
    input.value = value;
    input.dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();
  }

  function select(field: string, index = 1): void {
    const trigger = control<HTMLButtonElement>(field);
    trigger.click();
    fixture.detectChanges();
    const listbox = document.getElementById(trigger.getAttribute('aria-controls')!)!;
    listbox.querySelectorAll<HTMLElement>('[role="option"]')[index].click();
    fixture.detectChanges();
  }

  function sensorCheckButton(): HTMLButtonElement {
    return page.querySelector<HTMLButtonElement>('.sensor-controls > button')!;
  }

  function click(text: string): void {
    const button = Array.from(page.querySelectorAll('button')).find(
      (element) => element.textContent?.trim() === text,
    );
    expect(button, text).toBeDefined();
    button!.click();
    fixture.detectChanges();
  }

  function upload(name: string): void {
    const input = page.querySelector<HTMLInputElement>('input[accept^=".xlsx"]')!;
    Object.defineProperty(input, 'files', {
      configurable: true,
      value: [new File(['test'], name)],
    });
    input.dispatchEvent(new Event('change', { bubbles: true }));
    fixture.detectChanges();
  }

  function measuredBarem() {
    return {
      ...barem,
      currentVolume: { currentHeightCm: 42, currentVolumeLiters: 2100 },
    };
  }

  beforeAll(() => {
    Object.defineProperty(HTMLDialogElement.prototype, 'showModal', {
      configurable: true,
      value(this: HTMLDialogElement) {
        this.open = true;
      },
    });
  });

  afterEach(() => http?.verify());

  afterAll(() => {
    if (originalShowModal) {
      Object.defineProperty(HTMLDialogElement.prototype, 'showModal', originalShowModal);
    } else {
      Reflect.deleteProperty(HTMLDialogElement.prototype, 'showModal');
    }
  });

  it('shows the four stages, flags missing submit fields, and accepts a partial draft', async () => {
    await open();
    expect(page.querySelectorAll('.editor-stage')).toHaveLength(4);
    expect(sensorCheckButton().disabled).toBe(true);
    expect(sensorCheckButton().textContent?.trim()).toBe('Kiểm tra kết nối');
    click('Tạo mới');
    await update();
    expect(control('name').getAttribute('aria-invalid')).toBe('true');
    expect(page.textContent).toContain('Nhập tên cây dầu.');
    expect(page.textContent).toContain('Tải lên file barem dầu.');
    expect(control('sensor-error').textContent).toContain('Chọn sensor Igas.');
    expect(sensorCheckButton().disabled).toBe(true);
    expect(sensorCheckButton().textContent?.trim()).toBe('Kiểm tra kết nối');
    http.expectNone(stations + '/sensors/igas/check');
    http.expectNone(creation + '/submissions');

    fill('name', '  Cây dầu Hà Đông  ');
    click('Lưu nháp');
    const save = http.expectOne({ method: 'POST', url: creation });
    expect(save.request.body.changes).toMatchObject({
      name: 'Cây dầu Hà Đông',
      representativeEmployeeId: null,
      location: null,
      tanks: [{ operation: 'added', baremFileId: null, capacityLiters: null }],
    });
    save.flush(envelope(mutation));
    await update();
    expect(changed).toHaveBeenCalledWith('Lưu bản nháp thành công.');
  });

  it('checks iGAS, previews a real upload, computes both thresholds and submits a complete profile', async () => {
    await open();
    fill('name', 'Cây dầu Hà Đông');
    const representativeTrigger = control<HTMLButtonElement>('representative');
    representativeTrigger.click();
    fixture.detectChanges();
    const option = document
      .getElementById(representativeTrigger.getAttribute('aria-controls')!)!
      .querySelectorAll<HTMLElement>('[role="option"]')[1];
    expect(option.querySelector('.sr-only')?.textContent).toBe(
      'Nguyễn Thị Ngọc Ánh, ANH02, Điều hành',
    );
    expect(option.querySelector('img, [aria-hidden="true"]')?.textContent).toBe('NÁ');
    option.click();
    fixture.detectChanges();
    expect(
      representativeTrigger
        .querySelector('[data-slot="select-placeholder"]')!
        .hasAttribute('data-hidden'),
    ).toBe(true);
    expect(
      representativeTrigger.querySelector('app-fuel-station-representative')?.textContent,
    ).toBe('NÁANH02 - Nguyễn Thị Ngọc Ánh');
    fill('address', 'Hà Đông, Hà Nội');
    select('sensor');
    click('Kiểm tra kết nối');
    const check = http.expectOne({ method: 'POST', url: stations + '/sensors/igas/check' });
    expect(check.request.body).toEqual({ vendor: 'igas', sensorExternalId: sensorKey });
    check.flush(envelope(reading));
    await update();
    expect(page.textContent).toContain('Lấy dữ liệu thành công!');
    expect(sensorCheckButton().textContent?.trim()).toBe('Kiểm tra kết nối');

    upload(barem.originalFileName);
    const attachment = http.expectOne({ method: 'POST', url: stations + '/barem/upload' });
    expect(attachment.request.body.get('file').name).toBe(barem.originalFileName);
    attachment.flush(envelope({ ...barem, fileDocumentId: 12, size: 2048 }));
    await update();
    const preview = http.expectOne({ method: 'POST', url: stations + '/barem/preview' });
    expect(preview.request.body).toEqual({
      fileAttachmentId: 12,
      sensor: { vendor: 'igas', externalSensorKey: sensorKey },
    });
    preview.flush(envelope(measuredBarem()));
    await update();
    expect(control('currentVolume').value).toBe('2,100');
    click('Xem trước Barem');
    expect(page.querySelectorAll('tbody tr')).toHaveLength(10);
    click('Sau');
    expect(page.querySelectorAll('tbody tr')).toHaveLength(1);

    fill('capacity', '5000');
    click('Chiều cao (cm)');
    fill('threshold', '15');
    fill('average', '100');
    fill('leadTime', '3');
    fill('minimumStock', '500');
    expect(page.textContent).toContain('750 L');
    expect(page.querySelector('output')?.textContent).toContain('800 L');
    click('Tạo mới');
    const submit = http.expectOne({ method: 'POST', url: creation + '/submissions' });
    expect(submit.request.body).toEqual({
      name: 'Cây dầu Hà Đông',
      location: { address: { fullAddress: 'Hà Đông, Hà Nội' } },
      representativeEmployeeId: 7,
      note: null,
      imageFileId: null,
      poTriggerConfig: {
        averageDailyDispensingLiters: 100,
        supplierLeadTimeDays: 3,
        minimumStockLiters: 500,
      },
      tanks: [
        {
          operation: 'added',
          capacityLiters: 5000,
          sensor: { vendor: 'igas', externalSensorKey: sensorKey },
          baremFileId: 12,
          minimumPumpThreshold: { mode: 'height', heightCm: 15 },
        },
      ],
    });
    submit.flush(envelope(mutation));
    await update();
    expect(changed).toHaveBeenCalledWith('Gửi phê duyệt yêu cầu thành công.');
  });

  it('resumes a saved draft and submits with the server version and draft revision', async () => {
    await open({ kind: 'edit', id: draft.id, submit: true });
    http.expectOne(requests + '/22/draft').flush(envelope(draft));
    await update();
    http.expectOne(stations + '/sensors/igas/check').flush(envelope(reading));
    await update();
    http.expectOne(stations + '/barem/preview').flush(envelope(measuredBarem()));
    await update();

    expect(control('name').value).toBe(draft.name);
    expect(control('threshold').value).toBe('15');
    expect(control('currentVolume').value).toBe('2,100');
    http.expectNone(creation + '/22/submit');
    click('Gửi phê duyệt');
    const submit = http.expectOne({ method: 'POST', url: creation + '/22/submit' });
    expect(submit.request.body).toMatchObject({
      version: 4,
      draftRevisionId: 8,
      changes: { name: draft.name, tanks: [{ baremFileId: 12 }] },
    });
    submit.flush(
      {
        isSuccess: false,
        errorCode: 'Validation.Failed',
        fieldErrors: {
          'changes.tanks[0].minimumPumpThreshold.liters': [
            { code: 'Test', message: 'Ngưỡng không hợp lệ.' },
          ],
        },
      },
      { status: 400, statusText: 'Bad Request' },
    );
    await update();
    expect(control('threshold').getAttribute('aria-invalid')).toBe('true');
    expect(page.querySelector('#fuel-editor-threshold-error')?.textContent).toContain(
      'Ngưỡng không hợp lệ.',
    );
    expect(changed).not.toHaveBeenCalled();
    fill('threshold', '16');
    expect(control('threshold').hasAttribute('aria-invalid')).toBe(false);
    click('Lưu nháp');
    const save = http.expectOne({ method: 'PUT', url: creation + '/22/draft' });
    expect(save.request.body).toMatchObject({
      version: 4,
      draftRevisionId: 8,
      changes: { tanks: [{ minimumPumpThreshold: { mode: 'height', heightCm: 16 } }] },
    });
    save.flush(envelope(mutation));
    await update();
    expect(changed).toHaveBeenCalledWith('Lưu bản nháp thành công.');
  });

  it('handles offline 200 results and maps workbook validation metadata to the upload field', async () => {
    await open();
    select('sensor');
    click('Kiểm tra kết nối');
    http.expectOne(stations + '/sensors/igas/check').flush(
      envelope({
        ...reading,
        isConnected: false,
        lastHeightCm: null,
        status: 'offline',
        messageCode: 'sensorNotReachable',
      }),
    );
    await update();
    expect(page.textContent).toContain('Mất kết nối');
    expect(sensorCheckButton().textContent?.trim()).toBe('Thử lại');
    click('Tạo mới');
    http.expectNone(creation + '/submissions');

    upload('bad.csv');
    await update();
    expect(page.querySelector('#fuel-editor-barem-error')?.textContent).toContain(
      'định dạng .xlsx',
    );
    http.expectNone(stations + '/barem/upload');
    upload('bad.xlsx');
    http.expectOne(stations + '/barem/upload').flush(
      {
        isSuccess: false,
        errorCode: 'Validation.Failed',
        fieldErrors: {
          baremFile: [
            {
              code: 'InternalFuelStationRequest.BaremValueNegative',
              metadata: { rowNumber: 7, value: -120 },
            },
          ],
        },
      },
      { status: 400, statusText: 'Bad Request' },
    );
    await update();
    expect(page.querySelector('#fuel-editor-barem-error')?.textContent).toContain(
      'hàng 7 không hợp lệ: -120',
    );
  });

  it('retries a failed check for the selected sensor and resets its outcome on selection changes', async () => {
    await open();
    const checkUrl = stations + '/sensors/igas/check';
    click('Tạo mới');
    select('sensor');
    expect(control('sensor-error').textContent).toContain('Kiểm tra kết nối sensor và lấy số đo.');

    click('Kiểm tra kết nối');
    await update();
    expect(sensorCheckButton().textContent?.trim()).toBe('Đang kiểm tra…');
    expect(sensorCheckButton().disabled).toBe(true);
    expect(control<HTMLButtonElement>('sensor').disabled).toBe(true);
    const failedCheck = http.expectOne(checkUrl);
    failedCheck.flush(
      { isSuccess: false, errorCode: 'IgasSensor.NotFound' },
      { status: 404, statusText: 'Not Found' },
    );
    await update();
    expect(control('sensor-error').textContent).toContain('Không tìm thấy sensor Igas');
    expect(sensorCheckButton().textContent?.trim()).toBe('Thử lại');
    expect(sensorCheckButton().disabled).toBe(false);

    click('Thử lại');
    const retry = http.expectOne(checkUrl);
    expect(retry.request.body).toEqual({ vendor: 'igas', sensorExternalId: sensorKey });
    retry.flush(envelope({ ...reading, lastHeightCm: null, messageCode: 'sensorReadingMissing' }));
    await update();
    expect(page.textContent).toContain('Sensor đã kết nối nhưng chưa gửi số đo nào.');
    expect(sensorCheckButton().textContent?.trim()).toBe('Thử lại');

    select('sensor', 2);
    expect(page.textContent).not.toContain('Sensor đã kết nối nhưng chưa gửi số đo nào.');
    expect(sensorCheckButton().textContent?.trim()).toBe('Kiểm tra kết nối');
    click('Kiểm tra kết nối');
    const otherCheck = http.expectOne(checkUrl);
    expect(otherCheck.request.body).toEqual({ vendor: 'igas', sensorExternalId: otherSensorKey });
    otherCheck.flush(
      envelope({ ...reading, sensorExternalId: otherSensorKey, isConnected: false }),
    );
    await update();
    expect(sensorCheckButton().textContent?.trim()).toBe('Thử lại');

    select('sensor', 0);
    expect(sensorCheckButton().disabled).toBe(true);
    expect(sensorCheckButton().textContent?.trim()).toBe('Kiểm tra kết nối');
    select('sensor');
    expect(sensorCheckButton().textContent?.trim()).toBe('Kiểm tra kết nối');
  });
});
