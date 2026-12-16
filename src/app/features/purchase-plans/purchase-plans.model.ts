/** Kiểu dữ liệu theo hợp đồng API Mua dầu (thiết kế §8). Thời điểm là ISO UTC, tiền và số lít là số nguyên. */
export type IsoInstant = string;
export type IsoDate = string;

export type RequestStatus = 'draft' | 'pendingApproval' | 'approved' | 'rejected' | 'recalled';
export type PlanStatus = 'approved' | 'cancelled';
export type OrderStatus = 'awaitingDelivery' | 'completed' | 'cancelled';
export type AnyStatus = RequestStatus | PlanStatus | OrderStatus;
export type RequestAction = 'edit' | 'delete' | 'recall' | 'approve' | 'reject';
export type ListKind = 'requests' | 'plans' | 'orders';

export interface ActorRef {
  id: number;
  username: string;
  fullName: string;
}

export interface EmployeeRef {
  id: number;
  code: string;
  fullName: string;
}

export interface SupplierRef {
  id: number;
  code: string;
  name: string;
  companyName: string;
  paymentMethod: 'postpaid' | 'prepaid';
  paymentMethodLabel: string;
  address: string;
  phone: string;
  email: string;
  leadTimeDays: number;
}

export interface SupplierBrief {
  id: number;
  code: string;
  name: string;
  companyName: string;
}

export interface Link {
  id: number;
  code: string;
  status: string;
}

export interface Permissions {
  view: boolean;
  create: boolean;
  approve: boolean;
  cancelOrder: boolean;
}

export interface Lookups {
  branchCode: string;
  actor: { id: number; username: string; fullName: string; employeeId: number };
  permissions: Permissions;
  now: IsoInstant;
  today: IsoDate;
  fuelName: string | null;
  listedPricePerLiter: number | null;
  vatPercent: number;
  maxImportLiters: number;
}

export interface Line {
  id: number;
  position: number;
  supplier: SupplierRef | null;
  quantityLiters: number | null;
  discountAmount: number;
  discountPercent: number | null;
  grossAmount: number | null;
  netAmount: number | null;
  unitPriceAfterDiscount: number | null;
  vatAmount: number | null;
  totalAmount: number | null;
}

export interface RequestDetail {
  id: number;
  code: string | null;
  status: RequestStatus;
  version: number;
  fuelName: string;
  listedPricePerLiter: number;
  vatPercent: number;
  maxImportLiters: number;
  requiredAt: IsoInstant | null;
  responsible: EmployeeRef | null;
  note: string | null;
  lines: Line[];
  bestLineId: number | null;
  selectedLineId: number | null;
  rejectReason: string | null;
  createdBy: ActorRef;
  createdAt: IsoInstant;
  updatedAt: IsoInstant;
  submittedAt: IsoInstant | null;
  decidedBy: ActorRef | null;
  decidedAt: IsoInstant | null;
  availableActions: RequestAction[];
  plan: Link | null;
  order: Link | null;
}

export interface RequestRow {
  id: number;
  code: string | null;
  status: RequestStatus;
  version: number;
  suppliers: SupplierBrief[];
  quantityLiters: number | null;
  listedPricePerLiter: number;
  responsible: EmployeeRef | null;
  createdBy: ActorRef;
  createdAt: IsoInstant;
  updatedAt: IsoInstant;
  availableActions: RequestAction[];
}

export interface PlanRow {
  id: number;
  code: string;
  status: PlanStatus;
  listedPricePerLiter: number;
  supplier: SupplierBrief;
  quantityLiters: number;
  totalAmount: number;
  requiredAt: IsoInstant | null;
  createdAt: IsoInstant;
  responsible: EmployeeRef | null;
  orderId: number | null;
}

export interface PlanDetail {
  id: number;
  code: string;
  status: PlanStatus;
  request: Link;
  fuelName: string;
  listedPricePerLiter: number;
  vatPercent: number;
  maxImportLiters: number;
  lines: Line[];
  bestLineId: number | null;
  selectedLineId: number;
  supplier: SupplierRef;
  quantityLiters: number;
  discountAmount: number;
  grossAmount: number;
  netAmount: number;
  vatAmount: number;
  totalAmount: number;
  requiredAt: IsoInstant | null;
  responsible: EmployeeRef | null;
  note: string | null;
  createdBy: ActorRef;
  approvedBy: ActorRef;
  approvedAt: IsoInstant;
  cancelledAt: IsoInstant | null;
  order: Link | null;
}

export interface OrderRow {
  id: number;
  code: string;
  status: OrderStatus;
  version: number;
  supplier: SupplierBrief;
  quantityLiters: number;
  totalAmount: number;
  requiredAt: IsoInstant | null;
  orderedAt: IsoInstant;
  responsible: EmployeeRef | null;
  planId: number;
  planCode: string;
  availableActions: 'cancel'[];
}

export interface OrderDetail {
  id: number;
  code: string;
  status: OrderStatus;
  version: number;
  plan: Link;
  fuelName: string;
  quantityLiters: number;
  listedPricePerLiter: number;
  unitPriceAfterDiscount: number;
  discountAmount: number;
  grossAmount: number;
  netAmount: number;
  vatPercent: number;
  vatAmount: number;
  totalAmount: number;
  supplier: SupplierRef;
  responsible: EmployeeRef | null;
  orderedAt: IsoInstant;
  requiredAt: IsoInstant | null;
  note: string | null;
  cancelledBy: ActorRef | null;
  cancelledAt: IsoInstant | null;
  availableActions: 'cancel'[];
}

export interface Page<T> {
  items: T[];
  page: number;
  pageSize: number;
  totalCount: number;
  pendingCount?: number;
}

export interface ListFilter {
  search?: string | null;
  status?: string | null;
  responsibleId?: number | null;
  supplierId?: number | null;
  createdFrom?: IsoDate | null;
  createdTo?: IsoDate | null;
  totalMin?: number | null;
  totalMax?: number | null;
  requiredFrom?: IsoDate | null;
  requiredTo?: IsoDate | null;
  page?: number | null;
  pageSize?: number | null;
}

export interface LineInput {
  supplierId: number | null;
  quantityLiters: number | null;
  discountAmount: number | null;
}

export interface RequestInput {
  action: 'draft' | 'submit';
  responsibleId: number | null;
  note: string | null;
  lines: LineInput[];
  version?: number;
}

export interface Mutation {
  id: number;
  code: string | null;
  status: string;
  version: number;
  message: string;
}

export interface ApproveResult extends Mutation {
  planId: number;
  planCode: string;
  orderId: number;
  orderCode: string;
}

export interface BulkRejectResult {
  succeeded: { id: number; code: string | null }[];
  skipped: { id: number; code: string | null; errorCode: string; message: string }[];
  totalCount: number;
  succeededCount: number;
  skippedCount: number;
}

export interface Activity {
  id: number;
  action: string;
  content: string;
  actor: ActorRef | null;
  occurredAt: IsoInstant;
}

export const STATUS_LABELS: Record<AnyStatus, string> = {
  draft: 'Bản nháp',
  pendingApproval: 'Chờ phê duyệt',
  approved: 'Đã phê duyệt',
  rejected: 'Đã từ chối',
  recalled: 'Đã thu hồi',
  cancelled: 'Đã huỷ',
  awaitingDelivery: 'Đang chờ giao',
  completed: 'Đã hoàn thành',
};

/** Màu chấm trạng thái (thiết kế §6). */
export const STATUS_TONES: Record<AnyStatus, 'gray' | 'blue' | 'red' | 'green' | 'orange'> = {
  draft: 'gray',
  pendingApproval: 'blue',
  approved: 'green',
  rejected: 'red',
  recalled: 'red',
  cancelled: 'red',
  awaitingDelivery: 'orange',
  completed: 'green',
};

export const PURCHASE_ICONS = {
  logo: 'internal-fuel-stations/logo.png',
  sidebarToggle: 'internal-fuel-stations/sidebar-toggle.svg',
  bell: 'internal-fuel-stations/bell.svg',
  user: 'internal-fuel-stations/user.svg',
  close: 'internal-fuel-stations/close.svg',
  search: 'internal-fuel-stations/search.svg',
  group: 'internal-fuel-stations/group.svg',
  filter: 'internal-fuel-stations/filter.svg',
  export: 'internal-fuel-stations/export.svg',
  settings: 'internal-fuel-stations/settings.svg',
  plus: 'internal-fuel-stations/plus.svg',
  save: 'internal-fuel-stations/save.svg',
  remove: 'internal-fuel-stations/remove.svg',
  history: 'internal-fuel-stations/history.svg',
  info: 'internal-fuel-stations/info.svg',
  edit: 'internal-fuel-stations/edit.svg',
  approve: 'internal-fuel-stations/approve.svg',
  reject: 'internal-fuel-stations/reject.svg',
  recall: 'internal-fuel-stations/recall.svg',
  factory: 'internal-fuel-stations/factory.svg',
  truck: 'internal-fuel-stations/truck.svg',
  mapPin: 'internal-fuel-stations/map-pin.svg',
  clock: 'internal-fuel-stations/clock.svg',
  caretLeft: 'internal-fuel-stations/caret-left.svg',
  caretRight: 'internal-fuel-stations/caret-right.svg',
  navDashboard: 'postpaid-payments/chart-bar.svg',
  navFuelStation: 'postpaid-payments/gas-pump.svg',
  navCatalog: 'postpaid-payments/list.svg',
  navPayment: 'postpaid-payments/credit-card-fill.svg',
  navReport: 'postpaid-payments/chart-area.svg',
  navChevronDown: 'postpaid-payments/chevron-down.svg',
  navChevronUp: 'postpaid-payments/chevron-up.svg',
  moduleFuelStation: 'postpaid-payments/gas-pump-module.svg',
} as const;

export const PAGE_SIZES = [25, 50, 100] as const;
export const MAX_LINES = 20;
export const MAX_NOTE_LENGTH = 1000;
export const MAX_QUANTITY_LITERS = 10_000_000;
