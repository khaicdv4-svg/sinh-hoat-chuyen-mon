"use client";
import { useEffect, useRef, useState } from "react";

type Rec = {
  lang: string; continuous: boolean; interimResults: boolean; start: () => void; stop: () => void; abort: () => void;
  onresult: ((e: { resultIndex: number; results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null; onend: (() => void) | null;
};

/** Nói thay gõ: trình duyệt nghe tiếng Việt rồi thêm chữ vào ô đang viết. Trình duyệt không hỗ trợ thì nút tự ẩn. */
export default function VoiceButton({ onText, onError }: { onText: (t: string) => void; onError?: (m: string) => void }) {
  const [able, setAble] = useState(false);
  const [on, setOn] = useState(false);
  const rec = useRef<Rec | null>(null);
  const send = useRef(onText);
  send.current = onText;

  useEffect(() => {
    const w = window as unknown as Record<string, unknown>;
    setAble(!!(w.SpeechRecognition || w.webkitSpeechRecognition));
    return () => { if (rec.current) { rec.current.onend = null; rec.current.abort(); } };
  }, []);

  function toggle() {
    if (on) { rec.current?.stop(); return; }
    const w = window as unknown as Record<string, new () => Rec>;
    const r = new (w.SpeechRecognition || w.webkitSpeechRecognition)();
    r.lang = "vi-VN"; r.continuous = true; r.interimResults = false;
    r.onresult = (e) => {
      for (let i = e.resultIndex; i < e.results.length; i++) {
        if (e.results[i].isFinal) { const t = e.results[i][0].transcript.trim(); if (t) send.current(t); }
      }
    };
    r.onerror = (e) => {
      if (e.error === "not-allowed" || e.error === "service-not-allowed") onError?.("Trình duyệt chưa cho dùng micro. Bật quyền micro cho trang này rồi thử lại.");
      else if (e.error !== "no-speech" && e.error !== "aborted") onError?.("Chưa nghe được, thử lại giúp.");
    };
    r.onend = () => { setOn(false); rec.current = null; };
    rec.current = r;
    try { r.start(); setOn(true); } catch { onError?.("Chưa mở được micro, thử lại giúp."); }
  }

  if (!able) return null;
  return (
    <button type="button" className={`btn btn-sm ${on ? "btn-rec" : ""}`} aria-pressed={on} aria-label={on ? "Dừng nói" : "Nói thay gõ"} onClick={toggle}>
      {on ? "■ Dừng" : "🎤 Nói"}
    </button>
  );
}
