export const OFFICIAL_COLUMNS = [
  { key: 'name', title: 'Tên cây dầu' },
  { key: 'status', title: 'Trạng thái' },
  { key: 'representative', title: 'Người đại diện' },
  { key: 'address', title: 'Địa chỉ' },
  { key: 'currentFuelLiters', title: 'Lượng dầu hiện tại (L)' },
  { key: 'totalCapacityLiters', title: 'Dung tích tối đa (L)' },
  { key: 'minimumPumpThresholdLiters', title: 'Ngưỡng bơm tối thiểu (L)' },
  { key: 'poTriggerLiters', title: 'Ngưỡng kích hoạt PO (L)' },
] as const;

export const REQUEST_COLUMNS = [
  { key: 'code', title: 'Mã yêu cầu' },
  { key: 'name', title: 'Tên cây dầu' },
  { key: 'status', title: 'Trạng thái' },
  { key: 'creator', title: 'Người tạo yêu cầu' },
  { key: 'createdAt', title: 'Thời gian tạo' },
  { key: 'actions', title: 'Hành động' },
] as const;

export const VOLUME_COLUMNS = [
  OFFICIAL_COLUMNS[4],
  OFFICIAL_COLUMNS[5],
  OFFICIAL_COLUMNS[6],
  OFFICIAL_COLUMNS[7],
] as const;
