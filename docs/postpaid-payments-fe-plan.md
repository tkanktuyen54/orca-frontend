# Thanh toán trả sau, kế hoạch FE (Feature 12.05, luồng Mua dầu)

Kế hoạch FE cho UC12.05.01–04, luồng **Mua dầu**. Pha này chỉ có tài liệu, chưa cài đặt code.

Cập nhật 2026-12-07 ở Analyze (#36, Run `run_054442004287`). Bản này áp D21–D25 (người dùng duyệt phương án A cho N1–N5), K1–K4, K8–K14 và bảng selector K4 của `traceability.md`, đồng thời chốt O1–O5. Ma trận màn → component → node của #32 giữ nguyên. Chỗ khác bản #32 ghi mã quyết định hoặc mã K.

Nguồn:

- Đặc tả `orca-confluence/features/postpaid-payments/`: `README.md` (bảng frame), `screens.md` (11 màn, viết tắt `Mn`), `decisions.md` (25 quyết định, viết tắt `Dn`) và `traceability.md` (ma trận Analyze; `Kn` là việc kỹ thuật, bảng "K4: hợp đồng selector" là nguồn tên accessible).
- Hợp đồng API `orca-backend@1999375:docs/postpaid-payments-api.md` (viết tắt **HĐ**; "Giả định n" là mục Giả định của HĐ). Task #35 đồng bộ HĐ theo cùng bảng K của `traceability.md`; bản local chưa commit của #35 đã được đối chiếu lúc chốt tài liệu này (mục 9, "Đối chiếu với #35"). Khi HĐ và tài liệu này lệch nhau thì HĐ là nguồn chính.
- Common Rules (Confluence 253067265) v40: SC-01 (toast 3 giây, góc trên phải), SC-03 (Confirm Dialog "Huỷ bản ghi?"), SC-08, SC-10.
- Quy ước UI `orca-frontend/AGENTS.md` và mẫu `src/app/features/internal-fuel-stations/`.
- Figma file `2P3gJ3EHJRBEhwLVuY6W7U`, section `1715:11728 · Thanh toán > Mua dầu`, đọc ngày 2026-12-07 bằng Figma MCP: `get_metadata` cho mọi frame trong đầu bài, `get_design_context` (skill `figma-design-to-code`) cho các node chi tiết, `get_screenshot` cho 1801:30859, 1711:17549, 1801:33777 và 1714:20731. Ảnh chụp lưu tạm ngoài Git. Tài liệu này không chép URL asset Figma.

Đường dẫn trong tài liệu tương đối với `src/app/` nếu không ghi khác. Tiền tố API: `P` = `/api/fuel-management/v1/postpaid-payments`.

## 1. Route và điều hướng

| Mục           | Kế hoạch                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| ------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Route         | `postpaid-payments/purchase`, title "Thanh toán trả sau", `loadComponent` tới `PostpaidOverviewComponent`. Thêm `postpaid-payments` → `redirectTo: 'postpaid-payments/purchase'`. Không có route `external-supply` (D1).                                                                                                                                                                                                                                                                                                                                                                 |
| Query         | `?actor=` (`admin` \| `closer` \| `payer` \| `viewer`, D6) đổi thành header `X-Postpaid-Actor` ở API client; giá trị lạ vẫn gửi đi để BE trả 403 (HĐ "Danh tính và quyền"). Đề xuất thêm `supplierId` và `year` vào query để tải lại trang giữ NCC và năm, đồng thời giúp autotest mở thẳng một NCC. `year` chỉ được dùng khi có trong `years.years` của NCC; thiếu hoặc không hợp lệ thì dùng `years.defaultYear` do BE trả. Mọi link nội bộ dùng `queryParamsHandling="merge"` để không mất `actor`.                                                                                   |
| Sidebar       | Theo `Nav.bar` 1801:29811 (trong 1708:12289): Bảng tổng, Quản lý cây dầu ▾, Danh mục ▾, **Thanh toán ▴** (mở sẵn) gồm "Cấp dầu mua ngoài" và "Mua dầu", rồi Báo cáo; khối "CÂY DẦU" ở đáy. "Mua dầu" là `<a routerLink="/postpaid-payments/purchase" aria-current="page">` có vạch xanh 3px (node 8274:34171). "Cấp dầu mua ngoài" là `<span aria-disabled="true">` với `title="Chưa hỗ trợ"`, chữ mờ và không nhận focus (D1). Các mục khác là nhãn tĩnh như sidebar của cây dầu nội bộ. Khối "CÂY DẦU / Cây dầu Hải Phòng" chỉ để trang trí vì dữ liệu chỉ có một chi nhánh demo (D6). |
| Topbar        | Theo 1708:12290: logo, nút thu gọn sidebar, tiêu đề "Thanh toán trả sau", chuông (không có panel, D15), avatar có `title` = `lookups.actor.fullName`.                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| Vùng nội dung | Slot nội dung của shell là `<main>` (K4), như `<main class="fuel-content">` của cây dầu nội bộ. Trang chỉ có một `<main>`. Autotest mở trang bằng `getByRole('main')`                                                                                                                                                                                                                                                                                                                                                                                                                    |
| Toast         | Vùng toast của shell ở góc trên phải. Toast tự ẩn sau **3000 ms** (SC-01, K3). Toast thành công dùng `role="status"`, toast lỗi dùng `role="alert"`                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| Workspace     | Thêm link "Thanh toán trả sau →" vào `app.html` cạnh link "Cây dầu nội bộ".                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |

Hiện app chưa có sidebar dùng chung: topbar và nav nằm trong `features/internal-fuel-stations/fuel-station-list.component.html`. **O1 đã chốt:** đợt này dùng shell riêng cho feature (`PostpaidShellComponent`) và không sửa cây dầu nội bộ. Việc gom thành `layout/app-shell` dùng chung để một task refactor sau, ngoài phạm vi đợt này.

## 2. Bảng màn 1–11 → component → node Figma

Cột Node ghi frame cha → frame chi tiết cao (như `screens.md`), sau đó là các node con đã đọc bằng `get_design_context`.

| Màn                                  | Component (selector)                                                                                                                                                                                                                                                  | Node Figma                                                                                                                                                                                                                                                                   |
| ------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1 · Tổng quan, chưa chọn NCC         | `PostpaidOverviewComponent` (`app-postpaid-overview`) gồm `PostpaidSummaryHeaderComponent` (`app-postpaid-summary-header`, placeholder "Chọn nhà cung cấp") và `PostpaidEmptyStateComponent` (`app-postpaid-empty-state`)                                             | 1708:12289 → 1708:12352. Header 1796:21627 (title 1796:21630, nút 1953:14478, trigger NCC 1796:21644). Bảng rỗng 1801:31713 (hình 1801:31727, chữ 1801:31744 và 1801:31745). Sidebar 1801:29811, topbar 1708:12290                                                           |
| 2 · NCC không cọc, các tháng thu gọn | `app-postpaid-overview` gồm `app-postpaid-summary-header`, `PostpaidSummaryCardsComponent` (`app-postpaid-summary-cards`), `PostpaidMonthListComponent` (`app-postpaid-month-list`) và `PostpaidMonthRowComponent` (`app-postpaid-month-row`)                         | 1801:30859 → 1801:30912. Header và ba thẻ giống 1824:10406 (thẻ 1824:10433, 1824:10458, 1824:10483). Hàng tháng 1801:31530, 1799:11665 (Không giao dịch, "0 đ"), 1801:31549, 1801:31568                                                                                      |
| 3 · NCC có cọc                       | `app-postpaid-overview` gồm `PostpaidDepositCardComponent` (`app-postpaid-deposit-card`), thay `app-postpaid-summary-cards` (D2). Số liệu cọc và banner tính trên mọi năm của NCC (D21)                                                                               | 1797:21848 (vùng nội dung trống) → khối rời 1799:18413: thanh cọc 1799:18472 (track 1799:18492, fill 1799:18493), banner 1799:18505                                                                                                                                          |
| 4 · Tháng mở, danh sách kỳ           | `app-postpaid-month-row` (mở) gồm danh sách `PostpaidPeriodCardComponent` (`app-postpaid-period-card`, dạng thu gọn) trên timeline, và `PostpaidStatusTagComponent` (`app-postpaid-status-tag`)                                                                       | 1797:22549 → 1797:22612. Khối bảng 1797:23078: hàng tháng mở 1801:30817, danh sách kỳ 1797:23155 (thẻ 1797:23156 Đã tất toán, 1797:23184 Quá hạn, 1797:23212 Chưa thanh toán, 1797:23240 Chưa chốt), timeline 1827:11292. Hàng tháng thu gọn 1797:23117. Chú giải 1711:14158 |
| 5 · Kỳ Chưa chốt                     | `app-postpaid-period-card` (mở) gồm `PostpaidPeriodDetailComponent` (`app-postpaid-period-detail`), `PostpaidPurchaseOrderTableComponent` (`app-postpaid-po-table`) và thanh hành động. Chỉ dựng khi BE trả kỳ Chưa chốt; `open-period = null` thì không có thẻ (D22) | 1711:15756 → 1711:15820. Thẻ mở 1711:16090: header 1711:18256, bảng PO 1711:16491, hành động 1945:10322 (1945:10324 Lịch sử hoạt động, 8284:21129 Chốt công nợ)                                                                                                              |
| 6 · Kỳ Chưa thanh toán               | `app-postpaid-period-detail` gồm `app-postpaid-po-table` và `PostpaidDocumentListComponent` (`app-postpaid-documents`)                                                                                                                                                | 1711:19557 → 1711:19621. Thẻ mở 1711:19806: bảng PO 1943:9860, chứng từ 1711:20065 và 1711:20077, hành động 1711:20083 (1711:20090, 1711:20091 Cập nhật CN, 2046:10510 Ghi nhận TT)                                                                                          |
| 7 · Kỳ Thanh toán một phần           | `app-postpaid-period-detail` gồm `PostpaidProgressComponent` (`app-postpaid-progress`), `app-postpaid-po-table`, `app-postpaid-documents` và `PostpaidPaymentHistoryComponent` (`app-postpaid-payment-history`)                                                       | 1711:17549 → 1711:17613. Thẻ mở 1711:17883: header 1711:18292, tiến độ 1711:17907 (thẻ 1761:11362), PO 1711:18345 (bảng 1943:9941), chứng từ 1711:18119, lịch sử thanh toán 1796:21124 (danh sách 1796:21333), hành động 1945:10341 (1945:10343, 8285:21142, 8285:21143)     |
| 8 · Kỳ Quá hạn                       | Như màn 7; `app-postpaid-progress` ở chế độ quá hạn (hai màu). Kỳ Quá hạn mới nhất chưa có lần thanh toán có thêm "Cập nhật CN" khi BE trả `updateClosing` (D8, C2; không có frame, dùng nút 1711:20091)                                                              | 1711:18693 → 1711:18757. Thẻ mở 1711:18942: tiến độ 1761:11326 (fill xanh 1761:11348, đỏ 1761:11349), bảng PO 1943:10024, chứng từ 1711:19201, hành động 1945:10356 và 8285:21153                                                                                            |
| 9 · Kỳ Đã tất toán                   | `app-postpaid-period-detail` gồm `app-postpaid-po-table`, `app-postpaid-documents` và `app-postpaid-payment-history`; không có tiến độ                                                                                                                                | 1761:11890 → 1761:11954. Thẻ mở 1761:12139: bảng PO 1943:10105, chứng từ 1761:12323, lịch sử 1796:21513, hành động 1945:10371 (chỉ 1945:10373 Lịch sử hoạt động; 1945:10374 có `opacity-0`)                                                                                  |
| 10 · Modal Chốt công nợ              | `PostpaidClosingDialogComponent` (`app-postpaid-closing-dialog`, `dialog[hlmNativeDialog]`) gồm `PostpaidUploadComponent` (`app-postpaid-upload`). Huỷ theo D23 qua `app-postpaid-confirm-dialog`                                                                     | 1711:16611 → 1801:33777. Title 1801:33778, "Thời gian kỳ chốt" 1801:33789 (ô ngày 1801:33795 và 1801:33798, hạn 1801:33799), "Đơn mua hàng" 1801:33825 (dòng tổng 1801:33903), "Bảng kê" 1801:33923 (vùng tải 1801:33931), footer 1801:33982                                 |
| 11 · Modal Ghi nhận thanh toán       | `PostpaidPaymentDialogComponent` (`app-postpaid-payment-dialog`, `dialog[hlmNativeDialog]`). Huỷ theo D23 qua `app-postpaid-confirm-dialog`                                                                                                                           | 1714:20289 → 1714:20731. Title 1714:20734 (subtext 1714:20742), tóm tắt 1714:21188, loại thanh toán 1798:23896 (radio 1798:23917, ô tiền 1798:23919, radio 1798:23924), thời gian 1714:21134, footer 1714:20844                                                              |
| Ngoài 11 màn · Lịch sử hoạt động     | `PostpaidActivityPanelComponent` (`app-postpaid-activity-panel`, `dialog[hlmNativeDialog] variant="sheet"`)                                                                                                                                                           | Không có frame (D17). Lối vào là nút 1945:10324, 1945:10343 và 1945:10373                                                                                                                                                                                                    |
| Ngoài 11 màn · Xác nhận huỷ (SC-03)  | `PostpaidConfirmDialogComponent` (`app-postpaid-confirm-dialog`, `dialog[hlmNativeDialog] variant="alert-dialog"`)                                                                                                                                                    | Không có frame (D17, D23). Lối vào là Hủy (footer 1801:33982, 1714:20844), ✕ (1801:33778 và nút ✕ trong Container 1714:20731) và Esc của màn 10, 11 khi form đã sửa                                                                                                          |

## 3. Cây component

Thư mục `features/postpaid-payments/`. Mọi component standalone và `ChangeDetectionStrategy.OnPush`, state dùng `signal`/`computed`, provider `PostpaidApi` đặt ở `PostpaidOverviewComponent` (như `FuelStationListComponent`).

```text
PostpaidOverviewComponent (route; app-postpaid-overview)
└─ PostpaidShellComponent (app-postpaid-shell)                 topbar 1708:12290 + nav 1801:29811
   ├─ [trạng thái trang] đang tải lookups | lỗi + "Thử lại" | không có quyền view
   ├─ section "Tổng quan công nợ" (thẻ 1824:10406; viền #e8eaed, bo 12, padding 16, gap 12)
   │  ├─ PostpaidSummaryHeaderComponent (app-postpaid-summary-header)
   │  │  ├─ title "TỔNG QUAN CÔNG NỢ" (13px semibold uppercase #71717a)
   │  │  ├─ năm: hlm-select 100×32 (2046:10048), aria-label "Năm", mặc định years.defaultYear
   │  │  ├─ "Xuất báo cáo": hlmBtn outline (2046:10053), disabled khi chưa chọn NCC
   │  │  └─ NCC: hlm-combobox aria-label "Nhà cung cấp", trigger là chữ 22px semibold #27272a + chevron 24 (2046:10059)
   │  ├─ PostpaidSummaryCardsComponent (app-postpaid-summary-cards)      khi !supplier.hasDeposit
   │  │  └─ 3 × hlmCard (1824:10433/58/83): icon 48 (nền #ffe8dc | #e3f0e6 | #ffe0e0),
   │  │     nhãn 12px #a1a1aa, số 22px bold (#202124 | #2c8150 | #e63b3b khi > 0)
   │  └─ PostpaidDepositCardComponent (app-postpaid-deposit-card)       khi deposit != null, số liệu mọi năm (D21)
   │     ├─ thẻ cọc 1799:18472: "Đã dùng" | "Còn lại"/"Quá", thanh 8px theo level, 3 chú thích
   │     └─ banner 1799:18505 (nền #fff0f0, viền #ffc1c1, role="alert") khi overduePeriodCount > 0
   └─ section "Bảng công nợ chi tiết" (1797:23078)
      ├─ PostpaidEmptyStateComponent        chưa chọn NCC (1801:31713) | lỗi tải | đang tải
      └─ PostpaidMonthListComponent (app-postpaid-month-list)
         └─ PostpaidMonthRowComponent × n (app-postpaid-month-row)   hlmCollapsible
            ├─ trigger: "Tháng MM/YYYY" + StatusTag(tháng) + tổng tiền + chevron
            │   thu gọn: nền #f8f9fa viền #e8eaed (1797:23117); mở: nền trắng viền #2c8150, tổng #2c8150 (1801:30817)
            └─ nội dung: timeline + PostpaidPeriodCardComponent × k (padding trái 40)
               └─ PostpaidPeriodCardComponent (app-postpaid-period-card)   hlmCollapsible
                  ├─ header 1797:23156: "DD/MM - DD/MM · Chốt DD/MM/YYYY | Đang mở", StatusTag(kỳ),
                  │   tổng 20px (kèm "(tạm tính)" 14px #71717a), dòng hạn theo dueState; vạch trái 5px theo trạng thái
                  │   bọc trong <article aria-labelledby> trỏ chuỗi header (K4)
                  └─ PostpaidPeriodDetailComponent (app-postpaid-period-detail)   tải khi mở
                     ├─ PostpaidProgressComponent (app-postpaid-progress)       khi progress != null
                     ├─ PostpaidPurchaseOrderTableComponent (app-postpaid-po-table)
                     ├─ PostpaidDocumentListComponent (app-postpaid-documents)  khi kỳ đã chốt
                     ├─ PostpaidPaymentHistoryComponent (app-postpaid-payment-history) khi payments.length
                     └─ thanh hành động (1945:10341): trái "Lịch sử hoạt động"; phải "Cập nhật CN", "Ghi nhận TT" | "Chốt công nợ"
PostpaidClosingDialogComponent (app-postpaid-closing-dialog)     mở từ close / updateClosing
└─ PostpaidUploadComponent (app-postpaid-upload)
PostpaidPaymentDialogComponent (app-postpaid-payment-dialog)     mở từ recordPayment / ✏️ updatePayment
PostpaidActivityPanelComponent (app-postpaid-activity-panel)     mở từ viewActivity
PostpaidConfirmDialogComponent (app-postpaid-confirm-dialog)     lồng trong modal Chốt hoặc Thanh toán khi huỷ form đã sửa (D23)
PostpaidStatusTagComponent (app-postpaid-status-tag)             dùng ở hàng tháng và thẻ kỳ
```

### Chi tiết theo khối

**Header NCC và năm (M1–M3).**

- NCC dùng combobox có tìm kiếm (D17), `aria-label="Nhà cung cấp"` cố định, không đổi theo NCC đã chọn (K4). Mở popover thì gọi ngay `GET P/suppliers?search=` với chuỗi rỗng. Gõ phím gọi lại sau 300 ms debounce. Mỗi dòng hiện **tên NCC** theo UC12.05.01 3.1 (K14), tối đa 50 dòng theo thứ tự BE trả (Giả định 16, K10). BE vẫn tìm theo cả mã và tên. Trigger hiện "Chọn nhà cung cấp" (màu nhạt) hoặc tên NCC. Đổi NCC thì đóng mọi tháng, tải `years` rồi tải `overview` cho `years.defaultYear` (hoặc `year` trên query nếu hợp lệ, mục 1). FE không tự tính năm mặc định.
- Select năm có `aria-label="Năm"` (K4). Chưa chọn NCC thì select chỉ có năm của `lookups.today` và bị disabled (C6). Đã chọn NCC thì lấy `years.years`. Đổi năm thì tải lại `overview`, ba thẻ và bảng tháng. Khối cọc vẫn hiện số liệu trên mọi năm (D21).
- Nút có nhãn "Xuất báo cáo" (D11), dù frame 2–9 ghi "Export". Bấm nút gọi `POST …/exports` với `{flow:'purchase', year}` qua `PostpaidApi` (có header actor), rồi tải file qua blob như `downloadFuelFile`. File gồm các tháng và kỳ của năm đang chọn; khối cọc trong file do BE ghi theo D21. Tên file đọc từ `Content-Disposition` (K12): ưu tiên `filename*=UTF-8''…` (giải mã `decodeURIComponent`), sau đó `filename="…"`, cuối cùng dùng `cong-no-tra-sau-<code>-<year>.xlsx`. Cùng origin qua proxy nên FE đọc được header này (K1). Khi đang tải, nút disabled và đổi chữ thành "Đang xuất…".

**Ba thẻ (M2, D14).** Hiện `summary.totalDebtAmount`, `paidAmount`, `remainingAmount`. "CÒN PHẢI TRẢ" có màu đỏ khi > 0, bằng 0 thì màu chữ thường. Ba thẻ chia đều một hàng, gap 16. Mỗi thẻ là `role="group"` với `aria-label` bằng nhãn thẻ ("Tổng công nợ", "Đã thanh toán", "Còn phải trả"; K4). Chữ hoa trên nhãn dựng bằng CSS `text-transform`, nội dung DOM giữ chữ thường.

**Khối cọc (M3, D2, D21).** Hiện khi `overview.deposit != null`, ở chỗ ba thẻ; khi đó không render ba thẻ. `usedAmount`, phần trăm, `level` và `overduePeriodCount` do BE tính trên mọi năm của NCC theo hạn mức hiện tại của hợp đồng (D21). FE không lọc hay tính lại theo năm. Đổi năm thì vẫn gọi lại `overview` và hiện `deposit` mới nhận được; giá trị mong đợi không đổi. Khối không ghi năm trong nhãn.

- Hàng nhãn: trái "Đã dùng"; phải "Quá" khi `level=exceeded`, ngược lại "Còn lại".
- Hàng số: trái `usedAmount` (20px), màu theo `level` (K14): `normal` (dưới ngưỡng) #39995f, `warning` hoặc `exceeded` (≥ ngưỡng) #202124 như 1799:18472. Phải: `exceededAmount` (đỏ #bc3030) hoặc `remainingAmount`.
- Thanh: track #f1f3f4; fill = `min(usedPercent,100)%`, màu #39995f khi `normal` và #e63b3b khi `warning` hoặc `exceeded`.
- Chú thích dưới: trái `usedPercent% tổng cọc`; giữa **`depositAmount`** + " tổng"; phải `exceededPercent%` (đỏ) hoặc `remainingPercent%`.
- Banner "Có N kỳ quá hạn thanh toán - cần xử lý ngay" có icon cảnh báo, chỉ hiện khi `overduePeriodCount > 0`. N đếm kỳ quá hạn trên mọi năm (D21), nên banner có thể hiện dù năm đang chọn không có kỳ quá hạn.
- Frame chỉ có trạng thái vượt cọc; trạng thái dưới ngưỡng là "không có frame" (mục 7).

**Danh sách tháng (M2, M4; D3, D9, D10).**

- Giữ nguyên thứ tự `months` từ BE (mới đến cũ). Frame 1711:17613 xếp 04, 01, 02, 03, nhưng D10 được ưu tiên.
- Lúc tải, tháng có `isCurrentMonth` mở sẵn và tự gọi `months/{month}/periods`; các tháng khác thu gọn và chỉ tải khi mở. Cache theo `month`, xoá cache khi đổi NCC hoặc năm và sau mỗi mutation.
- Nhãn và màu trạng thái tháng theo chú giải 1711:14158: `overdue` "Quá hạn" #d60606, `inProgress` "Đang diễn ra" #3374de, `completed` "Hoàn tất" #00984a, `noTransaction` "Không giao dịch" màu xám (lấy từ 1799:11665). Kiểu chữ 12px medium, có chấm 8px, không viền.
- Tháng `noTransaction` vẫn mở được. Khi `periods` rỗng thì hiện "Không có kỳ chốt công nợ trong tháng." (không có frame).
- Trạng thái tháng lấy nguyên từ BE. Kỳ Chưa chốt 0 PO không làm tháng thành `inProgress` (D22), nên FE không suy trạng thái tháng từ danh sách kỳ.

**Thẻ kỳ theo trạng thái (M4–M9).** Một component với `data-status`:

| `status`        | Tag (nền / viền / chữ)                            | Vạch trái và chấm timeline | Viền thẻ | Dòng bên phải                                                   |
| --------------- | ------------------------------------------------- | -------------------------- | -------- | --------------------------------------------------------------- |
| `settled`       | #e6f9e9 / #c6e3cd / #00984a "Đã tất toán"         | #39995f                    | #c7e0cd  | "Hạn: DD/MM/YYYY" (#71717a)                                     |
| `overdue`       | #fff0f0 / #ffc1c1 / #bc3030 "Quá hạn"             | #e63b3b                    | #ffc1c1  | "Hạn: … - quá hạn" (#bc3030)                                    |
| `unpaid`        | #fff8cc / #efe49b / #b28b00 "Chưa thanh toán"     | #d9a900                    | #efe49b  | `dueSoon`: "Hạn: … - Sắp đến hạn" (#b28b00); `normal`: "Hạn: …" |
| `partiallyPaid` | #f0f6ff / #c2dbff / #3b7ad9 "Thanh toán một phần" | #3b7ad9                    | #c7e0cd  | như `unpaid` theo `dueState`                                    |
| `open`          | #f1f3f4 / #e8eaed / #71717a "Chưa chốt"           | #71717a                    | #e8eaed  | "Chưa có hạn thanh toán"                                        |

Dòng bên phải lấy màu theo `dueState` (D13): `dueSoon` cam/vàng, `overdue` đỏ, `none` "Chưa có hạn thanh toán". Dòng đầu là `DD/MM - DD/MM`, sau đó "Chốt DD/MM/YYYY" theo `closedAt` đổi sang giờ `Asia/Ho_Chi_Minh` (Giả định 8), hoặc "Đang mở" khi `open`. Số tiền 20px semibold. Kỳ `open` hiện `totalAmount` kèm "(tạm tính)" (1711:18282); tổng = 0 thì hiện "-" như 1797:23256. Header là `<button aria-expanded aria-controls>`, mỗi thẻ mở hoặc đóng độc lập (O4 đã chốt). Khi mở, header có border-bottom #e8eaed và nội dung có padding 20.

Selector của thẻ kỳ (K4):

- Mỗi thẻ là `<article aria-labelledby>` trỏ tới phần tử chuỗi header. Chuỗi header nằm trong **một** phần tử: `DD/MM - DD/MM · Chốt DD/MM/YYYY` với kỳ đã chốt, `DD/MM - DD/MM · Đang mở` với kỳ Chưa chốt. Header dùng gạch nối `-` như Figma; gạch dài `–` chỉ dùng ở subtext modal Thanh toán (K14).
- Sau mutation, FE mở lại thẻ kỳ vừa thao tác (`aria-expanded="true"`). Autotest bấm nút header và chỉ bấm khi `aria-expanded="false"`.

Kỳ Chưa chốt (M5, D22):

- Thẻ Chưa chốt chỉ có khi BE trả kỳ này trong `months/{m}/periods` của tháng hiện tại. Chi tiết thẻ lấy từ `GET …/open-period`. Khi `open-period` trả `null` (NCC chưa từng có PO, hoặc đã chốt tới hôm nay nên `startDate > today`), FE không dựng thẻ, không dựng thẻ giữ chỗ và không có nút "Chốt công nợ" ở đâu khác.
- Kỳ Chưa chốt 0 PO nhưng có ngày bắt đầu hợp lệ vẫn hiện thẻ: tổng `-`, "Chưa có hạn thanh toán", bảng PO rỗng, không có thanh hành động vì BE không trả action nào.

**Tiến độ (M7, M8).** Hiện khi `progress != null`. Tiêu đề "TIẾN ĐỘ THANH TOÁN" (14px semibold uppercase #71717a). Bên trong là thẻ viền #e8eaed, bo 12, padding 12. Cả khối là `role="group"` tên "Tiến độ thanh toán" (K4). Nhãn trong DOM viết thường đầu câu ("Đã thanh toán", "Còn lại", "Quá hạn"); chữ hoa nếu có chỉ dựng bằng CSS.

- Trái: "Đã thanh toán" và `paidAmount` (#39995f).
- Phải khi `isOverdue=false`: "Còn lại" và `remainingAmount` (#4e5256). Khi `isOverdue=true`: "Quá hạn" và `remainingAmount` (#e63b3b).
- Thanh: fill xanh `paidPercent%`. Khi quá hạn có thêm đoạn đỏ cho phần còn lại (hai đoạn, khe 2px như 1761:11347).
- Chú thích: `paidPercent% tổng công nợ` (xanh) | `remainingPercent%`, hoặc `remainingPercent% quá hạn` (đỏ).
- Số liệu trong frame chỉ là mẫu và không khớp nhau (D19).

**Bảng PO (M5–M10).** `table[hlmTable]` trong khung viền #e4e4e7, bo 12. Header nền #f4f4f5, chữ 13px semibold uppercase #71717a, cao 40, có vạch ngăn cột. Dòng cao 52, chữ 14px #27272a.

- Cột ở thẻ kỳ: THỜI GIAN (`orderedAt` dd/MM/yyyy, 180) · MÃ PO (300) · NGƯỜI PHỤ TRÁCH (avatar 32 + `fullName`) · GIÁ TRỊ (canh phải, semibold).
- Cột ở modal M10: THỜI GIAN · MÃ PO · GIÁ TRỊ, thêm dòng chân "TỔNG CÔNG NỢ" với `totalAmount` 16px #39995f (1801:33903). Dòng chân vẫn là một `row` của bảng; autotest đếm dòng có mã PO (K4).
- Avatar: `avatarUrl`; nếu null thì hiện initials (`initials()` của fuel) trên nền màu cố định theo `employeeId`.
- Dòng PO không có link và không điều hướng (D16), nên không đặt `tabindex` hay `cursor:pointer`.
- Icon lọc ở header (1943:9956) có chỗ `opacity-0`, chỗ hiện, và SRS không định nghĩa lọc cột, nên không dựng (O5 đã chốt: bảng PO giữ phạm vi hiện có, không lọc, không sắp lại, không phân trang).
- Tiêu đề "ĐƠN MUA HÀNG TRONG KỲ" kèm tag `purchaseOrderCount` + " đơn" (nền #f4f4f5, 12px #a1a1aa).
- `purchaseOrders` rỗng thì hiện một dòng "Không có đơn mua hàng trong kỳ." (không có frame).

**Chứng từ (M6–M9).** "CHỨNG TỪ" kèm tag "N chứng từ". Thẻ file 250px (1711:18212: nền #f1f3f4, viền #e8eaed, bo 4, padding 8) có icon định dạng 32 theo phần mở rộng (PDF/XML/JPG/PNG), tên file 12px medium #3f3f46 rút gọn bằng ellipsis và `title`, rồi nút icon "Tải xuống {tên}". Tải bằng `documentContent(id)`, tức `GET P/documents/{id}/content` qua `HttpClient` dạng blob có header actor (mục 5, K12). FE không dùng `downloadUrl` làm `href`, vì link thuần không gửi header actor. Tên file lấy từ `Content-Disposition` của response, thiếu thì dùng `fileName`. Thẻ file có input `removable` (mặc định `false`) để modal Chốt dùng lại mà không sửa component (K2). Khi `documents` rỗng thì ẩn cả khối (SRS M6 chỉ hiện khi có chứng từ; không có frame rỗng).

**Lịch sử thanh toán (M7, M8, M9).** "LỊCH SỬ THANH TOÁN" và danh sách `payments`, mới nhất trước. Danh sách là `<ol aria-labelledby>` trỏ tiêu đề khối (K4), mỗi lần là một `<li>`. Mỗi mục có chấm timeline xanh; chip "Lần N" (nền #f1f7f3, viền #c7e0cd, chữ 11px #39995f, icon thẻ); chip ngày (nền #f4f4f5) hiện `paidAt` dạng `dd/mm/yyyy HH:mm` (D12; frame chỉ có ngày); "Tổng giá trị thanh toán:" `amount`; "Người ghi nhận:" `recordedBy.username - recordedBy.fullName` (HĐ ActorRef). Lần có `availableActions` chứa `updatePayment` có thêm nút icon ✏️ (`aria-label="Chỉnh sửa lần thanh toán N"`) ở cuối dòng (D5, không có frame). Nhãn này giữ nguyên; autotest khớp `/^Chỉnh sửa lần thanh toán \d+$/` (K4).

**Thanh hành động (D5).** Chỉ render action có trong `period.availableActions`. Thứ tự giữ như frame:

| Action          | Nút                               | Vị trí, kiểu (Figma)                                                  | Hành vi                             |
| --------------- | --------------------------------- | --------------------------------------------------------------------- | ----------------------------------- |
| `viewActivity`  | "Lịch sử hoạt động", icon đồng hồ | Trái; outline, viền #d4d4d8, bo 4, chữ 12px bold #52525b (1945:10343) | Mở `app-postpaid-activity-panel`    |
| `updateClosing` | "Cập nhật CN", icon file-lock     | Phải; outline, bo 8 (8285:21142)                                      | Mở modal Chốt ở chế độ update       |
| `recordPayment` | "Ghi nhận TT", icon thẻ           | Phải; nền #2c8150 chữ trắng, bo 8 (8285:21143)                        | Mở modal Thanh toán ở chế độ create |
| `close`         | "Chốt công nợ", icon file-lock    | Phải; nền #2e7449 (8284:21129)                                        | Mở modal Chốt ở chế độ create       |
| `updatePayment` | ✏️ trên dòng lịch sử              | Xem lịch sử thanh toán                                                | Mở modal Thanh toán ở chế độ update |

Khi mảng không có action nào bên phải thì vẫn giữ thanh nếu có `viewActivity`, ngược lại ẩn cả thanh (kỳ Chưa chốt 0 PO, D22).

FE không suy luận action từ `status`, `paymentCount` hay quyền. Ví dụ theo D8 (C2): kỳ đã chốt **mới nhất** chưa có lần thanh toán vẫn có "Cập nhật CN" khi đã Quá hạn, nếu BE trả `updateClosing`. Kỳ Thanh toán một phần hoặc kỳ đã có lần thanh toán thì BE không trả action này, nên nút không hiện dù Figma M7 có 8285:21142.

**Modal Chốt công nợ (M10, UC12.05.03).** `<dialog hlmNativeDialog>` rộng 600, nền thân #f9f9fb, header và footer trắng.

- Header: tiêu đề `<h2>` 20px bold (K4), create là "Chốt công nợ mới", update là "Chỉnh sửa kỳ chốt công nợ". Dialog có `aria-labelledby` trỏ tiêu đề. Nút ✕ 32×32 outline có `aria-label="Đóng"`.
- Mở modal thì gọi preview: create dùng `GET suppliers/{id}/closings/preview`, update dùng `GET periods/{id}/closing/preview`.
- Preview bị từ chối (K8): create không còn kỳ Chưa chốt có PO → 409 `Postpaid.NothingToClose`; update kỳ không đủ điều kiện sửa → 409 `Postpaid.PeriodNotEditable`. Khi đó thân modal chỉ hiện banner lỗi, footer chỉ còn "Đóng". Đóng modal thì tải lại tháng chứa kỳ, vì action đang hiện đã cũ. Form chưa có dữ liệu nên đóng ngay, không qua xác nhận huỷ.
- Section "Thời gian kỳ chốt":
  - "Ngày bắt đầu" chỉ đọc (`readonly` và `aria-readonly`; không có `*`, D8). Giữ `readonly`, không dùng `disabled`; autotest kiểm `not.toBeEditable()` (K4).
  - "Ngày kết thúc *" là Helm date picker (O3 đã chốt) với min `minEndDate` và max `maxEndDate`; mặc định là `endDate` của preview. Ô text có nhãn "Ngày kết thúc" (`getByLabel`), hiện và nhận gõ `dd/mm/yyyy`. Enter hoặc blur thì parse; sai định dạng hoặc ngoài min/max thì hiện lỗi inline và không gọi preview. Nút lịch riêng cạnh ô (`aria-label="Chọn ngày kết thúc"`) mở popover calendar (K4).
  - Khối "THỜI HẠN THANH TOÁN" hiện `dueDate` (16px semibold).
- Đổi Ngày kết thúc thì gọi lại preview với `endDate` (debounce, hủy request cũ bằng `switchMap`). Khi đang tải, bảng PO hiện trạng thái loading (sticky 1943:10186). Ngày kết thúc hợp lệ nhưng không còn PO nào trong khoảng thì preview vẫn trả 200 với bảng rỗng (K8). FE hiện bảng rỗng, nút "Chốt"/"Cập nhật" disabled và vẫn cho đổi ngày. Nếu request lưu vẫn tới BE thì BE trả `Postpaid.NoPurchaseOrders`, hiện inline dưới Ngày kết thúc.
- Section "Đơn mua hàng" có tag "N đơn hàng" và bảng PO kèm dòng tổng.
- Section "Bảng kê" dùng `app-postpaid-upload`. Update nạp sẵn `preview.documents`.
- Footer: "Hủy" (outline, icon X) và "Chốt" hoặc "Cập nhật" (primary #2c8150, icon file-lock).
- Lưu: create gọi `POST suppliers/{id}/closings` với `{version, endDate, documentIds}`; update gọi `PUT periods/{id}/closing` với `{version, endDate, documentIds}`, trong đó `documentIds` là toàn bộ danh sách sau khi sửa. `version` lấy từ preview.
- Lưu xong: hiện toast `Mutation.message`, đóng modal, tải lại overview và mọi tháng trong `affectedMonths` đang mở, rồi mở lại thẻ kỳ vừa thao tác.
- Lỗi field (`endDate`, `documentIds`) hiện inline dưới ô. Lỗi khác hiện banner trong modal. 409 `VersionConflict` có thêm nút "Tải lại".
- Hủy, ✕, Esc và bấm nền đi chung luồng huỷ ở khối "Huỷ form và xác nhận huỷ" bên dưới (D23). Chỉ khi người dùng xác nhận huỷ mới gọi `DELETE P/documents/{id}` cho file tạm chưa gắn. File đã gắn không bị ảnh hưởng (HĐ "Bảng kê").

**Upload bảng kê (D11).** Vùng 1801:33931 (nền #f8f9fa, viền nét đứt #e8eaed, bo 8) là một `<button>` mở `<input type="file" multiple hidden accept=".pdf,.xml,.jpg,.jpeg,.png">`, có hỗ trợ kéo thả. Chữ: "Tải file lên" và "PDF, XML, JPG, PNG. Tối đa 10 MB" (sửa lỗi gõ "DPF" theo D11).

- Kiểm tra phía client theo `lookups.upload` (đuôi file, `maxFileSizeBytes`) và tối đa 20 file mỗi kỳ (Giả định 12). File không hợp lệ hiện lỗi SC-10 và không gửi lên.
- Mỗi file gọi một `POST P/documents` (multipart `file`), tối đa 3 request song song.
- Danh sách file dùng lại thẻ file của chứng từ, mỗi thẻ có nút xoá (`aria-label="Xoá {tên}"`) và trạng thái đang tải hoặc lỗi riêng.
- Xoá file tạm thì gọi `DELETE`. Xoá file đã gắn (chế độ update) chỉ bỏ ID khỏi `documentIds`.
- File tạm chỉ chủ upload dùng được. Tải, xoá hoặc gắn file tạm của actor khác trả 404 `Postpaid.DocumentNotFound`; khi gắn thì lỗi nằm ở field `documentIds` (K9). FE hiện lỗi inline ở Bảng kê và bỏ file đó khỏi danh sách.
- Upload dùng lại `app-postpaid-documents` của FE-3 với `removable=true`, không sửa file của FE-3 (K2).

**Modal Ghi nhận thanh toán (M11, UC12.05.04).** `<dialog hlmNativeDialog>` rộng 600, nền trắng.

- Header: tiêu đề `<h2>` (K4) "Ghi nhận thanh toán" hoặc "Chỉnh sửa ghi nhận thanh toán"; subtext "Kỳ: DD/MM – DD/MM" dùng gạch dài `–` theo UC12.05.04 (14px #a1a1aa, K14). Nút ✕ có `aria-label="Đóng"` như modal Chốt; dialog có `aria-labelledby` trỏ tiêu đề.
- Mở modal thì gọi `GET periods/{id}/payment-summary`, thêm `?paymentId=` khi update.
- Summary bị từ chối (K8): tạo mới trên kỳ `settled` → 409 `Postpaid.PeriodNotPayable`; `paymentId` không phải lần mới nhất → 409 `Postpaid.PaymentNotEditable`; `paymentId` không tồn tại → 404 `Postpaid.PaymentNotFound`. Cách hiện như preview bị từ chối của modal Chốt: banner, nút "Đóng", tải lại tháng khi đóng.
- Khối tóm tắt 1714:21188 (nền #f8f9fa): "Tổng công nợ kỳ này", "Đã thanh toán trước" (#2c8150), vạch nét đứt, rồi "**Còn phải thanh toán**" (18px bold). Nhãn theo D12; Figma ghi "Cần phải thanh toán".
- "Loại thanh toán *" là radio group: "Thanh toán từng phần" (mặc định, `defaultType`) có ô số tiền thụt 24px, `aria-label="Số tiền thanh toán"` (K4), placeholder "Nhập số tiền thanh toán", định dạng `25,000,000` khi nhập, chỉ nhận số nguyên dương; "Thanh toán tất cả" disable ô tiền và hiện `remainingAmount`.
- "Thời gian thanh toán *" là `role="group"` tên "Thời gian thanh toán" (K4), gồm ô "Ngày thanh toán" (Helm date picker có ô gõ `dd/mm/yyyy`, như Ngày kết thúc) và ô "Giờ thanh toán" (`input[hlmInput] type="time"`, giá trị `HH:mm`). Mặc định tách từ `defaultPaidAt` theo giờ `Asia/Ho_Chi_Minh`, không cho chọn sau `lookups.now`. FE không lấy giờ từ đồng hồ máy (HĐ, K5).
- Footer: "Hủy" và "Ghi nhận" hoặc "Cập nhật" (primary, icon thẻ).
- Gửi `{version, type, amount?, paidAt}` lên `POST periods/{id}/payments` (create) hoặc `PUT periods/{id}/payments/{paymentId}` (update). `paidAt` ghép ngày và giờ đã chọn theo giờ `Asia/Ho_Chi_Minh` (`yyyy-MM-ddTHH:mm:00+07:00`), đổi thành instant rồi gửi `Date.toISOString()`, tức ISO 8601 UTC có hậu tố `Z`; BE nhận mọi offset ISO 8601, kể cả `Z` (K12).
- Kiểm tra client trước khi gửi: bắt buộc, > 0, số nguyên, ≤ `remainingAmount`. Sửa lần thanh toán về 0 cũng bị chặn như tạo mới (BE trả `Postpaid.AmountNotPositive`). Message giống bảng lỗi để không lệch với BE.
- Lưu xong làm như modal Chốt.
- Hủy, ✕, Esc và bấm nền đi chung luồng huỷ ở khối dưới (D23).

**Huỷ form và xác nhận huỷ (D23, SC-03).** Áp cho cả modal Chốt (M10) và modal Ghi nhận thanh toán (M11), ở cả chế độ create và update. Không có frame (D17).

- Một hàm `requestCancel()` trong mỗi modal. Nút "Hủy" ở footer, nút ✕ ở header, phím Esc và bấm nền đều gọi hàm này. Esc và bấm nền đi qua output `dismissed` của `HlmNativeDialog`; directive đã chặn `cancel` mặc định nên dialog không tự đóng. Khi đang lưu (POST/PUT chưa trả), Hủy và ✕ bị disabled và `requestCancel()` bỏ qua.
- Form **đã sửa** khi giá trị hiện tại khác bản chụp lấy lúc preview hoặc summary trả về lần đầu (hoặc sau "Tải lại"). Modal Chốt: Ngày kết thúc (kể cả chuỗi đang gõ chưa commit) và danh sách file khác danh sách ban đầu (thêm file, kể cả file đang tải hoặc lỗi; bỏ file đã gắn ở chế độ update). Modal Thanh toán: loại, số tiền, ngày, giờ. Đổi về đúng giá trị ban đầu thì coi như chưa sửa.
- Form **chưa sửa**: đóng modal ngay, không hỏi lại và không gọi API.
- Form đã sửa: mở `app-postpaid-confirm-dialog` với tiêu đề "Huỷ bản ghi?" và nội dung "Bạn có dữ liệu chưa được lưu. Nếu rời khỏi trang, toàn bộ thông tin sẽ bị mất." (SC-03, dòng Huỷ form). SC-03 không đặt nhãn nút, FE dùng "Tiếp tục nhập" (outline) và "Xác nhận huỷ" (destructive). Autotest tìm hai nút theo đúng tên này.
- **Tiếp tục nhập** (hoặc Esc, bấm nền của hộp xác nhận): đóng hộp xác nhận và giữ nguyên form, lỗi đang hiện, file tạm và upload đang chạy. Không gọi `DELETE`.
- **Xác nhận huỷ**: đánh dấu phiên modal đã huỷ rồi đóng cả hai dialog. Dọn file tạm đã biết ID và file có ID trả về muộn từ upload của phiên đó bằng `DELETE P/documents/{id}` ngoài vòng đời của modal. Nếu kết nối mất trước khi client nhận ID, file còn lại hết hiệu lực theo hạn 24 giờ của hợp đồng. File đã gắn của chế độ update giữ nguyên.

Quản lý focus với dialog lồng:

- Hộp xác nhận là `<dialog hlmNativeDialog variant="alert-dialog">` (`role="alertdialog"`, `aria-labelledby` trỏ tiêu đề `<h2>`, `aria-describedby` trỏ nội dung), render bên trong template của modal cha bằng `@if (confirming())`. `showModal()` đưa hộp xác nhận lên top layer trên modal cha. Modal cha và trang thành inert, nên Tab và Shift+Tab chỉ chạy trong hai nút của hộp xác nhận.
- Khi mở, focus đặt vào "Tiếp tục nhập" (`autofocus`), là lựa chọn an toàn.
- Esc chỉ tới dialog trên cùng. Khi hộp xác nhận đang mở, Esc nghĩa là "Tiếp tục nhập" và không lan xuống modal cha.
- Đóng bằng "Tiếp tục nhập": `HlmNativeDialog` trả focus về phần tử đang có focus lúc mở hộp xác nhận (nút Hủy, nút ✕, hoặc ô đang nhập khi bấm Esc).
- Đóng bằng "Xác nhận huỷ": huỷ hộp xác nhận rồi modal cha trong cùng một lượt change detection. Phần tử mở hộp xác nhận đã bị gỡ cùng modal cha, nên focus về nút đã mở modal cha (nút hành động của thẻ kỳ hoặc ✏️). Nếu nút đó không còn trong DOM thì focus nút header của thẻ kỳ.
- `PostpaidConfirmDialogComponent` do FE-1 làm, có input `title`, `message`, `confirmLabel`, `cancelLabel` và output `confirmed`, `cancelled`. Spec của FE-1 kiểm focus ban đầu, Esc chỉ đóng hộp trên cùng, và focus trả về đúng phần tử ở cả hai nhánh.

**Panel Lịch sử hoạt động (SC-08, D20).** `<dialog hlmNativeDialog variant="sheet">` bên phải, rộng 420, tiêu đề "Lịch sử hoạt động" kèm khoảng kỳ, có nút ✕. Panel gọi `GET periods/{id}/activity-history` và hiện danh sách timeline, mới nhất trước. Danh sách là `<ol>`, mỗi mục là `<li>` (K4). Mỗi mục có icon theo `action` (`close` file-lock, `updateClosing` edit, `recordPayment` credit-card, `updatePayment` edit), `content` chép nguyên từ BE, `actor.fullName` và ngày `occurredAt` dạng `dd/mm/yyyy` theo SC-08 (K14). `content` đã được BE điền giá trị thật, ví dụ "Đã chốt công nợ kỳ 01/04 – 10/04" (D24). FE không tự điền mẫu và không hiện dấu `[ ]`. Panel có đủ loading, rỗng ("Chưa có lịch sử hoạt động.") và lỗi kèm "Thử lại", cấu trúc như `fuel-station-history.component.ts`. Panel không có frame (D17).

## 4. Primitive Spartan

### Dùng lại (đã có trong `src/app/components/`)

| Primitive                                                                                                                                   | Đường dẫn                                                                                        | Dùng cho                                                                                                                                                                                                                                     |
| ------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `HlmButton` (`hlmBtn`, variant `default`/`outline`/`ghost`, size `sm`/`icon-sm`)                                                            | `components/button/hlm-button.ts`, `components/button/index.ts`                                  | Xuất báo cáo, hành động kỳ, footer modal, nút ✕, ✏️, tải file. Thêm class theo Figma (bo 4/8, chữ 12px bold, padding 9/14)                                                                                                                   |
| `HlmCardImports` (`hlmCard`, `hlmCardContent`)                                                                                              | `components/card/`                                                                               | Hai khối section, ba thẻ, thẻ cọc, thẻ tiến độ                                                                                                                                                                                               |
| `HlmBadge` (`hlmBadge` + `data-status`)                                                                                                     | `components/badge/hlm-badge.ts`                                                                  | `app-postpaid-status-tag`, tag đếm "8 đơn", "2 chứng từ", "N đơn hàng"                                                                                                                                                                       |
| `HlmSelectImports` (`hlm-select`, `hlm-select-trigger`, `hlm-select-content *hlmSelectPortal`, `hlm-select-item`, `hlmSelectValueTemplate`) | `components/select/` (Spartan Select từ `f07fb05`; `HlmSelectPopover` tự định vị trong `dialog`) | Dropdown năm. Cách dùng theo `fuel-station-editor.component.html` dòng 127–159                                                                                                                                                               |
| `HlmTableImports`, `HlmTableContainer`                                                                                                      | `components/table/hlm-table.ts`                                                                  | Bảng PO ở thẻ kỳ và modal                                                                                                                                                                                                                    |
| `HlmNativeDialog` (`dialog[hlmNativeDialog]`, `variant` `dialog`/`sheet`/`alert-dialog`, output `dismissed`)                                | `components/dialog/hlm-native-dialog.ts`, `hlm-native-dialog.css`                                | Modal Chốt, modal Thanh toán, panel Lịch sử (sheet), hộp xác nhận huỷ (`alert-dialog`, D23). Đã có `showModal`, chặn `cancel` mặc định và phát `dismissed` cho Esc và bấm nền, xếp chồng dialog lồng trên top layer, trả focus về phần tử mở |
| `HlmInput` (`hlmInput`, `forceInvalid`, `aria-describedby`)                                                                                 | `components/input/hlm-input.ts`                                                                  | Ô số tiền, Ngày bắt đầu (readonly), ô giờ, ô tìm NCC                                                                                                                                                                                         |
| `HlmLabel`                                                                                                                                  | `components/label/hlm-label.ts`                                                                  | Nhãn field modal                                                                                                                                                                                                                             |
| `classes()`                                                                                                                                 | `components/utils/hlm.ts`                                                                        | Mọi primitive mới                                                                                                                                                                                                                            |

Không dùng `HlmCheckbox`, `HlmTabNav`, `HlmPagination` hay `HlmTextarea`, vì màn không có tab, phân trang, ô ghi chú hay checkbox (khối Ghi chú 1801:33822 bị ẩn).

### Cần thêm (Helm Nova 1.11.1 trên `@spartan-ng/brain` 1.11.1 đã cài; không thêm dependency)

| Primitive mới           | Đường dẫn                                                                                                                | Brain                                                                                                  | Dùng cho                                   | Ghi chú                                                                                                                                                                                                                                                         |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------ | ------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Combobox                | `components/combobox/` (`hlm-combobox.ts`, `-input`, `-content`, `-item`, `-empty`, `index.ts` với `HlmComboboxImports`) | `@spartan-ng/brain/combobox`, `popover`                                                                | Chọn NCC có tìm kiếm (D17)                 | Trigger tùy chỉnh thành chữ 22px kèm chevron theo 2046:10059; vẫn giữ `role="combobox"`, mũi tên, Enter, Esc. Định vị popover trong `dialog` như `HlmSelectPopover`                                                                                             |
| Radio group             | `components/radio-group/` (`hlm-radio-group.ts`, `hlm-radio.ts`, `index.ts`)                                             | `@spartan-ng/brain/radio-group`                                                                        | Loại thanh toán (1798:23917)               | Vòng 16px, chấm #2c8150; phím mũi tên đổi lựa chọn                                                                                                                                                                                                              |
| Calendar và Date picker | `components/calendar/`, `components/date-picker/` (`hlm-date-picker.ts`, `index.ts`)                                     | `@spartan-ng/brain/calendar`, `date-picker`, `date-time` (adapter native, không dùng luxon), `popover` | Ngày kết thúc (M10), ngày thanh toán (M11) | O3 đã chốt Helm date picker. Ô text 32px như `Input` 1801:33798 (viền #e4e4e7, bo 8), hiện và nhận gõ `dd/MM/yyyy`, có nhãn để dùng `getByLabel`. Nút icon calendar 16 riêng cạnh ô mở popover. Nhận `min`/`max`. Ô giờ dùng `input[hlmInput] type="time"` (K4) |
| Collapsible             | `components/collapsible/` (`hlm-collapsible.ts`, `-trigger`, `-content`, `index.ts`)                                     | `@spartan-ng/brain/collapsible`                                                                        | Hàng tháng, thẻ kỳ                         | Trigger là `<button>` có `aria-expanded`/`aria-controls`; nội dung `hidden` khi đóng                                                                                                                                                                            |
| Progress                | `components/progress/` (`hlm-progress.ts`, `hlm-progress-indicator.ts`)                                                  | `@spartan-ng/brain/progress`                                                                           | Thanh cọc, tiến độ một màu                 | Thanh hai màu của kỳ Quá hạn dựng trong `app-postpaid-progress` bằng hai `div` trong một `role="progressbar"` (`aria-valuenow = paidPercent`, `aria-valuetext` gồm cả phần quá hạn)                                                                             |
| Avatar                  | `components/avatar/` (`hlm-avatar.ts`, `-image`, `-fallback`)                                                            | `@spartan-ng/brain/avatar`                                                                             | Người phụ trách PO                         | 32px tròn; fallback là initials chữ trắng 14px bold                                                                                                                                                                                                             |

Toast (O2 đã chốt): dùng lại mẫu `fuel-toast` của cây dầu (`<p role="status|alert">`) trong `PostpaidShellComponent`, ở góc trên phải và tự ẩn sau **3000 ms** theo SC-01 (K3). Thời gian này chỉ áp cho feature postpaid; cây dầu nội bộ giữ 6000 ms và không bị sửa. Không thêm `brain/sonner`. Autotest kiểm nội dung toast ngay sau thao tác; thời gian ẩn kiểm tay. Icon tải từ Figma ở pha Implement vào `public/postpaid-payments/` theo skill. Icon trùng hẳn với `public/internal-fuel-stations/` (bell, user, calendar, close, download, export, history, caret-down, logo.png) thì dùng lại.

## 5. Model và API client

### `features/postpaid-payments/postpaid.model.ts`

```ts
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
  paidAt: string;
}

export interface Mutation {
  period: PeriodDetail;
  openPeriod: PeriodSummary | null;
  affectedMonths: MonthSummary[];
  message: string;
}

export type PostpaidDialog =
  | { kind: 'closing'; mode: 'create'; supplierId: number }
  | { kind: 'closing'; mode: 'update'; periodId: number }
  | { kind: 'payment'; mode: 'create'; periodId: number }
  | { kind: 'payment'; mode: 'update'; periodId: number; paymentId: number }
  | { kind: 'activity'; period: PeriodSummary };
```

Mọi trường `*By` (`closedBy`, `updatedBy`, `uploadedBy`, `recordedBy`) và `Activity.actor` là `ActorRef` (K12). `closedBy` là `null` với kỳ Chưa chốt; `updatedBy` và `updatedAt` là `null` khi chưa sửa. `PostpaidApi.openPeriod()` trả `null` khi BE không có kỳ Chưa chốt (D22).

File này còn chứa các hằng nhãn: `MONTH_STATUS_LABELS`, `PERIOD_STATUS_LABELS`, `ACTION_LABELS` (`close` "Chốt công nợ", `updateClosing` "Cập nhật CN", `recordPayment` "Ghi nhận TT", `viewActivity` "Lịch sử hoạt động"). Hàm định dạng nằm ở `postpaid-format.ts`:

- `money(25000000)` → `25,000,000 đ` (`Intl.NumberFormat('en-US')` như Figma).
- `shortDate('2026-04-01')` → `01/04`; `businessDate` → `dd/MM/yyyy`.
- `localDateTime(iso)` → `dd/mm/yyyy HH:mm` theo giờ `Asia/Ho_Chi_Minh` (`Intl.DateTimeFormat` với `timeZone`, D12, HĐ "Quy ước chung"), không phụ thuộc múi giờ máy.
- `periodRange(p)` → `DD/MM - DD/MM` (header thẻ kỳ); `periodRangeDash(p)` → `DD/MM – DD/MM` (subtext modal Thanh toán, K14).
- `localDate(iso)` → `dd/mm/yyyy` theo giờ `Asia/Ho_Chi_Minh` (panel Lịch sử, SC-08, K14; ngày PO từ `orderedAt`).
- `monthLabel('2026-04')` → `Tháng 04/2026`.

Ngày nghiệp vụ `yyyy-MM-dd` không được parse bằng `new Date()` vì sẽ lệch múi giờ; chỉ tách chuỗi.

### `features/postpaid-payments/postpaid-api.service.ts` (`@Injectable() PostpaidApi`)

Cấu trúc giống `FuelStationApi`: `Envelope<T>`, `get/post/put/delete` trả `data`, `options` gắn header `X-Postpaid-Actor`. Hàm `useActor(value)` nhận chuỗi từ `?actor=`; khi rỗng thì không gửi header (BE coi là `admin`).

Base URL luôn **tương đối** `/api/fuel-management/v1/postpaid-payments` (K1), không đọc base tuyệt đối từ environment. Dev đi qua `proxy.conf.json` (:4202 → :8080), stack nghiệm thu đi qua `orca-autotest/proxy.acceptance.json` (:4302 → :8180). Vì cùng origin nên trình duyệt không preflight, `X-Postpaid-Actor` đi được, FE đọc được `Content-Disposition` và không cần sửa `CorsConfig`. Mọi request của UI, kể cả tải file, đi qua `PostpaidApi` để có header actor.

| Hàm                                         | Endpoint                                                                                                   | Trả về                                                                                                      |
| ------------------------------------------- | ---------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `lookups()`                                 | GET `P/lookups?flow=purchase`                                                                              | `PostpaidLookups`                                                                                           |
| `suppliers(search)`                         | GET `P/suppliers?flow=purchase&search=`                                                                    | `SupplierRef[]`                                                                                             |
| `years(supplierId)`                         | GET `P/suppliers/{id}/years?flow=purchase`                                                                 | `SupplierYears`                                                                                             |
| `overview(supplierId, year)`                | GET `P/suppliers/{id}/overview?flow=purchase&year=`                                                        | `Overview`                                                                                                  |
| `monthPeriods(supplierId, month)`           | GET `P/suppliers/{id}/months/{month}/periods?flow=purchase`                                                | `MonthPeriods`                                                                                              |
| `exportWorkbook(supplierId, year)`          | POST `P/suppliers/{id}/exports` body `{flow:'purchase',year}`, `responseType:'blob'`, `observe:'response'` | `HttpResponse<Blob>`; tên file từ `Content-Disposition: attachment; filename="…"; filename*=UTF-8''…` (K12) |
| `openPeriod(supplierId)`                    | GET `P/suppliers/{id}/open-period?flow=purchase`                                                           | `PeriodDetail \| null`                                                                                      |
| `period(periodId)`                          | GET `P/periods/{id}`                                                                                       | `PeriodDetail`                                                                                              |
| `activity(periodId)`                        | GET `P/periods/{id}/activity-history`                                                                      | `Activity[]`                                                                                                |
| `closingPreview(supplierId, endDate?)`      | GET `P/suppliers/{id}/closings/preview?flow=purchase&endDate=`                                             | `ClosingPreview`                                                                                            |
| `createClosing(supplierId, input)`          | POST `P/suppliers/{id}/closings?flow=purchase`                                                             | `Mutation`                                                                                                  |
| `closingUpdatePreview(periodId, endDate?)`  | GET `P/periods/{id}/closing/preview?endDate=`                                                              | `ClosingPreview`                                                                                            |
| `updateClosing(periodId, input)`            | PUT `P/periods/{id}/closing`                                                                               | `Mutation`                                                                                                  |
| `uploadDocument(file)`                      | POST `P/documents` multipart `file`                                                                        | `PostpaidDocument`                                                                                          |
| `deleteDocument(id)`                        | DELETE `P/documents/{id}`                                                                                  | `{id}`                                                                                                      |
| `documentContent(id)`                       | GET `P/documents/{id}/content`, `responseType:'blob'`, `observe:'response'`                                | `HttpResponse<Blob>`; tên file từ `Content-Disposition`, thiếu thì `fileName`                               |
| `paymentSummary(periodId, paymentId?)`      | GET `P/periods/{id}/payment-summary?paymentId=`                                                            | `PaymentSummary`                                                                                            |
| `recordPayment(periodId, input)`            | POST `P/periods/{id}/payments`                                                                             | `Mutation`                                                                                                  |
| `updatePayment(periodId, paymentId, input)` | PUT `P/periods/{id}/payments/{paymentId}`                                                                  | `Mutation`                                                                                                  |

UI không dùng `GET P/notifications` và `POST P/demo/reset` (D15, seed); autotest gọi thẳng hai route này. Tải file dùng hàm `downloadBlob(blob, name)` của feature, sao từ `downloadFuelFile` để không import chéo feature. Hàm `fileNameFrom(response, fallback)` đọc `filename*` trước, rồi `filename`, rồi `fallback`.

### Trạng thái loading, rỗng và lỗi

| Vùng                       | Loading                                                                                                                                       | Rỗng                                                                                                           | Lỗi                                                                                                                                       |
| -------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| Lookups (cả trang)         | "Đang tải quyền truy cập…" `role="status"`                                                                                                    | —                                                                                                              | Thông báo kèm "Thử lại". 403 hoặc `permissions.view=false`: "Bạn không có quyền xem thanh toán trả sau." 404 `ModuleDisabled`: message BE |
| Combobox NCC               | Spinner trong popover                                                                                                                         | "Không tìm thấy nhà cung cấp."                                                                                 | Dòng lỗi trong popover kèm "Thử lại"                                                                                                      |
| Overview                   | Skeleton ba thẻ (hoặc thẻ cọc) và 4 hàng tháng; giữ dữ liệu cũ, làm mờ khi đổi năm                                                            | Chưa chọn NCC: empty state 1801:31713. Năm không có dữ liệu: các tháng "Không giao dịch", 0 đ (không có frame) | Thay section bằng thông báo kèm "Thử lại"                                                                                                 |
| Kỳ trong tháng             | 2 thẻ skeleton trong tháng mở                                                                                                                 | "Không có kỳ chốt công nợ trong tháng."                                                                        | Dòng lỗi kèm "Thử lại" trong tháng                                                                                                        |
| Chi tiết kỳ                | Skeleton thân thẻ dưới header đã có                                                                                                           | PO rỗng: dòng rỗng; không có chứng từ hoặc lần thanh toán: ẩn khối                                             | Dòng lỗi kèm "Thử lại" trong thẻ                                                                                                          |
| Modal Chốt hoặc Thanh toán | Thân modal "Đang tải…" (`role="status"`); preview lại: bảng mờ và `aria-busy`; nút lưu disabled khi đang lưu ("Đang chốt…", "Đang ghi nhận…") | Preview 0 PO: bảng rỗng, nút "Chốt" disabled                                                                   | Lỗi field inline (`fieldErrors`). Lỗi chung là banner `role="alert"` trong modal; 409 có "Tải lại"                                        |
| Panel Lịch sử              | "Đang tải lịch sử hoạt động…"                                                                                                                 | "Chưa có lịch sử hoạt động."                                                                                   | Thông báo kèm "Thử lại"                                                                                                                   |
| Xuất báo cáo, tải chứng từ | Nút disabled                                                                                                                                  | —                                                                                                              | Toast lỗi; đọc envelope trong Blob như `fuelError`                                                                                        |

### Map mã lỗi (`features/postpaid-payments/postpaid-errors.ts`)

`postpaidError(error)` theo thứ tự của HĐ "Lỗi": `fieldErrors[*].code` cộng `metadata`, sau đó `errorCode`, cuối cùng `message`. `status === 0` thì trả "Không thể kết nối máy chủ. Vui lòng thử lại." và Blob envelope được parse như `fuelError`. `postpaidFieldErrors(error)` trả `Partial<Record<'endDate'|'documentIds'|'type'|'amount'|'paidAt'|'file', string[]>>` theo mẫu `fuel-station-editor-errors.ts`. Bảng `messages` chép nguyên message của HĐ và hỗ trợ `{placeholder}` theo `metadata`:

| Mã                                                                                                               | Message FE                                                                               | Nơi hiện                                                                                     |
| ---------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| `Postpaid.FlowNotSupported`, `FlowInvalid`, `YearInvalid`, `MonthInvalid`                                        | Như HĐ                                                                                   | Thông báo section                                                                            |
| `Postpaid.EndDateRequired`, `EndDateBeforeStartDate`, `EndDateAfterToday`, `NoPurchaseOrders`                    | Như HĐ                                                                                   | Inline dưới Ngày kết thúc                                                                    |
| `Postpaid.TooManyDocuments`, `DocumentExpired`, `DocumentNotFound`, `DocumentAlreadyAttached`                    | Như HĐ. `DocumentNotFound` cũng là mã khi tải, xoá hoặc gắn file tạm của actor khác (K9) | Inline ở Bảng kê                                                                             |
| `Postpaid.FileRequired`, `FileTypeNotAllowed`, `FileTooLarge`                                                    | Như HĐ ("Dung lượng các file tải lên không quá 10MB.")                                   | Trên thẻ file lỗi                                                                            |
| `Postpaid.PaymentTypeRequired`, `AmountRequired`, `AmountNotPositive`, `AmountInvalid`, `AmountExceedsRemaining` | Như HĐ; `metadata.remainingAmount` dùng để cập nhật tóm tắt                              | Inline ở Loại thanh toán hoặc ô số tiền                                                      |
| `Postpaid.PaidAtRequired`, `PaidAtInFuture`                                                                      | Như HĐ                                                                                   | Inline ở Thời gian thanh toán                                                                |
| `Postpaid.VersionConflict`                                                                                       | "Dữ liệu đã được người khác cập nhật. Vui lòng tải lại."                                 | Banner modal kèm "Tải lại" (gọi lại preview hoặc summary)                                    |
| `Postpaid.NothingToClose`, `PeriodNotEditable`, `PeriodNotPayable`, `PaymentNotEditable`                         | Như HĐ                                                                                   | Banner modal; đóng modal thì tải lại tháng. Có thể đến ngay từ preview hoặc summary (K8)     |
| `Postpaid.SupplierNotFound`, `PeriodNotFound`, `PaymentNotFound`, `ModuleDisabled`                               | Như HĐ                                                                                   | Thông báo section hoặc modal. `PaymentNotFound` từ summary hiện như banner modal ở trên (K8) |
| `AuthZ.PermissionMissing`                                                                                        | "Bạn không có quyền thực hiện thao tác này."                                             | Toast hoặc thông báo trang                                                                   |
| `Validation.Failed`                                                                                              | "Dữ liệu không hợp lệ. Vui lòng kiểm tra lại các trường được đánh dấu." kèm lỗi field    | Modal                                                                                        |
| `Postpaid.Unexpected`, mã lạ                                                                                     | "Đã xảy ra lỗi. Vui lòng thử lại." (SC-01)                                               | Toast                                                                                        |

Message (D25): câu có trong SRS phải chép đúng nguyên văn (toast lỗi SC-01 "Đã xảy ra lỗi. Vui lòng thử lại.", lỗi dung lượng SC-10). Message tự đặt trong bảng Lỗi của HĐ (`EndDateAfterToday`, `NoPurchaseOrders`, `AmountNotPositive`, `AmountInvalid`, `PaidAtInFuture`…) được chấp nhận như HĐ; FE chép theo bản HĐ sau #35. Autotest kiểm mã lỗi, HTTP status và field cho các câu tự đặt, nên FE map theo `errorCode` và field, không so theo chuỗi message.

### Nút theo `availableActions` và quyền

FE không tự tính quyền hay trạng thái (D5, D19). `availableActions` là nguồn duy nhất cho nút: nút chỉ hiện khi action có trong `period.availableActions` hoặc `payment.availableActions`. Nhãn lấy từ `ACTION_LABELS`, autotest tìm nút theo đúng nhãn này. Kỳ đã chốt mới nhất chưa có lần thanh toán, kể cả đã Quá hạn, có "Cập nhật CN" khi BE trả `updateClosing` (D8, C2). `lookups.permissions` chỉ dùng cho trạng thái cả trang (`view`). Bốn actor demo mở bằng `?actor=` và không có công tắc trong UI. Kết quả mong đợi theo seed (HĐ "Seed demo") để autotest đối chiếu: `viewer` chỉ thấy "Lịch sử hoạt động"; `closer` thấy thêm "Chốt công nợ" và "Cập nhật CN"; `payer` thấy thêm "Ghi nhận TT" và ✏️.

## 6. Phản ánh quyết định

| D   | Chỗ trong kế hoạch                                                                                                                                                                                                                                                                    |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Chỉ route `purchase`; sidebar disable "Cấp dầu mua ngoài"; API luôn gửi `flow=purchase`                                                                                                                                                                                               |
| 2   | `app-postpaid-deposit-card` thay ba thẻ; màu thanh theo `level`; nhãn "Quá"; banner theo `overduePeriodCount`                                                                                                                                                                         |
| 3   | Nhãn và màu bốn trạng thái tháng, "Hoàn tất"                                                                                                                                                                                                                                          |
| 4   | FE hiện `status` và `dueState` do BE tính, không tự tính quá hạn                                                                                                                                                                                                                      |
| 5   | Bảng nút theo `availableActions`; ✏️ trên lần mới nhất; nhãn "Chốt công nợ", "Cập nhật CN", "Ghi nhận TT". FE không tự suy action                                                                                                                                                     |
| 6   | `?actor=` → `X-Postpaid-Actor`; trạng thái không có quyền view                                                                                                                                                                                                                        |
| 7   | Hiện `dueDate` từ preview; FE không tính hạn                                                                                                                                                                                                                                          |
| 8   | Ngày bắt đầu chỉ đọc; Ngày kết thúc có min và max; preview lại khi đổi ngày; mở lại `affectedMonths`. Kỳ Quá hạn mới nhất chưa có lần thanh toán vẫn có "Cập nhật CN" nếu BE trả action (C2)                                                                                          |
| 9   | Tháng `isCurrentMonth` mở sẵn, tháng khác thu gọn                                                                                                                                                                                                                                     |
| 10  | Giữ thứ tự `months` và `periods` của BE                                                                                                                                                                                                                                               |
| 11  | Nhãn "Xuất báo cáo", file `.xlsx`; upload PDF/JPG/PNG/XML, nhiều file, ≤ 10 MB, sửa "DPF"                                                                                                                                                                                             |
| 12  | Mặc định "Thanh toán từng phần"; nhãn "Còn phải thanh toán"; `dd/mm/yyyy HH:mm`; mặc định `defaultPaidAt`                                                                                                                                                                             |
| 13  | Màu và chữ dòng hạn theo `dueState`                                                                                                                                                                                                                                                   |
| 14  | Ba thẻ dùng `summary`; hàng tháng dùng `totalAmount` (gồm tạm tính)                                                                                                                                                                                                                   |
| 15  | Toast `Mutation.message` (3 giây, SC-01); không làm panel 🔔                                                                                                                                                                                                                          |
| 16  | Dòng PO không có link, không có "Xem chi tiết"                                                                                                                                                                                                                                        |
| 17  | Mục 7                                                                                                                                                                                                                                                                                 |
| 18  | Modal chỉ dựng `Container`; nền là trang hiện tại                                                                                                                                                                                                                                     |
| 19  | Số liệu lấy từ BE; số trong Figma chỉ để tham chiếu layout                                                                                                                                                                                                                            |
| 20  | Panel Lịch sử hiện `content` từ BE; icon theo `action` do FE chọn                                                                                                                                                                                                                     |
| 21  | Khối cọc: số liệu, `level` và banner số kỳ quá hạn tính trên mọi năm của NCC; FE không lọc theo năm. Đổi năm chỉ đổi ba thẻ (Nhánh A), bảng tháng và phạm vi file xuất (mục 3 "Khối cọc", "Header NCC và năm")                                                                        |
| 22  | Không dựng thẻ Chưa chốt khi `open-period = null`; kỳ Chưa chốt 0 PO hiện tổng `-`, không có action, không làm tháng thành Đang diễn ra (mục 3 "Kỳ Chưa chốt")                                                                                                                        |
| 23  | Hủy, ✕, Esc và bấm nền của modal Chốt và Thanh toán đi chung `requestCancel()`; form đã sửa hiện "Huỷ bản ghi?" theo SC-03; "Tiếp tục nhập" giữ form và file tạm; "Xác nhận huỷ" mới dọn file tạm; form chưa sửa đóng ngay; focus theo dialog lồng (mục 3 "Huỷ form và xác nhận huỷ") |
| 24  | Panel Lịch sử chép nguyên `content` đã điền giá trị thật, ví dụ "Đã chốt công nợ kỳ 01/04 – 10/04"; FE không điền mẫu, không hiện `[ ]`                                                                                                                                               |
| 25  | Bảng message ở `postpaid-errors.ts` chép theo HĐ sau #35; câu SRS giữ nguyên văn; FE map theo mã lỗi và field (mục 5 "Map mã lỗi")                                                                                                                                                    |

### Việc kỹ thuật K áp vào FE

| K   | Chỗ trong kế hoạch                                                                                                                                       |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| K1  | `PostpaidApi` dùng base tương đối qua proxy (dev :4202 → :8080, nghiệm thu :4302 → :8180); không sửa `CorsConfig` (mục 5)                                |
| K2  | FE-2 sở hữu một mình `postpaid-overview.component.{ts,html,scss}` và khối gắn dialog; FE-1 tạo stub, shell, icon, hộp xác nhận (mục 8)                   |
| K3  | Toast 3000 ms, góc trên phải, `role="status"` hoặc `role="alert"`, chỉ trong shell postpaid (mục 1, mục 4)                                               |
| K4  | Bảng selector ở mục 3 và tóm tắt "Hợp đồng selector" ngay dưới bảng này                                                                                  |
| K8  | Preview và summary bị từ chối hiện banner và nút "Đóng"; preview bảng rỗng thì khoá nút lưu (mục 3, mục 5)                                               |
| K9  | File tạm của actor khác → `Postpaid.DocumentNotFound`, inline ở Bảng kê (mục 3 "Upload bảng kê")                                                         |
| K10 | Giữ thứ tự NCC do BE trả, FE không sắp lại (mục 3 "Header NCC và năm")                                                                                   |
| K11 | Không có việc FE; file xuất do BE định dạng, FE chỉ tải blob                                                                                             |
| K12 | `downloadUrl` từ gốc nhưng FE tải qua `documentContent(id)`; mọi `*By` là `ActorRef`; tên file từ `Content-Disposition`; `paidAt` gửi `Z` (mục 3, mục 5) |
| K13 | Không có việc FE                                                                                                                                         |
| K14 | Dropdown NCC hiện tên; màu "Đã dùng" theo `level`; subtext "Kỳ: DD/MM – DD/MM"; panel Lịch sử hiện `dd/mm/yyyy` (mục 3, mục 7)                           |

### Hợp đồng selector (K4)

Bảng này tóm tắt các tên accessible FE cam kết để QA-0 (#37) sửa assertion. Cột "Ai chỉnh" ghi task FE sở hữu phần tử hoặc QA-0 khi test phải đổi.

| Phần tử                    | FE cam kết                                                                                                                                                            | Ai chỉnh                                                    |
| -------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| Vùng nội dung              | Một `<main>` trong `PostpaidShellComponent`                                                                                                                           | FE-1                                                        |
| Dropdown NCC               | `role="combobox"`, `aria-label="Nhà cung cấp"` cố định; `option` theo tên NCC; mở popover thì tải `search=` rỗng                                                      | FE-0, FE-2; QA-0 bỏ regex chỉ khớp "Chọn nhà cung cấp" (A1) |
| Dropdown năm               | `role="combobox"`, `aria-label="Năm"`                                                                                                                                 | FE-2                                                        |
| Ba thẻ                     | `role="group"`, `aria-label` = nhãn thẻ                                                                                                                               | FE-2                                                        |
| Khối tiến độ               | `role="group"` tên "Tiến độ thanh toán"; nhãn DOM viết thường đầu câu                                                                                                 | FE-3; QA-0 dùng `ignoreCase` trong khối này                 |
| Thẻ kỳ                     | `<article aria-labelledby>`; header `<button aria-expanded aria-controls>`; chuỗi header một phần tử `DD/MM - DD/MM · Chốt DD/MM/YYYY` hoặc `DD/MM - DD/MM · Đang mở` | FE-3; QA-0 bấm nút header khi `aria-expanded="false"`       |
| ✏️ sửa thanh toán          | `aria-label="Chỉnh sửa lần thanh toán N"`                                                                                                                             | QA-0 đổi regex thành `/^Chỉnh sửa lần thanh toán \d+$/`     |
| Lịch sử thanh toán         | `<ol aria-labelledby>` trỏ tiêu đề "LỊCH SỬ THANH TOÁN"                                                                                                               | FE-3                                                        |
| Panel Lịch sử              | `dialog` (sheet), danh sách `<ol>/<li>`                                                                                                                               | FE-3                                                        |
| Tiêu đề modal              | `<h2>`, dialog có `aria-labelledby`                                                                                                                                   | FE-4, FE-5                                                  |
| Ngày bắt đầu               | Ô `readonly` + `aria-readonly`, không `disabled`                                                                                                                      | QA-0 dùng `not.toBeEditable()`                              |
| Ngày kết thúc              | Ô text nhãn "Ngày kết thúc", giá trị `dd/mm/yyyy`, `fill` + Enter; nút lịch riêng                                                                                     | FE-0, FE-4                                                  |
| Thời gian thanh toán       | `role="group"` tên "Thời gian thanh toán", gồm "Ngày thanh toán" (`dd/mm/yyyy`) và "Giờ thanh toán" (`HH:mm`)                                                         | FE-5; QA-0 sửa D1, D4 theo hai ô                            |
| Số tiền                    | `aria-label="Số tiền thanh toán"`                                                                                                                                     | FE-5                                                        |
| Bảng PO trong modal        | Có dòng chân "TỔNG CÔNG NỢ" trong bảng                                                                                                                                | QA-0 đếm dòng có mã PO                                      |
| Hộp xác nhận huỷ           | `role="alertdialog"` tên "Huỷ bản ghi?"; nút "Tiếp tục nhập" và "Xác nhận huỷ"                                                                                        | FE-1, FE-4, FE-5; QA-0 thêm bước xác nhận cho D10           |
| Route, sidebar, toast, nút | `/postpaid-payments/purchase`; `link` "Mua dầu"; "Cấp dầu mua ngoài" là `span aria-disabled`; toast theo text; nút theo `ACTION_LABELS`                               | Giữ                                                         |

## 7. Phần không có frame (D17)

Tất cả phần dưới đây được dựng bằng primitive có sẵn và tokens/kiểu của các frame gần nhất. Báo cáo ui-compare ghi chúng là **"không có frame"**.

| Phần                                                       | Cách dựng                                                                                                                                                                                                                                                                                  |
| ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Modal Chốt, chế độ Chỉnh sửa                               | Dùng lại 1801:33777. Tiêu đề "Chỉnh sửa kỳ chốt công nợ", nút "Cập nhật". Bảng kê nạp sẵn file đã gắn, mỗi file có nút xoá                                                                                                                                                                 |
| Modal Thanh toán, chế độ Chỉnh sửa                         | Dùng lại 1714:20731. Tiêu đề "Chỉnh sửa ghi nhận thanh toán", nút "Cập nhật", nạp `payment` (loại, số tiền, thời gian)                                                                                                                                                                     |
| Lỗi inline                                                 | Ô có `forceInvalid`/`aria-invalid` (viền destructive của `hlmInput`), dòng lỗi 12px màu #d60606 có `id` gắn `aria-describedby`. Lỗi chung là banner nền #fff0f0, viền #ffc1c1 (lấy từ 1799:18505)                                                                                          |
| Loading                                                    | Chữ `role="status"` và skeleton (`bg-muted animate-pulse`) theo kích thước khối thật; preview lại dùng `aria-busy` và làm mờ bảng (sticky 1943:10186)                                                                                                                                      |
| Panel Lịch sử hoạt động                                    | `dialog[hlmNativeDialog] variant="sheet"` bên phải, danh sách `<ol>/<li>`, mỗi mục timeline có chấm 10px viền màu (như 1827:11302), `content`, người và ngày `dd/mm/yyyy` (SC-08, K14)                                                                                                     |
| Dropdown NCC có tìm kiếm                                   | `hlm-combobox` (`aria-label="Nhà cung cấp"`): ô tìm (`hlmInput`) ở đầu popover, danh sách tên NCC (K14), dòng rỗng, loading                                                                                                                                                                |
| Xác nhận huỷ (SC-03, D23)                                  | `app-postpaid-confirm-dialog` (`alert-dialog`) rộng 400, lấy nền, bo góc, khoảng cách và kiểu nút từ `Container` 1801:33777; tiêu đề `<h2>` "Huỷ bản ghi?" theo kiểu tiêu đề modal, nội dung 14px; footer phải "Tiếp tục nhập" (outline, có focus ban đầu) và "Xác nhận huỷ" (destructive) |
| Preview hoặc summary bị từ chối (K8)                       | Banner lỗi chung như hàng "Lỗi inline" trong thân modal, footer chỉ có "Đóng"                                                                                                                                                                                                              |
| "Cập nhật CN" ở kỳ Quá hạn mới nhất chưa có lần thanh toán | Nút như 1711:20091 của M6, đặt cùng thanh hành động 1945:10356 (C2, D8)                                                                                                                                                                                                                    |
| Năm không có dữ liệu                                       | Danh sách tháng toàn "Không giao dịch" và `0 đ`; mở tháng hiện "Không có kỳ chốt công nợ trong tháng."                                                                                                                                                                                     |
| Lịch sử thanh toán của kỳ Quá hạn                          | Hiện `app-postpaid-payment-history` như M7 khi `payments.length > 0` (frame M8 thiếu khối này)                                                                                                                                                                                             |
| Thanh cọc dưới ngưỡng                                      | Fill #39995f, nhãn phải "Còn lại" và `remainingAmount` (#4e5256), chú thích phải `remainingPercent%` (#71717a)                                                                                                                                                                             |
| Trạng thái `noTransaction` của tháng                       | Chấm và chữ xám như 1799:11665 trong 1801:30912 (chú giải 1711:14158 ẩn trạng thái này)                                                                                                                                                                                                    |
| Toast thành công hoặc lỗi                                  | Mẫu `fuel-toast` của cây dầu, góc trên phải, tự ẩn sau 3 giây (SC-01, K3, O2)                                                                                                                                                                                                              |
| Icon ✏️ sửa lần thanh toán                                 | `hlmBtn variant="ghost" size="icon-sm"` ở cuối dòng lần mới nhất                                                                                                                                                                                                                           |

## 8. Ownership

Theo K2: mỗi file có đúng một task sở hữu. Task khác chỉ dùng file đó qua selector, `@Input` và `@Output` đã chốt ở FE-1, không sửa file.

### File shared (FE-0 và FE-1 làm trước)

| File                                                                                                                                                                                                                             | Nội dung                                                                                                                                                                                                   | Task sở hữu                                                                                                   |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `src/app/app.routes.ts`                                                                                                                                                                                                          | Thêm `postpaid-payments` (redirect) và `postpaid-payments/purchase` (lazy `PostpaidOverviewComponent`)                                                                                                     | FE-1                                                                                                          |
| `src/app/app.html`                                                                                                                                                                                                               | Link "Thanh toán trả sau →" ở workspace                                                                                                                                                                    | FE-1                                                                                                          |
| `src/app/features/postpaid-payments/postpaid-shell/postpaid-shell.component.{ts,html,scss}`                                                                                                                                      | Topbar, sidebar (Thanh toán → Mua dầu; Cấp dầu mua ngoài disable), slot nội dung `<main>`, vùng toast 3000 ms góc trên phải (O1, O2, K3, K4)                                                               | FE-1                                                                                                          |
| `src/app/features/postpaid-payments/postpaid.model.ts`                                                                                                                                                                           | Kiểu ở mục 5, hằng nhãn, `PostpaidDialog` và kiểu sự kiện giữa các luồng                                                                                                                                   | FE-1                                                                                                          |
| `src/app/features/postpaid-payments/postpaid-api.service.ts`                                                                                                                                                                     | `PostpaidApi` ở mục 5, base tương đối (K1)                                                                                                                                                                 | FE-1                                                                                                          |
| `src/app/features/postpaid-payments/postpaid-errors.ts`                                                                                                                                                                          | `postpaidError`, `postpaidFieldErrors`, bảng mã (D25)                                                                                                                                                      | FE-1                                                                                                          |
| `src/app/features/postpaid-payments/postpaid-format.ts`                                                                                                                                                                          | `money`, `shortDate`, `businessDate`, `localDate`, `localDateTime`, `periodRange`, `periodRangeDash`, `monthLabel`, `initials`, `downloadBlob`, `fileNameFrom`                                             | FE-1                                                                                                          |
| `src/app/features/postpaid-payments/postpaid-ui.scss`                                                                                                                                                                            | Biến màu trạng thái (bảng ở mục 3), kiểu chữ Inter như `fuel-station-ui.scss`                                                                                                                              | FE-1                                                                                                          |
| `src/app/features/postpaid-payments/postpaid-status-tag.component.ts`                                                                                                                                                            | Tag trạng thái kỳ và tháng                                                                                                                                                                                 | FE-1                                                                                                          |
| `src/app/features/postpaid-payments/postpaid-confirm-dialog.component.ts`                                                                                                                                                        | Hộp xác nhận huỷ SC-03 dùng lại cho modal Chốt và Thanh toán (D23), spec focus và Esc với dialog lồng                                                                                                      | FE-1                                                                                                          |
| `public/postpaid-payments/*.svg`                                                                                                                                                                                                 | **Toàn bộ** icon của feature, tải một lần từ Figma. Icon trùng `public/internal-fuel-stations/` thì dùng lại file cũ                                                                                       | FE-1                                                                                                          |
| Stub `postpaid-period/postpaid-period-card.component.*`, `postpaid-closing/postpaid-closing-dialog.component.*`, `postpaid-payment/postpaid-payment-dialog.component.*`, `postpaid-activity/postpaid-activity-panel.component.*` | Selector, `@Input`, `@Output` cuối cùng và template rỗng, theo "Interface giữa các luồng" bên dưới                                                                                                         | FE-1 tạo; khi FE-1 merge, quyền sửa chuyển cho FE-3 (card, panel), FE-4 (modal Chốt), FE-5 (modal Thanh toán) |
| `src/app/components/combobox/`, `radio-group/`, `calendar/`, `date-picker/`, `collapsible/`, `progress/`, `avatar/`                                                                                                              | Primitive Helm mới (mục 4), mỗi thư mục có `index.ts` và `*.spec.ts` kiểm tra bàn phím và focus như `components/select/hlm-select.spec.ts`. Date picker có ô text nhận gõ (O3), combobox nhận `aria-label` | FE-0 (dùng chung toàn app; tách task để không đụng feature)                                                   |

Không sửa: `src/app/components/{button,card,badge,select,table,dialog,input,label}` (dùng nguyên trạng), `features/internal-fuel-stations/**`, `app.config.ts`, `styles.css`, `proxy.conf.json`. Nếu thấy cần sửa primitive có sẵn thì báo coordinator trước.

### File riêng theo luồng

| Luồng                        | File (dưới `src/app/features/postpaid-payments/`)                                                                                                                                                                                                                                                                                                                                                                                                                              | Spec                                                                                                                                                                                                                                  | Task | Phụ thuộc                                                            |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---- | -------------------------------------------------------------------- |
| Tổng quan và tháng (M1–M4)   | `postpaid-overview.component.{ts,html,scss}` (**owner duy nhất**, gồm khối gắn dialog cho modal Chốt, modal Thanh toán và panel Lịch sử), `postpaid-overview/postpaid-summary-header.component.*`, `postpaid-overview/postpaid-summary-cards.component.ts`, `postpaid-overview/postpaid-deposit-card.component.ts`, `postpaid-overview/postpaid-empty-state.component.ts`, `postpaid-months/postpaid-month-list.component.*`, `postpaid-months/postpaid-month-row.component.*` | `postpaid-overview.component.spec.ts` (năm mặc định từ BE, khối cọc không đổi khi đổi năm, mở dialog theo sự kiện), `postpaid-month-list.component.spec.ts`                                                                           | FE-2 | FE-0, FE-1                                                           |
| Kỳ và lịch sử (M5–M9, panel) | `postpaid-period/postpaid-period-card.component.*` (nhận từ stub), `postpaid-period/postpaid-period-detail.component.*`, `postpaid-period/postpaid-po-table.component.ts`, `postpaid-period/postpaid-documents.component.ts` (input `removable`), `postpaid-period/postpaid-progress.component.ts`, `postpaid-period/postpaid-payment-history.component.ts`, `postpaid-activity/postpaid-activity-panel.component.*` (nhận từ stub)                                            | `postpaid-period-card.component.spec.ts` (nút theo `availableActions` gồm ca Quá hạn có `updateClosing`, năm trạng thái, không dựng thẻ khi `open-period=null`), `postpaid-activity-panel.component.spec.ts`                          | FE-3 | FE-0, FE-1                                                           |
| Chốt công nợ (M10)           | `postpaid-closing/postpaid-closing-dialog.component.*` (nhận từ stub), `postpaid-closing/postpaid-upload.component.*`                                                                                                                                                                                                                                                                                                                                                          | `postpaid-closing-dialog.component.spec.ts` (preview lại, preview bị từ chối, lỗi field; D23: chưa sửa đóng ngay, "Tiếp tục nhập" giữ file tạm, "Xác nhận huỷ" gọi `DELETE` chỉ cho file tạm, Esc trên hộp xác nhận không đóng modal) | FE-4 | FE-0, FE-1, FE-3 (`app-postpaid-po-table`, `app-postpaid-documents`) |
| Ghi nhận thanh toán (M11)    | `postpaid-payment/postpaid-payment-dialog.component.*` (nhận từ stub)                                                                                                                                                                                                                                                                                                                                                                                                          | `postpaid-payment-dialog.component.spec.ts` (từng phần hoặc tất cả, vượt số còn lại, sửa về 0, summary bị từ chối, chế độ sửa; D23 như modal Chốt, không có file)                                                                     | FE-5 | FE-0, FE-1                                                           |

### Interface giữa các luồng (FE-1 chốt trong model và stub)

- `PostpaidOverviewComponent` giữ `dialog = signal<PostpaidDialog | null>` và render cả ba loại trong khối dialog của template. Chỉ FE-2 sửa template này; FE-3, FE-4, FE-5 không sửa.
- `app-postpaid-period-card`: input `period: PeriodSummary`, `expanded` (`model<boolean>`); output `action: { kind: PeriodAction; period: PeriodSummary; paymentId?: number }`. Overview đổi sự kiện này thành `PostpaidDialog`.
- `app-postpaid-closing-dialog`: input `request` (`PostpaidDialog` loại `closing`); output `saved: Mutation`, `closed: void`.
- `app-postpaid-payment-dialog`: input `request` (`PostpaidDialog` loại `payment`); output `saved: Mutation`, `closed: void`.
- `app-postpaid-activity-panel`: input `period: PeriodSummary`; output `closed: void`.
- `app-postpaid-confirm-dialog`: input `title`, `message`, `confirmLabel`, `cancelLabel`; output `confirmed`, `cancelled`. FE-4 và FE-5 dùng lại, không sửa.
- `closed` chỉ phát sau khi luồng huỷ D23 đã quyết định đóng. `saved` phát sau khi lưu thành công; overview hiện toast, tải lại và mở lại thẻ kỳ.

Thứ tự: FE-0 và FE-1 trước. Sau đó FE-2, FE-3, FE-5 chạy song song. FE-4 bắt đầu khi FE-3 đã có `app-postpaid-po-table` và `app-postpaid-documents`. Mã task FE-0…FE-5 do coordinator gán ở pha Tasks. Nếu cần ít task hơn, gộp FE-0 với FE-1 và gộp FE-4 với FE-5.

Kiểm chứng mỗi task: `npm test`, `npm run build`, `npm run format:check` trong `orca-frontend`. So khớp Figma theo node ở mục 2 bằng `get_screenshot`; phần ở mục 7 ghi "không có frame".

## 9. Đối chiếu sau Analyze

### C1–C14

| #   | Mục                                               | Kết luận sau Analyze                                                                                                                                                                                                                 | Căn cứ                                                                                |
| --- | ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------- |
| C1  | Nút "Lịch sử hoạt động" của kỳ Chưa chốt          | Không hiện vì BE không trả `viewActivity` cho kỳ `open`. ui-compare ghi lệch Figma M5 (1945:10324) đã duyệt                                                                                                                          | D5; HĐ Giả định 7                                                                     |
| C2  | "Cập nhật CN" ở kỳ Quá hạn và Thanh toán một phần | Nút theo `availableActions`. Kỳ đã chốt **mới nhất chưa có lần thanh toán** vẫn có "Cập nhật CN" khi đã Quá hạn, nếu BE trả `updateClosing`. Kỳ đã có lần thanh toán (như M7, 8285:21142) không có nút; ui-compare ghi lệch Figma M7 | D8; HĐ bảng `availableActions` dòng `updateClosing`; `traceability.md` L2/C2, B12, C8 |
| C3  | `Document.downloadUrl`                            | Là đường dẫn từ gốc `/api/fuel-management/v1/postpaid-payments/documents/{id}/content`. FE vẫn tải bằng `documentContent(id)` có header actor                                                                                        | K12                                                                                   |
| C4  | Kiểu `*By`                                        | Mọi `*By` là `ActorRef`; `updatedBy` null khi chưa sửa; `closedBy` null với kỳ Chưa chốt                                                                                                                                             | K12                                                                                   |
| C5  | Tên file khi xuất báo cáo                         | `Content-Disposition: attachment; filename="…"; filename*=UTF-8''…`. Cùng origin qua proxy nên FE đọc được                                                                                                                           | K12, K1                                                                               |
| C6  | Năm trước khi chọn NCC                            | Chỉ năm của `lookups.today`, select disabled. Sau khi chọn NCC dùng `years.defaultYear`                                                                                                                                              | HĐ `lookups`, `years`                                                                 |
| C7  | Dropdown NCC                                      | Tìm phía server, ≤ 50 dòng, không cuộn vô hạn; hiện tên NCC; giữ thứ tự BE                                                                                                                                                           | Giả định 16; K10, K14                                                                 |
| C8  | Màu `noTransaction`                               | Dùng màu ở 1801:30912                                                                                                                                                                                                                | D17                                                                                   |
| C9  | Thứ tự tháng trong frame                          | Theo HĐ, mới đến cũ                                                                                                                                                                                                                  | D10                                                                                   |
| C10 | Định dạng `paidAt` gửi lên                        | `toISOString()` (offset `Z`); BE nhận mọi offset ISO 8601                                                                                                                                                                            | K12                                                                                   |
| C11 | Ngày bắt đầu                                      | Ô `readonly`, bỏ `*`                                                                                                                                                                                                                 | D8; K4                                                                                |
| C12 | Số % ở tiêu đề Tiến độ                            | Không hiện; phần trăm nằm ở chú thích dưới thanh                                                                                                                                                                                     | D19                                                                                   |
| C13 | Kỳ Chưa chốt 0 PO và không có kỳ Chưa chốt        | Kỳ 0 PO có ngày bắt đầu hợp lệ: thẻ hiện "-", "Chưa có hạn thanh toán", bảng PO rỗng, không có action. `open-period = null`: không dựng thẻ                                                                                          | D22; HĐ Giả định 6                                                                    |
| C14 | Sau mutation                                      | FE gọi lại `overview` và các tháng trong `affectedMonths` đang mở; không đổi HĐ                                                                                                                                                      | `traceability.md` C14                                                                 |

### O1–O5 đã chốt

- **O1.** Shell riêng `PostpaidShellComponent` trong feature; không gom `layout/app-shell` và không sửa sidebar cây dầu nội bộ trong đợt này.
- **O2.** Dùng lại mẫu `fuel-toast`, đặt timeout 3000 ms và góc trên phải cho feature này (SC-01, K3); không thêm `brain/sonner`.
- **O3.** Helm date picker (FE-0) có ô text nhận gõ `dd/mm/yyyy` và nút lịch riêng; không dùng `input[type=date]` native.
- **O4.** Thẻ kỳ mở và đóng độc lập, nhiều thẻ có thể mở cùng lúc.
- **O5.** Bảng PO giữ phạm vi hiện có: không lọc cột, không dựng icon lọc 1943:9956.

### Đối chiếu với #35

Lúc chốt tài liệu này (2026-12-07), `orca-backend/docs/postpaid-payments-api.md` trên máy là bản đang sửa của #35, chưa commit (trên nền `1999375`). Kế hoạch đã đối chiếu với bản này. Nếu #35 còn đổi trước khi bàn giao, FE-1 đối chiếu lại bảng mã lỗi, message và DTO trước khi viết `postpaid.model.ts` và `postpaid-errors.ts`.

| Mục | Kế hoạch FE dùng                                                                                                                      | Bản #35                                                           | Kết quả                                                                                                                                                                                         |
| --- | ------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| K1  | Base tương đối qua proxy, không CORS                                                                                                  | "Danh tính và quyền", đoạn "Gọi API từ FE"                        | Khớp                                                                                                                                                                                            |
| K8  | Preview, summary bị từ chối; preview bảng rỗng trả 200; lưu kỳ rỗng trả `NoPurchaseOrders`                                            | Mục Chốt công nợ, Thanh toán, bảng Lỗi và "Thứ tự kiểm tra"       | Khớp. FE thêm: không tự cộng `version`, luôn gửi `version` của lần đọc gần nhất                                                                                                                 |
| K9  | File tạm của actor khác → 404 `DocumentNotFound`, field `documentIds` khi gắn                                                         | Mục Bảng kê và bảng Lỗi                                           | Khớp. `DELETE` file đã gắn trả 409 `DocumentAlreadyAttached`; FE không gọi `DELETE` cho file đã gắn                                                                                             |
| K12 | `downloadUrl` từ gốc; `*By` là `ActorRef`, `updatedBy` nullable; `Content-Disposition` có `filename` và `filename*`; `paidAt` gửi `Z` | Quy ước chung, bảng nullability `ActorRef`, Xuất báo cáo, Bảng kê | Khớp. HĐ ghi thêm: thời điểm trả về luôn `Z`, FE hiển thị theo `Asia/Ho_Chi_Minh`; `paidAt` thiếu offset trả 400 `Validation.Failed`. Kế hoạch đã đổi các hàm định dạng sang `Asia/Ho_Chi_Minh` |
| D21 | Khối cọc và `overduePeriodCount` trên mọi năm; `year` chỉ lọc ba thẻ, bảng tháng và bảng kỳ của file xuất                             | "Phạm vi năm", Nhánh B, Xuất báo cáo, Giả định 4                  | Khớp                                                                                                                                                                                            |
| D22 | `open-period = null` thì không có thẻ; kỳ 0 PO có `availableActions=[]`, tổng `-`                                                     | Kỳ Chưa chốt, Danh sách tháng, Giả định 6                         | Khớp. Preview tạo mới với kỳ 0 PO trả `NothingToClose`; FE không mở được modal vì không có action `close`                                                                                       |
| D23 | Dọn file tạm chỉ khi xác nhận huỷ; tiếp tục nhập không gọi API; file đã gắn chỉ gỡ khi lưu                                            | Bảng kê, đoạn "Dọn file tạm"                                      | Khớp                                                                                                                                                                                            |
| D24 | `content` đã điền giá trị thật                                                                                                        | Lịch sử hoạt động, Thông báo                                      | Khớp                                                                                                                                                                                            |
| D25 | Message tự đặt chấp nhận như HĐ; FE map theo mã lỗi và field                                                                          | Quy ước chung, mục Lỗi                                            | Khớp                                                                                                                                                                                            |

### Điểm phối hợp với Acceptance

- Upload đang chạy lúc người dùng xác nhận huỷ: dọn các ID trả về muộn theo mục "Huỷ form và xác nhận huỷ". Hạn 24 giờ áp dụng nếu FE không nhận được ID.
- SC-03 không đặt nhãn nút. FE dùng "Tiếp tục nhập" và "Xác nhận huỷ"; #37 dùng đúng hai nhãn này khi thêm bước xác nhận cho D10.
