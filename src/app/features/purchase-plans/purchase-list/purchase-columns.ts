import { ListKind } from '../purchase-plans.model';

export type ColumnKey =
  | 'code'
  | 'status'
  | 'suppliers'
  | 'supplier'
  | 'quantityLiters'
  | 'listedPricePerLiter'
  | 'totalAmount'
  | 'responsible'
  | 'createdBy'
  | 'createdAt'
  | 'requiredAt'
  | 'orderedAt'
  | 'planCode';

export type FilterKind =
  'search' | 'status' | 'supplier' | 'responsible' | 'total' | 'created' | 'required' | 'none';

export interface ColumnDef {
  key: ColumnKey;
  label: string;
  /** Ô lọc ngay dưới tiêu đề (hàng lọc của Figma). */
  filter: FilterKind;
  align?: 'end';
  /** Cột mã luôn hiện, không tắt được trong Tuỳ chỉnh. */
  fixed?: boolean;
  /** Hiện mặc định (Q3, Q4, Q16 của thiết kế). */
  visible: boolean;
}

/** Khoá cột trùng khoá `columns` của API export. */
export const PURCHASE_COLUMNS: Record<ListKind, ColumnDef[]> = {
  requests: [
    { key: 'code', label: 'Mã yêu cầu', filter: 'search', fixed: true, visible: true },
    { key: 'status', label: 'Trạng thái', filter: 'status', visible: true },
    { key: 'suppliers', label: 'NCC đề xuất', filter: 'supplier', visible: true },
    { key: 'quantityLiters', label: 'Số lượng (L)', filter: 'none', align: 'end', visible: false },
    { key: 'responsible', label: 'Người phụ trách', filter: 'responsible', visible: true },
    { key: 'createdAt', label: 'Thời gian tạo', filter: 'created', visible: true },
    {
      key: 'listedPricePerLiter',
      label: 'Giá niêm yết',
      filter: 'none',
      align: 'end',
      visible: false,
    },
    { key: 'createdBy', label: 'Người tạo yêu cầu', filter: 'none', visible: false },
  ],
  plans: [
    { key: 'code', label: 'Mã kế hoạch mua dầu', filter: 'search', fixed: true, visible: true },
    { key: 'status', label: 'Trạng thái', filter: 'status', visible: true },
    {
      key: 'listedPricePerLiter',
      label: 'Giá niêm yết',
      filter: 'none',
      align: 'end',
      visible: true,
    },
    { key: 'supplier', label: 'Nhà cung cấp', filter: 'supplier', visible: true },
    { key: 'totalAmount', label: 'Thành tiền', filter: 'total', align: 'end', visible: true },
    { key: 'responsible', label: 'Người phụ trách', filter: 'responsible', visible: true },
    { key: 'quantityLiters', label: 'Số lượng (L)', filter: 'none', align: 'end', visible: false },
    { key: 'requiredAt', label: 'Thời gian cần nhập hàng', filter: 'required', visible: false },
    { key: 'createdAt', label: 'Thời gian tạo', filter: 'created', visible: false },
  ],
  orders: [
    { key: 'code', label: 'Mã đơn mua', filter: 'search', fixed: true, visible: true },
    { key: 'status', label: 'Trạng thái', filter: 'status', visible: true },
    { key: 'requiredAt', label: 'Thời gian đặt hàng', filter: 'required', visible: true },
    { key: 'supplier', label: 'Nhà cung cấp', filter: 'supplier', visible: true },
    { key: 'totalAmount', label: 'Tổng GTTT', filter: 'total', align: 'end', visible: true },
    { key: 'responsible', label: 'Người phụ trách', filter: 'responsible', visible: true },
    { key: 'orderedAt', label: 'Thời gian tạo', filter: 'created', visible: true },
    { key: 'quantityLiters', label: 'Số lượng (L)', filter: 'none', align: 'end', visible: false },
    { key: 'planCode', label: 'Kế hoạch', filter: 'none', visible: false },
  ],
};

export const STATUS_OPTIONS: Record<ListKind, string[]> = {
  requests: ['draft', 'pendingApproval', 'approved', 'rejected', 'recalled'],
  plans: ['approved', 'cancelled'],
  orders: ['awaitingDelivery', 'completed', 'cancelled'],
};

export type GroupKey = '' | 'status' | 'supplier' | 'responsible';

export const GROUP_OPTIONS: { key: GroupKey; label: string }[] = [
  { key: '', label: 'Không nhóm' },
  { key: 'status', label: 'Trạng thái' },
  { key: 'supplier', label: 'Nhà cung cấp' },
  { key: 'responsible', label: 'Người phụ trách' },
];

export function defaultVisible(kind: ListKind): ColumnKey[] {
  return PURCHASE_COLUMNS[kind].filter((column) => column.visible).map((column) => column.key);
}
