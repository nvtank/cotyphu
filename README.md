# Cờ Tỷ Phú 3D · Giáng Sinh Việt Nam

Game bàn cờ 32 ô Việt Nam. Chơi với 1–3 bot, chuyền lượt trên cùng máy với 2–4 người, hoặc mời đủ 4 người vào phòng online.

```sh
npm install
npm run dev
```

Mở địa chỉ localhost do Vite in ra. Mở menu **⋯** rồi chọn **Ván mới** để bắt đầu ván chung máy hoặc **Sảnh online** để tạo phòng và sao chép liên kết mời. Mỗi người chọn một chibi, phụ kiện và bấm sẵn sàng. Máy chủ chỉ nhận lệnh bắt đầu từ chủ phòng khi cả 4 người đã sẵn sàng.

Sảnh toàn màn hình hiển thị cả bốn nhân vật 3D. Kéo để xoay nhân vật. Chạm vào một ô trên bàn cờ để xem thẻ thành phố, giá mua, giá thuê và quyền lợi. Cạnh mỗi người chơi, một đồng vàng biểu thị mỗi 100K tiền mặt, làm tròn lên và hiển thị tối đa 30 đồng. Thẻ luôn ghi số dư chính xác.

Chat hỗ trợ tin nhắn chữ và ghi âm bằng mic tối đa 30 giây, có thể phát lại trong phòng. Mic cần HTTPS hoặc localhost và quyền truy cập từ trình duyệt. Khi âm thanh được bật, game tổng hợp nhạc và hiệu ứng bằng Web Audio API.

## Luật kinh tế

Mỗi người bắt đầu với 1.500K và Quỹ Cây Thông có 500K. Phí xây mặc định bằng một nửa giá mua. Tiền thuê thành phố ở cấp 0–4 lần lượt bằng 22%, 45%, 85%, 130% và 200% giá mua. Tiền thuê khu nghỉ dưỡng là 80K cho mỗi khu nghỉ dưỡng cùng chủ. Lễ Hội Giáng Sinh tăng gấp đôi tiền thuê của ô được chọn. Ô Sa Pa miễn đóng băng tiền thuê. Ở ô đủ điều kiện, người chơi có thể trả tiền thuê hoặc mua lại với giá bằng 1,5 lần giá mua. Dừng đúng Bắt Đầu qua lượt thường hoặc Tốc Hành nhận 500K và một lượt nâng cấp miễn phí.

Hai viên xúc xắc dùng Web Crypto và rejection sampling. **Fair Log** hiển thị lịch sử và số lần xuất hiện của từng mặt.

## Build và triển khai

```sh
npm run build
```

Vite phục vụ cả giao diện và WebSocket ở `/rooms` khi chạy dev. Bản build trên Vercel chạy giao diện Vite và WebSocket Function ở `/api/rooms`. Bật Fluid compute và nối kho trạng thái dùng chung để phòng tồn tại qua các instance hoặc kết nối lại. Các tùy chọn lưu trữ được mô tả bên dưới. Trên máy phát triển mặc định dùng bộ nhớ của tiến trình.

- Vercel Blob riêng tư. Liên kết Blob store vào dự án để có `BLOB_READ_WRITE_TOKEN`, hoặc cấp `BLOB_STORE_ID` và bật OIDC. Kho Blob đồng bộ snapshot giữa các instance bằng ETag và giữ trạng thái phòng hoạt động trong 24 giờ.
- Upstash Redis REST. Đặt `UPSTASH_REDIS_REST_URL` và `UPSTASH_REDIS_REST_TOKEN` cho triển khai ưu tiên Redis.
