import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { afterEach, describe, expect, it } from 'vitest';
import { FuelStationListComponent } from './fuel-station-list.component';
import { fuelMessage } from './fuel-station-errors';
import { RequestRow } from './fuel-station.model';

globalThis.ResizeObserver ??= class {
  observe(): void {}
  unobserve(): void {}
  disconnect(): void {}
} as unknown as typeof ResizeObserver;
Element.prototype.scrollIntoView ??= function (): void {};

const base = '/api/fuel-management/v1';
const stations = base + '/internal-fuel-stations';
const requests = base + '/internal-fuel-station-requests';
const pending: RequestRow = {
  id: 21,
  code: 'YC-21',
  name: 'Cây dầu Hà Đông',
  status: 'pendingApproval',
  version: 2,
  createdById: 2,
  createdByDisplayName: 'Người lập yêu cầu',
  createdAtUtc: '2026-10-10T07:00:00Z',
  updatedAtUtc: '2026-10-10T07:00:00Z',
  availableActions: ['approve', 'reject'],
};
const draft: RequestRow = {
  ...pending,
  id: 22,
  code: 'YC-22',
  status: 'draft',
  availableActions: [],
};
const requestPage = {
  items: [pending, draft],
  totalCount: 2,
  page: 1,
  pageSize: 50,
  pendingCount: 1,
};

describe('FuelStationListComponent', () => {
  let fixture: ComponentFixture<FuelStationListComponent>;
  let http: HttpTestingController;
  let page: HTMLElement;

  function click(text: string): void {
    const button = Array.from(page.querySelectorAll('button')).find((element) =>
      element.textContent?.trim().startsWith(text),
    );
    expect(button, text).toBeDefined();
    button!.click();
    fixture.detectChanges();
  }

  async function load(actor: 'admin' | 'viewer' = 'admin'): Promise<void> {
    await TestBed.configureTestingModule({
      imports: [FuelStationListComponent],
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { queryParamMap: convertToParamMap({ actor }) } },
        },
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(FuelStationListComponent);
    page = fixture.nativeElement;
    fixture.detectChanges();
    const request = http.expectOne(stations + '/lookups');
    expect(request.request.headers.get('X-Fuel-Actor')).toBe(actor);
    request.flush({
      isSuccess: true,
      data: {
        branchCode: 'DEMO',
        actor: { id: 1, name: 'Người dùng' },
        permissions: { view: true, create: actor === 'admin', approve: actor === 'admin' },
        representatives: [],
        sensorMode: 'local',
      },
    });
    await fixture.whenStable();
    fixture.detectChanges();
    http
      .expectOne((request) => request.url === stations && request.params.get('pageSize') === '50')
      .flush({ isSuccess: true, data: { items: [], totalCount: 0, page: 1, pageSize: 50 } });
    if (actor === 'admin') {
      http
        .expectOne((request) => request.url === requests && request.params.get('pageSize') === '1')
        .flush({ isSuccess: true, data: { ...requestPage, items: [] } });
    }
    await fixture.whenStable();
    fixture.detectChanges();
  }

  async function openRequests(items = requestPage.items): Promise<void> {
    click('Chờ duyệt');
    http
      .expectOne((request) => request.url === requests && request.params.get('pageSize') === '50')
      .flush({ isSuccess: true, data: { ...requestPage, items } });
    await fixture.whenStable();
    fixture.detectChanges();
  }

  afterEach(() => http?.verify());

  it('starts on the read-only official list and omits the request tab for viewers', async () => {
    await load('viewer');
    expect(page.querySelector('[aria-pressed="true"]')?.textContent).toContain('Chính thức');
    expect(page.textContent).toContain('Không có cây dầu phù hợp');
    expect(page.textContent).not.toContain('Chờ duyệt');
    expect(page.textContent).not.toContain('Tạo mới');
  });

  it('resets both table scroll axes only when switching tabs', async () => {
    await load();
    const table = page.querySelector<HTMLElement>('.fuel-table-scroll')!;
    table.scrollLeft = 150;
    table.scrollTop = 200;
    click('Chính thức');
    expect([table.scrollLeft, table.scrollTop]).toEqual([150, 200]);

    await openRequests();
    expect([table.scrollLeft, table.scrollTop]).toEqual([0, 0]);
  });

  it('renders the creator username when provided and groups permitted row actions', async () => {
    await load();
    await openRequests([
      {
        ...pending,
        createdByUsername: 'creator',
        availableActions: ['approve', 'revoke', 'reject'],
      },
      { ...draft, availableActions: ['update', 'submit', 'delete'] },
    ]);
    const [pendingRow, draftRow] = page.querySelectorAll('.record-row');
    expect(pendingRow.querySelector('.person-cell small')?.textContent).toBe('creator');
    expect(draftRow.querySelector('.person-cell')?.textContent).toContain(
      draft.createdByDisplayName,
    );
    expect(draftRow.querySelector('.person-cell small')).toBeNull();

    function actionLabels(row: Element): (string | null)[] {
      return [...row.querySelectorAll('.row-actions button')].map((button) =>
        button.getAttribute('aria-label'),
      );
    }
    expect(actionLabels(pendingRow)).toEqual([
      'Từ chối',
      'Phê duyệt',
      'Thao tác khác cho yêu cầu YC-21',
    ]);
    expect(actionLabels(draftRow)).toEqual(['Chỉnh sửa', 'Thao tác khác cho yêu cầu YC-22']);
  });

  it('limits bulk selection to eligible requests and submits all filtered pages to the API', async () => {
    await load();
    await openRequests();
    expect(
      page.querySelector<HTMLButtonElement>(
        'button[role="checkbox"][aria-label="Chọn yêu cầu YC-22"]',
      )?.disabled,
    ).toBe(true);
    const head = page.querySelector<HTMLButtonElement>(
      'button[role="checkbox"][aria-label="Chọn tất cả yêu cầu đủ điều kiện"]',
    )!;
    head.click();
    const count = http.expectOne(
      (request) => request.url === requests && request.params.get('status') === 'pendingApproval',
    );
    count.flush({ isSuccess: true, data: { ...requestPage, items: [pending], totalCount: 3 } });
    await fixture.whenStable();
    fixture.detectChanges();
    expect(page.textContent).toContain('Đã chọn 3 yêu cầu');
    page
      .querySelector<HTMLButtonElement>('button[role="checkbox"][aria-label="Chọn yêu cầu YC-21"]')!
      .click();
    fixture.detectChanges();
    expect(page.textContent).toContain('Đã chọn 2 yêu cầu');

    click('Phê duyệt hàng loạt');
    await fixture.whenStable();
    const confirm = page.querySelector<HTMLDialogElement>('dialog')!;
    const approve = Array.from(confirm.querySelectorAll('button')).find(
      (button) => button.textContent?.trim() === 'Phê duyệt',
    )!;
    approve.click();
    const bulk = http.expectOne(requests + '/bulk-actions');
    expect(bulk.request.body).toEqual({
      action: 'approve',
      allMatching: true,
      filters: {},
      excludedIds: [21],
      reason: undefined,
    });
    bulk.flush({
      isSuccess: true,
      data: {
        totalCount: 2,
        succeededCount: 1,
        skippedCount: 1,
        skipped: [
          {
            id: 23,
            code: 'YC-23',
            status: 'confirmed',
            errorCode: 'InternalFuelStationRequest.InvalidTransition',
          },
        ],
      },
    });
    await fixture.whenStable();
    fixture.detectChanges();
    http
      .match((request) => request.url === requests)
      .forEach((request) =>
        request.flush({
          isSuccess: true,
          data: { ...requestPage, items: [], totalCount: 0, pendingCount: 0 },
        }),
      );
    await fixture.whenStable();
    fixture.detectChanges();
    expect(page.textContent).toContain('Kết quả xử lý hàng loạt');
    expect(page.textContent).toContain('YC-23');
    expect(page.textContent).not.toContain('Đã chọn 2 yêu cầu');
  });

  it('forwards selected filters to the export endpoint', async () => {
    await load();
    const status = page.querySelector<HTMLButtonElement>(
      'button[role="combobox"][aria-label="Trạng thái cây dầu"]',
    )!;
    status.click();
    fixture.detectChanges();
    const listbox = document.getElementById(status.getAttribute('aria-controls')!)!;
    [...listbox.querySelectorAll<HTMLElement>('[role="option"]')]
      .find((option) => option.textContent?.trim() === 'Đang hoạt động')!
      .click();
    fixture.detectChanges();
    expect(status.textContent?.trim()).toBe('Đang hoạt động');
    http
      .expectOne((request) => request.url === stations && request.params.get('status') === 'active')
      .flush({ isSuccess: true, data: { items: [], totalCount: 0, page: 1, pageSize: 50 } });
    click('Export');
    const exportRequest = http.expectOne(stations + '/exports');
    expect(exportRequest.request.method).toBe('POST');
    expect(exportRequest.request.body).toEqual({ status: 'active' });
    expect(exportRequest.request.responseType).toBe('blob');
    exportRequest.flush(new Blob(['{}'], { type: 'application/json' }), {
      status: 503,
      statusText: 'Unavailable',
    });
    await fixture.whenStable();
  });
});

describe('fuel error messages', () => {
  it('uses the documented Barem row metadata and retains an unknown server message', () => {
    expect(
      fuelMessage('InternalFuelStationRequest.BaremValueNegative', null, {
        rowNumber: 7,
        value: -120,
      }),
    ).toContain('hàng 7 không hợp lệ: -120');
    expect(fuelMessage('Some.NewError', 'Server explanation')).toBe('Server explanation');
  });
});
