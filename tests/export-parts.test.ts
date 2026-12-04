// Kiểm tra xuất tùy chọn. Chạy: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { exportOptions, keepSection, parseParts, partCode, renumberLabel } from "../src/lib/export-parts.ts";

const S = [
  { key: "danh_gia_cm", part: "I. ĐÁNH GIÁ VIỆC THỰC HIỆN NHIỆM VỤ {truoc}", title: "Công tác chuyên môn" },
  { key: "ncbh_b1", part: "II. SINH HOẠT CHUYÊN MÔN {tuan}", title: "Xây dựng bài học" },
  { key: "ncbh_b2", part: "II. SINH HOẠT CHUYÊN MÔN {tuan}", title: "Dạy minh họa" },
  { key: "van_ban", part: "III. SINH HOẠT VĂN BẢN, SINH HOẠT CHUYÊN ĐỀ", title: "Văn bản mới" },
  { key: "ket_luan", part: "C. BIỂU QUYẾT VÀ KẾT LUẬN", title: "Nội dung thống nhất" },
  { key: "tai_lieu", part: null, title: "Giới thiệu tài liệu" },
];

test("mỗi mục lớn là một lựa chọn, mục biểu quyết luôn xuất", () => {
  const o = exportOptions(S, (s) => s.key === "ncbh_b2", (p) => p);
  assert.deepEqual(o.map((x) => x.code), ["I", "II", "III", "k:tai_lieu"]);
  assert.deepEqual(o.map((x) => x.hasContent), [false, true, false, false]);
  assert.equal(partCode(S[4]), null);
});

test("lọc theo lựa chọn", () => {
  const keep = parseParts("II,k:tai_lieu");
  assert.deepEqual(S.filter((s) => keepSection(s, keep)).map((s) => s.key), ["ncbh_b1", "ncbh_b2", "ket_luan", "tai_lieu"]);
  assert.equal(parseParts(""), null);
  assert.equal(parseParts("abc;drop"), null);
});

test("đánh lại số La Mã", () => {
  assert.equal(renumberLabel("III. SINH HOẠT VĂN BẢN", 2), "II. SINH HOẠT VĂN BẢN");
  assert.equal(renumberLabel("IV. VẬN DỤNG", 4), "IV. VẬN DỤNG");
});
