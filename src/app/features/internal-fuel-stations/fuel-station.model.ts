export type FuelTab = 'official' | 'requests';
export type StationStatus = 'inactive' | 'active';
export type RequestStatus = 'draft' | 'pendingApproval' | 'confirmed' | 'rejected' | 'revoked';
export type RequestAction = 'update' | 'submit' | 'delete' | 'revoke' | 'approve' | 'reject';
export type BulkAction = 'approve' | 'reject';
export type FuelActor = 'admin' | 'creator' | 'approver' | 'viewer';
export type FuelPanel =
  | { kind: 'create' }
  | { kind: 'edit'; id: number; submit?: boolean }
  | { kind: 'official'; id: number }
  | { kind: 'request'; id: number; action?: 'approve' | 'reject' | 'revoke' | 'delete' };

export interface Representative {
  employeeId: number;
  employeeCode: string;
  fullName: string;
  positionTitle: string;
  avatarUrl?: string | null;
}

export interface FuelLookups {
  branchCode: string;
  actor: { id: number; name: string };
  permissions: { view: boolean; create: boolean; approve: boolean };
  representatives: Representative[];
  sensorMode: 'local';
}

export interface FuelFilters {
  search?: string;
  status?: StationStatus | RequestStatus;
  representativeId?: number;
  address?: string;
  currentFuelLiters?: number;
  totalCapacityLiters?: number;
  minimumPumpThresholdLiters?: number;
  poTriggerLiters?: number;
  createdById?: number;
  createdFrom?: string;
  createdTo?: string;
}

export interface StationRow {
  id: number;
  code: string;
  name: string;
  status: StationStatus;
  address: string;
  representativeId: number;
  representativeName: string;
  representativeCode: string;
  imageUrl: string | null;
  currentFuelLiters: number | null;
  totalCapacityLiters: number | null;
  minimumPumpThresholdLiters: number | null;
  poTriggerLiters: number | null;
  createdAtUtc: string;
}

export interface RequestRow {
  id: number;
  code: string;
  name: string | null;
  status: RequestStatus;
  version: number;
  createdById: number;
  createdByDisplayName: string;
  createdByUsername?: string | null;
  createdAtUtc: string;
  updatedAtUtc: string;
  availableActions: RequestAction[];
}

export interface FuelPage<T> {
  items: T[];
  totalCount: number;
  page: number;
  pageSize: number;
}

export interface RequestPage extends FuelPage<RequestRow> {
  pendingCount: number;
}

export interface SensorOption {
  sensorExternalId: string;
  code: string;
  name: string;
}

export interface SensorReading {
  sensorExternalId: string;
  externalSensorKey?: string;
  code?: string | null;
  name?: string | null;
  isConnected: boolean;
  status: string;
  lastReadingAtUtc: string | null;
  responseTimeMs: number | null;
  lastHeightCm: number | null;
  lastVolumeLiters: number | null;
  messageCode: string | null;
  message: string | null;
}

export interface BaremPoint {
  sortOrder: number;
  heightCm: number;
  volumeLiters: number;
}

export interface BaremCurve {
  pointCount: number;
  minHeightCm: number;
  maxHeightCm: number;
  minVolumeLiters: number;
  maxVolumeLiters: number;
  points: BaremPoint[];
  originalFileName: string;
  currentVolume?: { currentHeightCm: number; currentVolumeLiters: number } | null;
}

export interface PoConfig {
  averageDailyDispensingLiters: number | null;
  supplierLeadTimeDays: number | null;
  minimumStockLiters: number | null;
}

export interface PumpThreshold {
  mode: 'liters' | 'height';
  liters?: number | null;
  heightCm?: number | null;
}

export interface StationProfile {
  name: string | null;
  location: { address: { addressLine1?: string | null; fullAddress?: string | null } } | null;
  representative: Representative | null;
  note: string | null;
  imageFileId: number | null;
  imageUrl: string | null;
  poTriggerConfig: (PoConfig & { triggerLiters: number | null }) | null;
  totalCapacityLiters: number | null;
  currentVolumeLiters: number | null;
  tanks: {
    id: number;
    capacityLiters: number | null;
    currentVolumeLiters: number | null;
    sensor: SensorReading | null;
    barem: { sourceFileDocumentId: number; sourceFileName: string; pointCount: number } | null;
    minimumPumpThreshold: PumpThreshold | null;
  }[];
}

export interface StationDetail extends StationProfile {
  id: number;
  code: string;
  status: StationStatus;
}

export interface RequestDetail extends StationProfile {
  id: number;
  code: string | null;
  requestCode: string;
  status: RequestStatus;
  version: number;
  draftRevisionId: number | null;
  reason: string | null;
  availableActions: RequestAction[];
  createdById: number;
  createdByDisplayName: string;
  createdAtUtc: string;
  updatedAtUtc: string;
}

export interface RequestMutation {
  id: number;
  version: number;
  draftRevisionId: number | null;
  revision: {
    id: number;
    no: number;
    revisionHash: string;
    submittedAtUtc: string;
  } | null;
  workflow: { state: string; availableActions: RequestAction[] };
  officialStationId: number | null;
}

export interface ProfileInput {
  name: string | null;
  location: { address: { fullAddress: string } } | null;
  representativeEmployeeId: number | null;
  note: string | null;
  imageFileId: number | null;
  poTriggerConfig: PoConfig;
  tanks: [
    {
      operation: 'added';
      capacityLiters: number | null;
      sensor: { vendor: 'igas'; externalSensorKey: string } | null;
      baremFileId: number | null;
      minimumPumpThreshold: PumpThreshold | null;
    },
  ];
}

export interface BulkResult {
  totalCount: number;
  succeededCount: number;
  skippedCount: number;
  skipped: { id: number; code: string | null; status: RequestStatus | null; errorCode: string }[];
}

export interface HistoryEvent {
  action: string;
  status: RequestStatus;
  actorName: string;
  reason: string | null;
  occurredAtUtc: string;
}

export const STATION_LABELS: Record<StationStatus, string> = {
  inactive: 'Chưa hoạt động',
  active: 'Đang hoạt động',
};

export const REQUEST_LABELS: Record<RequestStatus, string> = {
  draft: 'Bản nháp',
  pendingApproval: 'Chờ phê duyệt',
  confirmed: 'Đã phê duyệt',
  rejected: 'Đã từ chối',
  revoked: 'Đã thu hồi',
};

export const ACTION_LABELS: Record<RequestAction, string> = {
  update: 'Chỉnh sửa',
  submit: 'Gửi phê duyệt',
  delete: 'Xoá',
  revoke: 'Thu hồi',
  approve: 'Phê duyệt',
  reject: 'Từ chối',
};

const numberFormat = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 });
const dateFormat = new Intl.DateTimeFormat('en-GB', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

export function liters(value: number | null | undefined): string {
  return value == null ? '—' : numberFormat.format(value) + ' L';
}

export function localDate(value: string | null | undefined): string {
  return value && Number.isFinite(Date.parse(value))
    ? dateFormat.format(new Date(value)).replace(',', '')
    : '—';
}

export function initials(name: string | null | undefined): string {
  return (
    name
      ?.trim()
      .split(/\s+/)
      .slice(-2)
      .map((part) => part[0])
      .join('')
      .toUpperCase() || '—'
  );
}

export function percentage(
  value: number | null | undefined,
  capacity: number | null | undefined,
): number {
  return capacity && value != null ? Math.max(0, Math.min(100, (value / capacity) * 100)) : 0;
}

export function interpolateVolume(points: readonly BaremPoint[], height: number): number | null {
  const first = points[0];
  if (!first || height < first.heightCm) return null;
  if (height === first.heightCm) return first.volumeLiters;

  const upper = points.findIndex((point) => point.heightCm >= height);
  if (upper < 1) return null;

  const lowerPoint = points[upper - 1];
  const upperPoint = points[upper];
  const ratio = (height - lowerPoint.heightCm) / (upperPoint.heightCm - lowerPoint.heightCm);
  return lowerPoint.volumeLiters + ratio * (upperPoint.volumeLiters - lowerPoint.volumeLiters);
}
