# SPEC — App Sinh hoạt chuyên môn (Tổ 4, Trường TH Trần Văn Ơn)

Bản đặc tả này là luật của dự án. Người hay AI nào sửa app cũng đọc hết trước khi làm, và làm đúng theo đây.
Muốn đổi một điều trong SPEC thì sửa SPEC trước, ghi rõ lý do, được thầy Khái đồng ý rồi mới sửa mã.

Cập nhật lần cuối: 04/12/2026 (lần 2: bài nghiên cứu, xuất tùy chọn).

---

## 1. App này để làm gì

Thay cuốn sổ biên bản giấy của tổ chuyên môn bằng một sổ điện tử dùng chung:

- Tổ trưởng lập lịch, mở biên bản cho từng buổi sinh hoạt (thường 2 tuần một buổi), điểm danh, ghi nội dung, khóa biên bản.
- Giáo viên gửi ý kiến trước và trong buổi họp, đóng góp minh chứng (ảnh, tệp, clip).
- AI giúp gom ý kiến, viết nháp, hoàn chỉnh câu chữ. Mọi thứ AI viết chỉ là đề xuất, người thật quyết định.
- Xuất ra Word đúng bố cục mẫu của trường, tiêu đề **NỘI DUNG SINH HOẠT CHUYÊN MÔN**.
- Theo dõi cả năm học có bám đúng văn bản chỉ đạo về sinh hoạt chuyên môn hay không.

## 2. Một bản duy nhất

- Repo `khaicdv4-svg/sinh-hoat-chuyen-mon` là **nơi duy nhất** chứa app này. Không sao chép app sang repo khác.
- Học mà vui (repo `hoc-ma-vui-nang-cap`, `giao-vien-chu-nhiem`) chỉ được có **một đường dẫn** mở sang app này, không chứa mã sinh hoạt chuyên môn.
- Nhánh `main` là bản đang chạy thật trên Vercel. Mỗi việc làm trên một nhánh riêng, xem bản thử (preview) rồi mới gộp. Gộp xong thì xóa nhánh.

## 3. Người dùng và quyền

Đăng nhập bằng Google. Tài khoản mới ở trạng thái **chờ duyệt** cho tới khi quản trị duyệt.

| Vai trò | Làm được |
|---|---|
| Tổ trưởng (`to_truong`) | Mọi việc: tạo, sửa, khóa, mở khóa biên bản; nhận hoặc bỏ ý kiến; dùng mọi chức năng AI; quản lí tư liệu, cài đặt AI; xuất Word |
| Quản trị (`is_admin`) | Duyệt tài khoản, đổi vai trò, quản lí danh sách thành viên tổ. Thường là tổ trưởng |
| Thư ký buổi họp | Giáo viên được chọn làm thư ký của một buổi: điểm danh, ghi ý kiến thay thành viên, ghi giờ kết thúc và biểu quyết |
| Giáo viên (`giao_vien`) | Xem biên bản, gửi ý kiến (chờ tổ trưởng nhận), ghi vào mục được giao, nộp minh chứng, AI chỉnh câu ý kiến của mình |
| Cán bộ quản lí (`quan_li`), đại diện cụm (`cum`) | Chỉ xem. Chưa dùng AI |
| Chờ duyệt, bị từ chối | Chỉ thấy trang chờ duyệt và khai hồ sơ. Tên **không** hiện trong danh sách tổ cho tới khi được duyệt |

Quyền được chặn ở **cơ sở dữ liệu** (Row Level Security của Supabase). Kiểm tra quyền ở giao diện chỉ để ẩn nút, không phải chốt chặn.

## 4. Các trang

| Đường dẫn | Nội dung | Ai thấy |
|---|---|---|
| `/` Tổng quan | Buổi họp tiếp theo, việc cần làm, danh sách biên bản cả năm, tóm tắt bám văn bản chỉ đạo | Thành viên đã duyệt |
| `/bien-ban/[id]` | Một biên bản: thông tin buổi họp, điểm danh, các mục I–V, ý kiến, minh chứng, AI, xem trước, xuất Word | Thành viên đã duyệt |
| `/bien-ban/moi` | Tạo biên bản từ khung mẫu | Tổ trưởng |
| `/lich-sinh-hoat` | Lịch cả năm, hình thức họp (trực tiếp, trực tuyến), gửi thông báo | Thành viên đã duyệt; sửa: tổ trưởng |
| `/thong-bao` | Thông báo trong app | Thành viên đã duyệt |
| `/thong-ke` Tiến độ – Báo cáo | Tình hình biên bản; đối chiếu với văn bản chỉ đạo (mục 6) | Thành viên đã duyệt |
| `/bai-nghien-cuu` Bài nghiên cứu | Mỗi bài học hoặc chuyên đề làm theo hướng nghiên cứu bài học: môn, người dạy minh họa, các buổi đã làm, tiến độ 4 bước, đếm theo môn | Xem: thành viên đã duyệt; sửa: tổ trưởng |
| `/ke-hoach`, `/van-ban-moi`, `/nguon-tu-lieu`, `/mau-bieu` | Tư liệu cho tổ và cho AI | Tổ trưởng |
| `/thanh-vien` | Danh sách thành viên tổ, duyệt tài khoản | Quản trị |
| `/cai-dat-ai` | Khóa AI, danh sách model, kỹ năng viết | Tổ trưởng |
| `/ho-so`, `/cho-duyet`, `/login` | Hồ sơ cá nhân, chờ duyệt, đăng nhập | Ai cũng vào được |

## 5. Luật nghiệp vụ không được phá

1. **Biên bản đã khóa thì không sửa được**, kể cả tổ trưởng. Muốn sửa phải mở khóa. Chặn bằng trigger trong cơ sở dữ liệu.
2. **AI chỉ đề xuất.** Nội dung AI viết nằm trong khung tím (`status = 'proposed'`) cho tới khi tổ trưởng bấm nhận. Riêng "Hoàn chỉnh biên bản" thay nội dung ngay nhưng giữ bản cũ để hoàn tác, và chỉ có **một lớp hoàn tác**: đã hoàn chỉnh thì phải hoàn tác trước rồi mới hoàn chỉnh lại.
3. **Ý kiến giáo viên** gửi lên ở trạng thái chờ (`pending`), tổ trưởng nhận, gộp hoặc bỏ. Thư ký ghi thay thì vào thẳng biên bản.
4. Giáo viên chỉ ghi dưới tên mình. Không chuyển ý kiến sang mục mình không có quyền ghi.
5. **Nghiên cứu bài học không xếp loại giờ dạy.** Không thêm chức năng chấm điểm, xếp loại giáo viên dạy minh họa. Lời nhắc AI phải giữ câu này.
6. **Không bịa.** AI chỉ dùng dữ liệu được đưa vào; thiếu thì để trống hoặc ghi rõ là chưa có.
7. Danh sách thành viên tổ quyết định phần thành phần, sĩ số, điểm danh trong biên bản. Chỉ thành viên `active = true` mới được tính. Người tự khai hồ sơ khi chưa được duyệt thì `active = false`.
8. Thành viên chuyển công tác thì bỏ dấu "Còn trong tổ", không xóa, để biên bản cũ vẫn giữ tên.
9. Bản Word giữ đúng bố cục mẫu của trường: A. Thành phần, B. Nội dung (I–IV), V. Biểu quyết và kết luận, chữ ký chủ trì và thư ký.
   Xuất có hai cách: **đầy đủ**, hoặc **tùy chọn** (tích các mục lớn I–IV cần xuất, mặc định tích sẵn mục đã có nội dung). Xuất tùy chọn thì phần đầu và mục Biểu quyết, kết luận luôn có, các mục lớn được đánh số lại cho liền mạch. Áp dụng cho Word, PDF, HTML, trọn gói và bản xem trước.
10. Viết tiếng Việt tự nhiên như người thật trong mọi chữ của app và lời nhắc AI. Không văn máy, không sáo rỗng.

## 6. Bám văn bản chỉ đạo năm học 2026-2027

Căn cứ: hướng dẫn tổ chức sinh hoạt chuyên môn và sinh hoạt cụm chuyên môn năm 2026 của Sở GDĐT TP.HCM, theo CV 4069/BGDĐT-GDPT ngày 01/7/2026 và Thông tư 15/2026/TT-BGDĐT ngày 24/3/2026.

App phản ánh văn bản ở ba chỗ: khung biên bản (các mục), lời nhắc AI và trang Tiến độ. Bảng đối chiếu nằm ở `src/lib/cong-van.ts`.

**Năm nhóm nội dung (mục II của hướng dẫn) và đề mục tương ứng:**

| Nhóm | Đề mục (key) |
|---|---|
| 1. Thực hiện chương trình, kế hoạch giáo dục, dạy học tích hợp | `chuong_trinh`, `nhiem_vu`, `danh_gia_nv`, `danh_gia_cm` |
| 2. Đổi mới phương pháp, kiểm tra đánh giá, hỗ trợ học sinh | `kt_danh_gia`, `chuong_trinh` |
| 3. Nghiên cứu bài học, chuyên đề, trao đổi kinh nghiệm | `ncbh_*`, `cd_*`, `chia_se`, `chuyen_tiep`, `sinh_hoat_cum` |
| 4. Học liệu số, ngân hàng câu hỏi, buổi thứ hai | `hoc_lieu_so`, `tai_lieu` |
| 5. Ứng dụng công nghệ số và AI có trách nhiệm | `cong_nghe_ai` |

**Ba khái niệm, hiểu cho đúng (theo hướng dẫn năm học 2026-2027):**
- *Sinh hoạt chuyên môn* là buổi sinh hoạt tổ định kì, chứa cả 5 nhóm nội dung. Mỗi buổi là một biên bản.
- *Sinh hoạt chuyên môn theo hướng nghiên cứu bài học* là **cách làm**, không phải loại họp riêng: đi đủ 4 bước (xây dựng bài, dạy minh họa, phân tích từ minh chứng hoạt động học của học sinh, vận dụng), thường trải trên 2 buổi.
- *Sinh hoạt chuyên đề* là **nội dung** thuộc nhóm 3. Chuyên đề làm đủ 4 bước thì được tính là một bài nghiên cứu; chỉ trình bày, trao đổi thì là một mục sinh hoạt bình thường.

Trong app: biên bản là buổi họp; **Bài nghiên cứu** (`shcm_lessons`) là một bài học hoặc chuyên đề, gắn môn và các buổi đã làm (`shcm_lesson_meetings`). Bước của bài lấy từ đề mục đã có nội dung trong các buổi gắn với bài: Bước 1 `ncbh_b1`; Bước 2 `ncbh_b2`; Bước 3 `ncbh_b3`, `ncbh_phan_tich`, `ncbh_y_kien`; Bước 4 `ncbh_b4` hoặc mục IV `van_dung` của chính buổi phân tích. Bài **xong** khi có Bước 3 hoặc Bước 4.

**Chỉ tiêu tối thiểu một năm:** mỗi môn 2 bài nghiên cứu, đếm đủ 13 môn học và hoạt động giáo dục bắt buộc ở tiểu học (`MON_HOC` trong `src/lib/cong-van.ts`); sinh hoạt cụm ít nhất 2 lần.

**Mẫu đề mục:** dùng khung của trường (`khung_sh`), `ncbh_12`, `ncbh_34`, `chuyen_de`, `tai_lieu`, `thong_nhat_de`, `ket_luan`. Hai mẫu cũ trùng (`ncbh` 4 bước, `base_dau`) bị ẩn khi chọn (`HIDDEN_TEMPLATE_KEYS`), dữ liệu cũ vẫn giữ. Gắn mẫu `ncbh_12`, `ncbh_34` thì app tự ghi giai đoạn ở đầu biên bản nếu còn trống. Mục "Công tác chủ nhiệm" giữ vì có trong mẫu biên bản của trường.

**Tinh thần phải giữ khi thêm chức năng:**
- Lấy sự tiến bộ của học sinh làm thước đo; phân tích dựa trên minh chứng, không nhận xét cảm tính.
- **Không phát sinh hồ sơ, sổ sách, báo cáo không cần thiết.** Chức năng mới phải bớt việc cho giáo viên, không thêm việc.
- Ưu tiên lưu trữ, chia sẻ trên môi trường số; dùng AI có trách nhiệm, bảo vệ dữ liệu cá nhân.

Khi có văn bản chỉ đạo mới: cập nhật mục này, `src/lib/cong-van.ts`, khung mẫu (migration mới) và lời nhắc AI cùng lúc.

## 7. Giao diện

**Bản sắc "Sổ chuyên môn":** nền giấy ngà, chữ màu mực xanh đậm, tiêu đề dùng chữ có chân (Noto Serif) như văn bản, chữ thường dùng Be Vietnam Pro. Biểu tượng nét mảnh trong `src/components/Icon.tsx`, không dùng emoji ở menu và trang chủ.

**Màu có nghĩa, không dùng lẫn:**
- Xanh mực (`--brand`): nút chính, mục đang chọn.
- Đỏ bút chấm (`--mark`): việc cần làm, quá hạn, còn thiếu.
- Xanh lá (`--ok`): đã xong, đã khóa.
- **Tím chỉ dành cho AI** (khung đề xuất, nút AI). Không dùng tím cho việc khác.

**Máy tính (từ 1024px):** thanh menu bên trái chia nhóm Sinh hoạt tổ, Theo văn bản chỉ đạo (Tiến độ, Bài nghiên cứu), Tư liệu, Quản lí. Trang chủ hai cột.
**Điện thoại, máy tính bảng:** thanh trên gọn (tên app, chuông), thanh dưới tối đa 5 ô (Tổng quan, Lịch, Tạo mới cho tổ trưởng, Tiến độ, Thêm). Mục ít dùng nằm trong ngăn "Thêm".

**Bắt buộc khi sửa giao diện:**
- Không tràn ngang ở bề rộng 390px. Bảng rộng thì cuộn trong khung của nó.
- Nút, ô bấm cao tối thiểu 40px trên màn hình cảm ứng.
- Màu lấy từ biến CSS trong `globals.css`, không ghi mã màu cứng trong component (trừ màu trắng trên nền màu nhấn).
- Giữ nút "Màu, cỡ chữ" cho thầy cô lớn tuổi chỉnh cỡ chữ.
- Lớp CSS tự viết trong `globals.css` thắng lớp Tailwind (`hidden`, `lg:hidden`…). Đừng đặt `display` cho lớp tự viết nếu phần tử đó còn được ẩn hiện bằng Tailwind; đặt trong `@media` như `.mobilebar`.

## 8. Kỹ thuật

- Next.js 15 (App Router), React 19, Tailwind 4, Supabase (Postgres, Auth Google, Storage), xuất Word bằng `docx`.
- AI: Anthropic hoặc cổng chuẩn OpenAI, cấu hình ở trang Cài đặt AI. Khóa lưu trong bảng `shcm_settings`, chỉ đọc bằng khóa service role trên máy chủ. Mỗi người có giới hạn lượt AI mỗi ngày.
- Cơ sở dữ liệu: **tạm dùng chung** dự án Supabase `hoc-ma-vui-dev` với Học mà vui (gói miễn phí), mọi bảng có tiền tố `shcm_`. Không đụng bảng không có tiền tố này.
- Bản chạy thật: Vercel, vùng `sin1`, tự cập nhật khi `main` thay đổi.

**Biến môi trường:** xem `.env.example`. `SUPABASE_SERVICE_ROLE_KEY`, `ANTHROPIC_API_KEY`, `RESEND_API_KEY` chỉ đặt trên Vercel, không bao giờ ghi vào mã hay gửi xuống trình duyệt.

**Cơ sở dữ liệu thay đổi bằng migration:**
- Mỗi thay đổi là một file mới `supabase/migrations/0NN_shcm_ten_ngan.sql`, đánh số tiếp theo.
- **Không sửa file migration đã chạy.** Muốn đổi thì viết file mới.
- Bảng mới phải bật RLS và có chính sách cho từng thao tác.
- Migration chạy tay trong Supabase › SQL Editor. Mã mới phải chạy được cả khi migration chưa chạy (hoặc ghi rõ trong PR là phải chạy trước).

| Migration | Nội dung | Trạng thái |
|---|---|---|
| 001–008 | Khởi tạo, mẫu trường, ý kiến, nội dung công văn, hồ sơ, nguồn tư liệu, lịch – thông báo – biểu mẫu, biên bản 5 mục | Đã chạy |
| 009 | Sửa lỗi rà soát 12/2026: người chưa duyệt không vào danh sách tổ; duyệt/từ chối bật tắt tên trong tổ; chặn chuyển ý kiến sang mục không có quyền | **Chờ chạy** |
| 010 | Bảng bài nghiên cứu `shcm_lessons`, `shcm_lesson_meetings` (chỉ thêm bảng mới) | **Chờ chạy** |

## 9. Quy trình sửa app

1. Đọc SPEC này và `ROADMAP.md`. Xác định việc nằm ở giai đoạn nào.
2. Tạo nhánh mới từ `main`, đặt tên tiếng Việt không dấu, ví dụ `sua-loi-xuat-word`.
3. Sửa nhỏ, đúng chỗ. Xác định nguyên nhân trước khi sửa.
4. Kiểm tra trước khi gộp:
   - `npm run typecheck` không lỗi
   - `npm test` đạt
   - `npm run build` đạt
   - Xem bản preview trên điện thoại (390px) và máy tính (1366px): không tràn ngang, không lỗi trong console
5. Mở Pull Request, ghi: đổi gì, vì sao, migration nào cần chạy, đã kiểm tra gì. Thầy Khái duyệt rồi mới gộp vào `main`.
6. Cập nhật SPEC (nếu đổi luật, trang, quyền) và đánh dấu việc trong ROADMAP.
