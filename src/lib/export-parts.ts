/**
 * Xuất tùy chọn: chọn các mục lớn (I, II, III, IV) cần đưa vào biên bản.
 * Phần đầu (thời gian, thành phần) và mục Biểu quyết, kết luận luôn có.
 * Biên bản không chia mục lớn (biên bản khác) thì mỗi đề mục là một lựa chọn.
 */
// Không import file khác để chạy kiểm thử trực tiếp bằng Node. Giữ khớp với isVotePart (markers.ts) và roman (format.ts).
const isVotePart = (part: string | null | undefined) => !!part && /^(C|V)\.\s*BIỂU QUYẾT/i.test(part.trim());
const roman = (n: number) =>
  [[10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]].reduce((acc, [v, r]) => {
    let out = acc.s, k = acc.n;
    while (k >= (v as number)) { out += r; k -= v as number; }
    return { s: out, n: k };
  }, { s: "", n: n }).s;

type Sec = { key: string; part: string | null; title: string };

/** Mã của mục lớn: "I", "II"…; đề mục không thuộc mục lớn thì "k:<key>"; mục biểu quyết thì null (luôn xuất). */
export function partCode(s: Sec): string | null {
  if (isVotePart(s.part)) return null;
  const m = s.part?.trim().match(/^([IVX]+)\./);
  return m ? m[1] : `k:${s.key}`;
}

export type ExportOption = { code: string; label: string; hasContent: boolean };

/** Các lựa chọn theo đúng thứ tự trong biên bản. */
export function exportOptions(sections: Sec[], filled: (s: Sec) => boolean, label: (part: string) => string): ExportOption[] {
  const out: ExportOption[] = [];
  for (const s of sections) {
    const code = partCode(s);
    if (!code) continue;
    const has = filled(s);
    const hit = out.find((o) => o.code === code);
    if (hit) { hit.hasContent ||= has; continue; }
    out.push({ code, label: code.startsWith("k:") ? s.title : label(s.part ?? ""), hasContent: has });
  }
  return out;
}

/** Đọc tham số ?parts=I,III,k:tai_lieu. Không có hoặc rỗng thì xuất đầy đủ (null). */
export function parseParts(param: string | null): Set<string> | null {
  if (!param) return null;
  const list = param.split(",").map((x) => x.trim()).filter((x) => /^([IVX]+|k:[a-z0-9_]+)$/.test(x));
  return list.length ? new Set(list) : null;
}

export function keepSection(s: Sec, keep: Set<string> | null): boolean {
  if (!keep) return true;
  const code = partCode(s);
  return code === null || keep.has(code);
}

/** Đánh lại số La Mã cho mục lớn khi có mục bị bỏ: "III. SINH HOẠT…" thành "II. SINH HOẠT…". */
export function renumberLabel(label: string, n: number): string {
  return label.replace(/^\s*[IVX]+\./, `${roman(n)}.`);
}
