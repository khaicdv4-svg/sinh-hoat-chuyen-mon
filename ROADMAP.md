# Lộ trình phát triển

App sinh hoạt chuyên môn là dự án dài hạn. Làm theo thứ tự giai đoạn, xong phần móng rồi mới thêm tính năng lớn.
Đánh dấu `[x]` khi việc đã gộp vào `main`. Luật chung xem `SPEC.md`.

## Giai đoạn 1 — Làm móng (12/2026)

- [x] Rà soát toàn bộ app (04/12/2026)
- [x] SPEC.md, CLAUDE.md, AGENTS.md, ROADMAP.md
- [x] Sửa lỗi người chưa duyệt lọt vào danh sách tổ (migration 009)
- [x] Sửa lỗi "Hoàn chỉnh biên bản" bấm hai lần rồi hoàn tác bị lặp nội dung
- [x] Chặn chuyển ý kiến sang mục không có quyền ghi (migration 009)
- [x] Không gửi thư thông báo cho chính tổ trưởng
- [x] Nâng Next.js 15.5.29, vá lỗi bảo mật PostCSS
- [x] Bản Word đổi tiêu đề thành "NỘI DUNG SINH HOẠT CHUYÊN MÔN"
- [x] Kiểm thử tự động đầu tiên (`npm test`)
- [ ] **Chạy migration 009 trên Supabase**
- [ ] Xóa 6 nhánh cũ đã gộp vào `main`
- [ ] Thêm kiểm thử cho phân quyền và xuất Word

## Giai đoạn 2 — Giao diện riêng, dùng tốt trên điện thoại và máy tính

- [x] Bản sắc "Sổ chuyên môn": màu, chữ, logo, bộ biểu tượng
- [x] Menu mới: thanh bên trái (máy tính), thanh dưới và ngăn "Thêm" (điện thoại)
- [x] Trang Tổng quan: buổi họp tiếp theo, việc cần làm, lọc biên bản đang mở hoặc đã khóa
- [x] Trang Tiến độ – Báo cáo đối chiếu văn bản chỉ đạo
- [ ] Trang biên bản trên điện thoại: thanh thao tác cố định phía dưới (gửi ý kiến, nộp minh chứng), các mục gập mở được
- [ ] Gửi ý kiến bằng giọng nói trên điện thoại
- [ ] Cài như ứng dụng trên điện thoại (PWA: biểu tượng ngoài màn hình chính, mở toàn màn hình)
- [ ] Lịch sinh hoạt dạng lịch tháng trên máy tính

## Giai đoạn 3 — Bám sâu văn bản chỉ đạo

- [x] Đối chiếu 5 nhóm nội dung, nghiên cứu bài học 4 bước, sinh hoạt cụm (chỉ đọc)
- [x] **Bài nghiên cứu**: gắn môn, bài học hay chuyên đề, người dạy minh họa, các buổi đã làm; tiến độ 4 bước; đếm chỉ tiêu 2 bài mỗi môn (migration 010)
- [x] Xuất biên bản đầy đủ hoặc tùy chọn mục lớn
- [x] Ẩn mẫu trùng (NCBH 4 bước cũ, Phần đầu mọi buổi); tự ghi giai đoạn NCBH khi gắn mẫu
- [ ] **Chạy migration 010 trên Supabase**
- [ ] Trong biên bản: hiện "Thuộc bài nghiên cứu…" và gắn bài ngay tại biên bản
- [ ] Gom minh chứng hoạt động học của học sinh theo từng bài nghiên cứu
- [ ] **Kho học liệu và sản phẩm dùng chung** của tổ (học liệu số, câu hỏi, công cụ đánh giá), lọc theo môn, tuần
- [ ] **Sinh hoạt cụm chuyên môn**: lịch, nội dung chuẩn bị trước, người tham gia, sản phẩm dùng chung, việc vận dụng tại tổ
- [ ] **Báo cáo học kì, cuối năm**: AI tổng hợp từ các biên bản, xuất Word, không phải gõ lại
- [ ] Nhắc tổ trưởng khi một nhóm nội dung lâu chưa được sinh hoạt

## Giai đoạn 4 — Mở rộng

- [ ] Tách cơ sở dữ liệu riêng cho app (khi lên gói trả phí hoặc dữ liệu nhiều), bật sao lưu
- [ ] Nhiều tổ trong một trường: mỗi tổ có tổ trưởng, biên bản riêng; ban giám hiệu xem chung
- [ ] Ô "Sinh hoạt chuyên môn" trong Học mà vui mở sang app này (chỉ là đường dẫn)
- [ ] Đăng nhập chung với Học mà vui

## Việc cần thầy chốt

- Khi nhiều tổ cùng dùng: mỗi tổ một app riêng hay một app cho cả trường?
- Cán bộ quản lí, đại diện cụm có được góp ý vào biên bản không, hay chỉ xem?
- Danh sách môn để đếm bài nghiên cứu: hiện là 7 môn tổ 4 dạy (Tiếng Việt, Toán, Đạo đức, Khoa học, Lịch sử và Địa lí, Công nghệ, Hoạt động trải nghiệm). Có thêm hay bớt môn nào không?
