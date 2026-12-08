# Quy ước giao diện front-end

- Dựng giao diện theo frame Figma của từng màn hình, gồm bố cục, khoảng cách, kiểu chữ, màu sắc và các trạng thái được thiết kế.
- Dùng Spartan UI (Helm Nova) làm nền tảng component. Tái sử dụng các component dùng chung trong `src/app/components/` khi có component phù hợp.
- Khi kiểu mặc định của Spartan khác Figma, tùy chỉnh giao diện của component theo Figma và giữ hành vi tương tác, điều hướng bàn phím và quản lý focus của component.

## Tra cứu mã nguồn

Ưu tiên CodeGraph MCP (`codegraph_explore`) khi tìm hiểu mã, lần theo luồng gọi hoặc xem thay đổi ảnh hưởng đến đâu. Truy vấn repo hoặc worktree đang làm. Dùng `rg` khi tìm chuỗi chính xác và đọc file trực tiếp khi index thiếu, đã cũ hoặc chưa bao phủ mã liên quan.
