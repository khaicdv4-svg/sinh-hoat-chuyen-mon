// Kiểm tra phần đối chiếu biên bản với văn bản chỉ đạo. Chạy: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { tinhTienDo } from "../src/lib/cong-van.ts";

const m = (id: string) => ({ id, title: "Tuần " + id, kind: "sinh_hoat", status: "open", meeting_date: null });

test("chỉ tính đề mục đã có nội dung", () => {
  const meetings = [m("1"), m("2")];
  const sections = [
    { id: "a", meeting_id: "1", key: "ncbh_b1" }, { id: "b", meeting_id: "1", key: "ncbh_b4" },
    { id: "c", meeting_id: "2", key: "ncbh_b4" }, { id: "d", meeting_id: "2", key: "sinh_hoat_cum" },
    { id: "e", meeting_id: "2", key: "cong_nghe_ai" },
  ];
  const td = tinhTienDo(meetings, sections, new Set(["a", "b", "d"]));
  assert.equal(td.ncbhXong, 1);
  assert.equal(td.ncbh[0].buoi.length, 1);
  assert.equal(td.cum.length, 1);
  assert.equal(td.nhom[2].buoi.length, 2); // nhóm 3 gồm ncbh_ và sinh_hoat_cum
  assert.equal(td.nhom[4].buoi.length, 0); // cong_nghe_ai chưa có nội dung
  assert.equal(td.tongBuoi, 2);
});

test("một buổi chỉ đếm một lần dù nhiều đề mục cùng nhóm", () => {
  const td = tinhTienDo([m("1")], [{ id: "a", meeting_id: "1", key: "cd_noi_dung" }, { id: "b", meeting_id: "1", key: "chia_se" }], new Set(["a", "b"]));
  assert.equal(td.nhom[2].buoi.length, 1);
});

test("mẫu của trường: buổi Bước 3–4 dùng ncbh_phan_tich và mục IV vận dụng", () => {
  const sections = [
    { id: "a", meeting_id: "1", key: "ncbh_b1" }, { id: "b", meeting_id: "1", key: "ncbh_b2" },
    { id: "c", meeting_id: "2", key: "ncbh_phan_tich" }, { id: "d", meeting_id: "2", key: "van_dung" },
    { id: "e", meeting_id: "3", key: "van_dung" }, // buổi thường có mục vận dụng: không tính là Bước 4
  ];
  const td = tinhTienDo([m("1"), m("2"), m("3")], sections, new Set(["a", "b", "c", "d", "e"]));
  assert.equal(td.ncbh[1].buoi.length, 1);
  assert.equal(td.ncbh[2].buoi.length, 1);
  assert.deepEqual(td.ncbh[3].buoi.map((x) => x.id), ["2"]);
  assert.equal(td.ncbhXong, 1);
});
