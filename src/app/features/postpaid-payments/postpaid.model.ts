export type PostpaidActor = 'admin' | 'closer' | 'payer' | 'viewer';
export type PostpaidFlow = 'purchase';
export type PaymentTermBasis = 'monthEnd' | 'closingDate' | 'invoiceDate';
export type MonthStatus = 'noTransaction' | 'inProgress' | 'overdue' | 'completed';
export type PeriodStatus = 'open' | 'unpaid' | 'partiallyPaid' | 'overdue' | 'settled';
export type DueState = 'none' | 'normal' | 'dueSoon' | 'overdue';
export type DepositLevel = 'normal' | 'warning' | 'exceeded';
export type PeriodAction =
  'close' | 'updateClosing' | 'recordPayment' | 'updatePayment' | 'viewActivity';
export type PaymentAction = 'updatePayment';
export type ActivityAction = 'close' | 'updateClosing' | 'recordPayment' | 'updatePayment';
export type PaymentType = 'partial' | 'full';
export type EditorMode = 'create' | 'update';
// Ngày nghiệp vụ 'yyyy-MM-dd' theo Asia/Ho_Chi_Minh, tháng 'yyyy-MM'; thời điểm ISO 8601, BE trả UTC 'Z', FE gửi toISOString() (K12).
// Tiền là số nguyên VND.
export type IsoDate = string;
export type IsoMonth = string;
export type IsoInstant = string;

export interface ActorRef {
  id: number;
  username: string;
  fullName: string;
}

export interface PostpaidLookups {
  branchCode: string;
  flow: PostpaidFlow;
  actor: ActorRef;
  permissions: { view: boolean; close: boolean; pay: boolean };
  today: IsoDate;
  now: IsoInstant;
  dueSoonDays: number;
  depositThresholdPercent: number;
  upload: { allowedExtensions: string[]; maxFileSizeBytes: number };
}

export interface SupplierRef {
  id: number;
  code: string;
  name: string;
  hasDeposit: boolean;
  depositAmount: number | null;
  paymentTermBasis: PaymentTermBasis;
  paymentTermDays: number;
}

export interface SupplierYears {
  years: number[];
  defaultYear: number;
}

export interface DepositSummary {
  depositAmount: number;
  usedAmount: number;
  remainingAmount: number;
  exceededAmount: number;
  usedPercent: number;
  remainingPercent: number;
  exceededPercent: number;
  thresholdPercent: number;
  level: DepositLevel;
  overduePeriodCount: number;
}

export interface MonthSummary {
  month: IsoMonth;
  year: number;
  monthNumber: number;
  status: MonthStatus;
  totalAmount: number;
  periodCount: number;
  isCurrentMonth: boolean;
}

export interface Overview {
  flow: PostpaidFlow;
  year: number;
  today: IsoDate;
  supplier: SupplierRef;
  summary: { totalDebtAmount: number; paidAmount: number; remainingAmount: number };
  deposit: DepositSummary | null;
  months: MonthSummary[];
}

export interface MonthPeriods {
  month: MonthSummary;
  periods: PeriodSummary[];
}

export interface PeriodSummary {
  id: number | null; // null với kỳ Chưa chốt
  supplierId: number;
  flow: PostpaidFlow;
  month: IsoMonth;
  status: PeriodStatus;
  isTentative: boolean;
  startDate: IsoDate;
  endDate: IsoDate;
  closedAt: IsoInstant | null;
  closedBy: ActorRef | null;
  totalAmount: number;
  paidAmount: number;
  remainingAmount: number;
  dueDate: IsoDate | null;
  dueState: DueState;
  daysUntilDue: number | null;
  purchaseOrderCount: number;
  documentCount: number;
  paymentCount: number;
  version: number;
  availableActions: PeriodAction[];
}

export interface PaymentProgress {
  paidAmount: number;
  remainingAmount: number;
  paidPercent: number;
  remainingPercent: number;
  isOverdue: boolean;
}

export interface PurchaseOrder {
  id: number;
  code: string;
  orderedAt: IsoInstant;
  responsible: { employeeId: number; code: string; fullName: string; avatarUrl: string | null };
  amount: number;
}

export interface PostpaidDocument {
  id: number;
  fileName: string;
  contentType: string;
  size: number;
  uploadedAt: IsoInstant;
  uploadedBy: ActorRef;
  downloadUrl: string; // '/api/fuel-management/v1/postpaid-payments/documents/{id}/content' (K12), FE không dùng làm href
}

export interface Payment {
  id: number;
  no: number;
  type: PaymentType;
  amount: number;
  paidAt: IsoInstant;
  recordedBy: ActorRef;
  recordedAt: IsoInstant;
  updatedBy: ActorRef | null;
  updatedAt: IsoInstant | null;
  availableActions: PaymentAction[];
}

export interface PeriodDetail extends PeriodSummary {
  paymentTermBasis: PaymentTermBasis;
  paymentTermDays: number;
  invoiceDate: IsoDate | null;
  updatedAt: IsoInstant | null;
  updatedBy: ActorRef | null;
  progress: PaymentProgress | null;
  purchaseOrders: PurchaseOrder[];
  documents: PostpaidDocument[];
  payments: Payment[];
}

export interface Activity {
  id: number;
  action: ActivityAction;
  content: string;
  actor: ActorRef;
  occurredAt: IsoInstant;
  metadata: { startDate: IsoDate; endDate: IsoDate; paymentNo?: number; amount?: number };
}

export interface ClosingPreview {
  mode: EditorMode;
  periodId: number | null;
  supplierId: number;
  flow: PostpaidFlow;
  version: number;
  startDate: IsoDate;
  endDate: IsoDate;
  minEndDate: IsoDate;
  maxEndDate: IsoDate;
  paymentTermBasis: PaymentTermBasis;
  paymentTermDays: number;
  invoiceDate: IsoDate | null;
  dueDate: IsoDate;
  purchaseOrders: PurchaseOrder[];
  purchaseOrderCount: number;
  totalAmount: number;
  documents: PostpaidDocument[];
}

export interface ClosingInput {
  version: number;
  endDate: IsoDate;
  documentIds: number[];
}

export interface PaymentSummary {
  mode: EditorMode;
  periodId: number;
  version: number;
  startDate: IsoDate;
  endDate: IsoDate;
  totalAmount: number;
  paidBeforeAmount: number;
  remainingAmount: number;
  defaultType: PaymentType;
  defaultPaidAt: IsoInstant;
  payment: { id: number; no: number; type: PaymentType; amount: number; paidAt: IsoInstant } | null;
}

export interface PaymentInput {
  version: number;
  type: PaymentType;
  amount?: number;
  paidAt: IsoInstant;
}

export interface Mutation {
  period: PeriodDetail;
  openPeriod: PeriodSummary | null;
  affectedMonths: MonthSummary[];
  message: string;
}

export interface PostpaidNotification {
  id: number;
  action: ActivityAction;
  module: string;
  feature: string;
  content: string;
  supplierId: number;
  periodId: number;
  actor: ActorRef;
  isRead: boolean;
  createdAt: IsoInstant;
}

export interface NotificationList {
  items: PostpaidNotification[];
  unreadCount: number;
}

export type PostpaidDialog =
  | { kind: 'closing'; mode: 'create'; supplierId: number }
  | { kind: 'closing'; mode: 'update'; periodId: number }
  | { kind: 'payment'; mode: 'create'; periodId: number }
  | { kind: 'payment'; mode: 'update'; periodId: number; paymentId: number }
  | { kind: 'activity'; period: PeriodSummary };

export type ClosingDialogRequest = Extract<PostpaidDialog, { kind: 'closing' }>;
export type PaymentDialogRequest = Extract<PostpaidDialog, { kind: 'payment' }>;

/** Output `action` của `app-postpaid-period-card`; overview đổi thành `PostpaidDialog`. */
export interface PeriodActionEvent {
  kind: PeriodAction;
  period: PeriodSummary;
  paymentId?: number;
}

export type PostpaidToastTone = 'success' | 'error';

export const MONTH_STATUS_LABELS: Record<MonthStatus, string> = {
  overdue: 'Quá hạn',
  inProgress: 'Đang diễn ra',
  completed: 'Hoàn tất',
  noTransaction: 'Không giao dịch',
};

export const PERIOD_STATUS_LABELS: Record<PeriodStatus, string> = {
  settled: 'Đã tất toán',
  overdue: 'Quá hạn',
  unpaid: 'Chưa thanh toán',
  partiallyPaid: 'Thanh toán một phần',
  open: 'Chưa chốt',
};

export const ACTION_LABELS: Record<Exclude<PeriodAction, 'updatePayment'>, string> = {
  close: 'Chốt công nợ',
  updateClosing: 'Cập nhật CN',
  recordPayment: 'Ghi nhận TT',
  viewActivity: 'Lịch sử hoạt động',
};

export const CONFIRM_CANCEL_TEXT = {
  title: 'Huỷ bản ghi?',
  message: 'Bạn có dữ liệu chưa được lưu. Nếu rời khỏi trang, toàn bộ thông tin sẽ bị mất.',
  confirmLabel: 'Xác nhận huỷ',
  cancelLabel: 'Tiếp tục nhập',
} as const;

/** Icon Figma của feature (public/postpaid-payments) và icon trùng tái sử dụng từ public/internal-fuel-stations. */
export const POSTPAID_ICONS = {
  logo: 'internal-fuel-stations/logo.png',
  sidebarToggle: 'internal-fuel-stations/sidebar-toggle.svg',
  bell: 'internal-fuel-stations/bell.svg',
  user: 'internal-fuel-stations/user.svg',
  caretDown: 'internal-fuel-stations/caret-down.svg',
  export: 'internal-fuel-stations/export.svg',
  close: 'internal-fuel-stations/close.svg',
  idCard: 'internal-fuel-stations/section-details.svg',
  fileFold: 'internal-fuel-stations/detail-file-fold.svg',
  download: 'internal-fuel-stations/detail-download.svg',
  edit: 'internal-fuel-stations/edit.svg',
  navDashboard: 'postpaid-payments/chart-bar.svg',
  navFuelStation: 'postpaid-payments/gas-pump.svg',
  navCatalog: 'postpaid-payments/list.svg',
  navPayment: 'postpaid-payments/credit-card-fill.svg',
  navReport: 'postpaid-payments/chart-area.svg',
  navChevronDown: 'postpaid-payments/chevron-down.svg',
  navChevronUp: 'postpaid-payments/chevron-up.svg',
  moduleFuelStation: 'postpaid-payments/gas-pump-module.svg',
  mapPin: 'postpaid-payments/map-pin.svg',
  supplierChevron: 'postpaid-payments/chevron-down-lg.svg',
  cardTotal: 'postpaid-payments/shopping-cart.svg',
  cardPaid: 'postpaid-payments/receipt.svg',
  cardRemaining: 'postpaid-payments/receipt-danger.svg',
  warning: 'postpaid-payments/warning-circle-fill.svg',
  emptyState: 'postpaid-payments/empty-state.svg',
  monthExpanded: 'postpaid-payments/month-chevron-down.svg',
  monthCollapsed: 'postpaid-payments/direction-right.svg',
  calendar: 'postpaid-payments/calendar-blank.svg',
  calendarMuted: 'postpaid-payments/calendar-blank-muted.svg',
  calendarDueSoon: 'postpaid-payments/calendar-blank-warning.svg',
  calendarOverdue: 'postpaid-payments/calendar-blank-danger.svg',
  calendarInput: 'postpaid-payments/calendar-input.svg',
  calendarPicker: 'postpaid-payments/calendar-picker.svg',
  activity: 'postpaid-payments/clock-clockwise.svg',
  fileLock: 'postpaid-payments/file-lock.svg',
  fileLockMuted: 'postpaid-payments/file-lock-muted.svg',
  fileLockLarge: 'postpaid-payments/file-lock-lg.svg',
  creditCard: 'postpaid-payments/credit-card.svg',
  creditCardSuccess: 'postpaid-payments/credit-card-success.svg',
  creditCardLarge: 'postpaid-payments/credit-card-lg.svg',
  filePage: 'postpaid-payments/file-page.svg',
  fileContract: 'postpaid-payments/file-contract.svg',
  upload: 'postpaid-payments/upload-cloud.svg',
  cancel: 'postpaid-payments/x.svg',
} as const;
