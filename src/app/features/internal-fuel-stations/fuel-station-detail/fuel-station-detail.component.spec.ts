import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { FuelStationApi } from '../fuel-station-api.service';
import {
  FuelDetailEdit,
  FuelDetailTarget,
  FuelStationDetailComponent,
} from './fuel-station-detail.component';
import { HistoryEvent, RequestDetail, StationDetail } from '../fuel-station.model';

const base = '/api/fuel-management/v1';
const stations = base + '/internal-fuel-stations';
const requests = base + '/internal-fuel-station-requests';
const creation = base + '/internal-fuel-station-creation-requests';
const stamp = '2026-10-10T07:00:00Z';

const profile = {
  name: 'Cây dầu Hà Đông',
  location: { address: { fullAddress: 'Km10, Nguyễn Trãi, Hà Đông, Hà Nội' } },
  representative: {
    employeeId: 1,
    employeeCode: 'ANH02',
    fullName: 'Nguyễn Thị Ngọc Ánh',
    positionTitle: 'Điều hành',
  },
  note: 'Ghi chú nội bộ',
  imageFileId: null,
  imageUrl: null,
  poTriggerConfig: {
    averageDailyDispensingLiters: 100,
    supplierLeadTimeDays: 3,
    minimumStockLiters: 1200,
    triggerLiters: 1500,
  },
  totalCapacityLiters: 5000,
  currentVolumeLiters: 2100,
  tanks: [
    {
      id: 1,
      capacityLiters: 5000,
      currentVolumeLiters: 2100,
      sensor: {
        sensorExternalId: 'IGAS-DEMO-001',
        name: 'Igas Hà Đông',
        isConnected: true,
        status: 'online',
        lastReadingAtUtc: stamp,
        responseTimeMs: 20,
        lastHeightCm: 40,
        lastVolumeLiters: 2100,
        messageCode: null,
        message: null,
      },
      barem: { sourceFileDocumentId: 9, sourceFileName: 'barem.xlsx', pointCount: 12 },
      minimumPumpThreshold: { mode: 'liters' as const, liters: 500, heightCm: null },
    },
  ],
};

const pending: RequestDetail = {
  ...profile,
  id: 21,
  code: null,
  requestCode: 'YC-CD-21',
  status: 'pendingApproval',
  version: 3,
  draftRevisionId: null,
  reason: null,
  availableActions: ['revoke', 'approve', 'reject'],
  createdById: 1,
  createdByDisplayName: 'Người lập',
  createdAtUtc: stamp,
  updatedAtUtc: stamp,
};

const official: StationDetail = { ...profile, id: 5, code: 'CD-DEMO-05', status: 'inactive' };

describe('FuelStationDetailComponent', () => {
  let fixture: ComponentFixture<FuelStationDetailComponent>;
  let http: HttpTestingController;
  let host: HTMLElement;
  let messages: string[];
  let edits: FuelDetailEdit[];

  async function render(target: FuelDetailTarget, data: RequestDetail | StationDetail) {
    await TestBed.configureTestingModule({
      imports: [FuelStationDetailComponent],
      providers: [FuelStationApi, provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(FuelStationDetailComponent);
    host = fixture.nativeElement;
    messages = [];
    edits = [];
    fixture.componentInstance.changed.subscribe((message) => messages.push(message));
    fixture.componentInstance.edit.subscribe((edit) => edits.push(edit));
    fixture.componentRef.setInput('target', target);
    fixture.detectChanges();
    const path = target.kind === 'official' ? stations : requests;
    http.expectOne(path + '/' + target.id).flush({ isSuccess: true, data });
    await settle();
  }

  async function settle(): Promise<void> {
    await fixture.whenStable();
    fixture.detectChanges();
  }

  function buttons(scope: ParentNode = host): HTMLButtonElement[] {
    return Array.from(scope.querySelectorAll('button'));
  }

  function button(text: string, scope: ParentNode = host): HTMLButtonElement {
    const match = buttons(scope).find((element) => element.textContent?.trim() === text);
    expect(match, text).toBeDefined();
    return match!;
  }

  function confirmDialog(): HTMLDialogElement {
    return host.querySelector<HTMLDialogElement>('dialog.detail-confirm')!;
  }

  const originalShowModal = Object.getOwnPropertyDescriptor(
    HTMLDialogElement.prototype,
    'showModal',
  );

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

  it('renders the request profile and only the server-provided footer actions', async () => {
    await render(
      { kind: 'request', id: 21 },
      { ...pending, availableActions: ['approve', 'reject'] },
    );
    expect(host.querySelector('h2')?.textContent).toContain('Cây dầu Hà Đông');
    expect(host.querySelector('.detail-code')?.textContent).toBe('#YC-CD-21');
    expect(host.querySelector('.detail-status')?.textContent).toContain('Chờ phê duyệt');
    expect(host.querySelector('.detail-type')?.textContent).toContain('Nội bộ');
    expect(host.querySelector('dialog.fuel-detail')?.hasAttribute('open')).toBe(true);
    const meters = Array.from(host.querySelectorAll('.meter-value')).map((value) =>
      value.textContent?.replace(/\s+/g, ' ').trim(),
    );
    expect(meters).toEqual(['5,000 L 100%', '1,500 L 30%', '500 L 10%', '2,100 L 42%']);
    expect(host.querySelectorAll('.meter-track')).toHaveLength(3);
    expect(host.querySelector('.file-format')?.textContent).toBe('XLSX');
    expect(host.textContent).toContain('barem.xlsx');
    expect(host.textContent).toContain('Đã kết nối');
    const footer = buttons(host.querySelector('.detail-footer')!).map((b) => b.textContent?.trim());
    expect(footer).toEqual(['Từ chối', 'Phê duyệt']);
    expect(button('Từ chối').classList.contains('border-border')).toBe(true);
    expect(host.querySelector('.detail-menu')).toBeNull();
  });

  it('shows the request code until approval assigns the official code', async () => {
    await render(
      { kind: 'request', id: 21 },
      { ...pending, status: 'draft', availableActions: ['update', 'submit', 'delete'] },
    );
    const code = () => host.querySelector('.detail-code')?.textContent;
    expect(code()).toBe('#YC-CD-21');

    fixture.componentRef.setInput('target', { kind: 'request', id: 22 });
    await settle();
    http
      .expectOne(requests + '/22')
      .flush({ isSuccess: true, data: { ...pending, id: 22, requestCode: 'YC-CD-22' } });
    await settle();
    expect(code()).toBe('#YC-CD-22');

    fixture.componentRef.setInput('target', { kind: 'request', id: 23 });
    await settle();
    http.expectOne(requests + '/23').flush({
      isSuccess: true,
      data: {
        ...pending,
        id: 23,
        requestCode: 'YC-CD-23',
        code: 'CD-DEMO-01',
        status: 'confirmed',
        availableActions: [],
      },
    });
    await settle();
    expect(code()).toBe('#CD-DEMO-01');
    expect(host.textContent).not.toContain('N/A');
  });

  it('approves with the current version and emits a success message', async () => {
    await render({ kind: 'request', id: 21 }, pending);
    button('Phê duyệt').click();
    await settle();
    expect(confirmDialog().textContent).toContain('Phê duyệt yêu cầu');
    button('Phê duyệt', confirmDialog()).click();
    const call = http.expectOne(requests + '/21/approve');
    expect(call.request.body).toEqual({ version: 3, reason: undefined });
    expect(call.request.headers.get('X-Fuel-Actor')).toBe('admin');
    call.flush({ isSuccess: true, data: { id: 21, version: 4 } });
    await settle();
    expect(messages).toEqual(['Đã phê duyệt thành công.']);
  });

  it('requires a rejection reason before calling the API', async () => {
    await render({ kind: 'request', id: 21 }, pending);
    button('Từ chối').click();
    await settle();
    button('Từ chối', confirmDialog()).click();
    await settle();
    expect(confirmDialog().textContent).toContain('Vui lòng nhập lý do từ chối.');
    http.expectNone(requests + '/21/reject');
    const reason = confirmDialog().querySelector('textarea')!;
    reason.value = '  Thiếu barem  ';
    reason.dispatchEvent(new Event('input'));
    await settle();
    button('Từ chối', confirmDialog()).click();
    const call = http.expectOne(requests + '/21/reject');
    expect(call.request.body).toEqual({ version: 3, reason: 'Thiếu barem' });
    call.flush({ isSuccess: true, data: { id: 21 } });
    await settle();
    expect(messages).toEqual(['Đã từ chối thành công.']);
  });

  it('revokes through the creation route and recovers from a version conflict', async () => {
    await render({ kind: 'request', id: 21 }, pending);
    button('Thu hồi').click();
    await settle();
    button('Thu hồi', confirmDialog()).click();
    http
      .expectOne(creation + '/21/revoke')
      .flush(
        { isSuccess: false, errorCode: 'InternalFuelStationRequest.VersionConflict' },
        { status: 409, statusText: 'Conflict' },
      );
    await settle();
    expect(confirmDialog().textContent).toContain('Yêu cầu đã thay đổi');
    expect(messages).toEqual([]);
    button('Tải lại', confirmDialog()).click();
    await settle();
    http.expectOne(requests + '/21').flush({
      isSuccess: true,
      data: { ...pending, status: 'revoked', availableActions: ['update', 'submit', 'delete'] },
    });
    await settle();
    expect(confirmDialog()).toBeNull();
    expect(host.textContent).toContain('Đã thu hồi');
    expect(
      buttons(host.querySelector('.detail-footer')!).map((b) => b.textContent?.trim()),
    ).toEqual(['Chỉnh sửa', 'Gửi phê duyệt']);
    button('Gửi phê duyệt').click();
    expect(edits).toEqual([{ kind: 'edit', id: 21, submit: true }]);
  });

  it('opens the confirmation for an action intent and shows a notice when it is not allowed', async () => {
    await render({ kind: 'request', id: 21, action: 'reject' }, pending);
    expect(confirmDialog().textContent).toContain('Từ chối yêu cầu');
    fixture.componentRef.setInput('target', { kind: 'request', id: 22, action: 'approve' });
    await settle();
    http
      .expectOne(requests + '/22')
      .flush({ isSuccess: true, data: { ...pending, id: 22, availableActions: ['revoke'] } });
    await settle();
    expect(host.textContent).toContain('Yêu cầu không còn ở trạng thái cho phép thao tác này.');
  });

  it('dismisses the more menu with Escape and hands edit to the editor', async () => {
    await render(
      { kind: 'request', id: 21 },
      { ...pending, status: 'draft', availableActions: ['update', 'submit'] },
    );
    const trigger = host.querySelector<HTMLButtonElement>('[aria-label="Hành động khác"]')!;
    const group = trigger.closest('.detail-tool-group')!;
    expect(group.querySelector('[aria-label="Lịch sử hoạt động"]')).not.toBeNull();
    expect(group.querySelector('[aria-label="Đóng"]')).toBeNull();

    trigger.focus();
    trigger.click();
    await settle();
    const menu = host.querySelector('[role="menu"]')!;
    const editItem = button('Chỉnh sửa', menu);
    expect(buttons(menu)).toEqual([editItem]);
    expect(editItem.tabIndex).toBe(-1);
    expect(trigger.tabIndex).toBe(-1);
    expect(document.activeElement).toBe(editItem);
    const escape = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
    editItem.dispatchEvent(escape);
    await settle();
    expect(escape.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(trigger);
    expect(trigger.tabIndex).toBe(0);
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(host.querySelector('[role="menu"]')).toBeNull();
    expect(host.querySelector('dialog.fuel-detail')?.hasAttribute('open')).toBe(true);

    trigger.click();
    await settle();
    button('Chỉnh sửa', host.querySelector('[role="menu"]')!).click();
    await settle();
    expect(edits).toEqual([{ kind: 'edit', id: 21, submit: undefined }]);
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
  });

  it('deletes from the more menu with a confirmation', async () => {
    await render(
      { kind: 'request', id: 21 },
      {
        ...pending,
        status: 'rejected',
        reason: 'Sai địa chỉ',
        availableActions: ['update', 'submit', 'delete'],
      },
    );
    expect(host.textContent).toContain('Lý do từ chối');
    expect(host.textContent).toContain('Sai địa chỉ');
    const trigger = host.querySelector<HTMLButtonElement>('[aria-label="Hành động khác"]')!;
    trigger.click();
    await settle();
    expect(
      buttons(host.querySelector('[role="menu"]')!).map((item) => item.textContent?.trim()),
    ).toEqual(['Chỉnh sửa', 'Xoá']);
    button('Xoá').click();
    await settle();
    expect(confirmDialog().textContent).toContain('không thể khôi phục');
    expect(button('Hủy', confirmDialog()).hasAttribute('autofocus')).toBe(true);
    expect(document.activeElement).toBe(trigger);
    button('Xoá', confirmDialog()).click();
    const call = http.expectOne(creation + '/21');
    expect(call.request.method).toBe('DELETE');
    call.flush({ isSuccess: true, data: { id: 21 } });
    await settle();
    expect(messages).toEqual(['Đã xoá thành công.']);
  });

  it('shows an official station read-only with a disconnected sensor banner', async () => {
    const offline = {
      ...official,
      sourceRequestId: 21,
      tanks: [
        { ...official.tanks[0], sensor: { ...official.tanks[0].sensor!, isConnected: false } },
      ],
    };
    await render({ kind: 'official', id: 5 }, offline);
    expect(host.querySelector('.detail-code')?.textContent).toBe('#CD-DEMO-05');
    expect(host.textContent).toContain('Chưa hoạt động');
    expect(host.querySelector('.detail-footer')).toBeNull();
    expect(host.querySelector('.detail-menu')).toBeNull();
    expect(host.textContent).toContain('Mất kết nối. Liên hệ');

    host.querySelector<HTMLButtonElement>('[aria-label="Lịch sử hoạt động"]')!.click();
    await settle();
    const history: HistoryEvent[] = [
      {
        action: 'approve',
        status: 'confirmed',
        actorName: 'Duyệt viên',
        reason: null,
        occurredAtUtc: stamp,
      },
      {
        action: 'submit',
        status: 'pendingApproval',
        actorName: 'Người lập',
        reason: null,
        occurredAtUtc: stamp,
      },
    ];
    http.expectOne(requests + '/21/activity-history').flush({ isSuccess: true, data: history });
    await settle();
    const items = Array.from(host.querySelectorAll('.history-list li')).map(
      (li) => li.querySelector('strong')?.textContent,
    );
    expect(items).toEqual(['Phê duyệt', 'Gửi phê duyệt']);
  });

  it('shows a load error with retry', async () => {
    await TestBed.configureTestingModule({
      imports: [FuelStationDetailComponent],
      providers: [FuelStationApi, provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(FuelStationDetailComponent);
    host = fixture.nativeElement;
    fixture.componentRef.setInput('target', { kind: 'official', id: 5 });
    fixture.detectChanges();
    http
      .expectOne(stations + '/5')
      .flush(
        { isSuccess: false, errorCode: 'AuthZ.PermissionMissing' },
        { status: 403, statusText: 'Forbidden' },
      );
    await settle();
    expect(host.textContent).toContain('Bạn không có quyền thực hiện thao tác này.');
    button('Thử lại').click();
    await settle();
    http.expectOne(stations + '/5').flush({ isSuccess: true, data: official });
    await settle();
    expect(host.textContent).toContain('CD-DEMO-05');
  });
});
