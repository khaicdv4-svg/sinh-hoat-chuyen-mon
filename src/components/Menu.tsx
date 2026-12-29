"use client";
import { useEffect, useRef, useState } from "react";

/** Nút ⋯ mở các việc ít dùng, để màn hình chính chỉ còn việc hay làm. */
export default function Menu({ label = "Thêm lựa chọn", text = "⋯", up = false, children }: { label?: string; text?: string; up?: boolean; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const out = (e: MouseEvent) => { if (box.current && !box.current.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", out);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", out); document.removeEventListener("keydown", esc); };
  }, [open]);
  return (
    <div className="relative shrink-0" ref={box}>
      <button type="button" className="btn btn-sm" aria-label={label} aria-expanded={open} onClick={() => setOpen(!open)}>{text}</button>
      {open && <div className={`menu ${up ? "menu-up" : ""}`} onClick={() => setOpen(false)}>{children}</div>}
    </div>
  );
}
