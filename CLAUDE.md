# Hướng dẫn cho AI làm việc trong repo này

App Sinh hoạt chuyên môn của Tổ 4, Trường TH Trần Văn Ơn (TP.HCM). Chủ dự án: thầy Võ Việt Khái, tổ trưởng.
Thầy không chuyên lập trình: báo cáo ngắn, dễ hiểu, khi cần thầy làm gì thì hướng dẫn từng bước.

## Đọc trước khi làm
1. `SPEC.md`: luật của dự án. Làm sai SPEC là làm sai, dù mã chạy được.
2. `ROADMAP.md`: việc đang ở giai đoạn nào, việc nào thầy chưa chốt.

## Luật bắt buộc
- Repo này là bản duy nhất của app. Không chép app sang repo khác.
- Không sửa, push thẳng hay gộp vào `main`. Làm trên nhánh riêng, mở Pull Request.
- Không sửa file migration đã chạy. Thay đổi cơ sở dữ liệu thì viết file mới, đánh số tiếp, bảng mới phải bật RLS. Không tự chạy SQL trên Supabase thật.
- Không đưa khóa, mật khẩu, dữ liệu thật của giáo viên hay học sinh vào mã, kiểm thử hay nhật ký.
- Kết quả AI trong app luôn là đề xuất (khung tím) chờ người duyệt. Nghiên cứu bài học không xếp loại giờ dạy.
- Màu tím chỉ dành cho AI. Màu lấy từ biến CSS trong `src/app/globals.css`.
- Chữ trong app và lời nhắc AI: tiếng Việt tự nhiên như người thật viết, ngắn, không văn máy.
- Sửa nhỏ, đúng chỗ. Sửa hai lần chưa được thì dừng, báo bằng chứng.

## Lệnh
```
npm install
npm run dev         # chạy thử ở máy
npm run typecheck   # kiểm tra kiểu
npm test            # kiểm thử tự động
npm run build       # dựng bản chạy thật
```
Trước khi mở Pull Request: cả ba lệnh typecheck, test, build phải đạt; xem giao diện ở bề rộng 390px và 1366px.

## Báo cáo sau mỗi lần làm
Ngắn gọn: đã đổi gì, ở file nào, kiểm tra ra sao, migration nào thầy cần chạy, việc còn lại.
