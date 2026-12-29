"use client";
import { useActionState, useState, useTransition } from "react";
import { listGatewayModels, saveAiSettings, testAi, type AiFormState } from "@/app/cai-dat-ai/actions";
import type { AiModelEntry } from "@/lib/ai-config";
import { PRESETS, type AiPreset } from "@/lib/ai-presets";

const input = "input text-sm";
type Found = { model: string; kind: "anthropic" | "openai"; baseUrl: string };

export default function AiSettingsForm({
  keyTail, models: initial, defaultIdx: d0, routeNhe: n0, routeTep: t0, hasDb, hasEnvKey,
}: {
  keyTail: string; models: AiModelEntry[]; defaultIdx: number; routeNhe: number; routeTep: number; hasDb: boolean; hasEnvKey: boolean;
}) {
  const [models, setModels] = useState<AiModelEntry[]>(initial);
  const [defaultIdx, setDefaultIdx] = useState(d0);
  const [routeNhe, setRouteNhe] = useState(n0);
  const [routeTep, setRouteTep] = useState(t0);
  const [saveState, saveAction, saving] = useActionState<AiFormState, FormData>(saveAiSettings, null);
  const [tests, setTests] = useState<Record<string, AiFormState>>({});
  const [testing, startTest] = useTransition();
  const [testingId, setTestingId] = useState("");

  const [editIdx, setEditIdx] = useState(-1);
  const [found, setFound] = useState<Found[] | null>(null);
  const [foundMsg, setFoundMsg] = useState("");
  const [loading, startLoad] = useTransition();

  const load = () => startLoad(async () => {
    const r = await listGatewayModels();
    if (r.ok) { setFound(r.models); setFoundMsg(`Cổng đang có ${r.models.length} mô hình.`); } else setFoundMsg(r.message);
  });
  // Tên dễ đọc và giá lấy từ danh sách sẵn có, model lạ thì hiện nguyên mã.
  const choices: AiPreset[] = (found ? found.map((f) => ({ ...f, label: PRESETS.find((p) => p.model === f.model)?.label ?? f.model.replace(/^pro\//, "") })) : PRESETS)
    .filter((p) => !models.some((m) => m.model === p.model));

  const patch = (i: number, p: Partial<AiModelEntry>) => setModels((a) => a.map((m, k) => (k === i ? { ...m, ...p } : m)));
  const remove = (i: number) => {
    if (models.length <= 1) return;
    setEditIdx(-1);
    setModels((a) => a.filter((_, k) => k !== i));
    const fix = (v: number) => (v === i ? -1 : v > i ? v - 1 : v);
    setDefaultIdx((v) => Math.max(0, fix(v)));
    setRouteNhe(fix);
    setRouteTep(fix);
  };
  const add = (p?: AiPreset) => {
    if (!p) setEditIdx(models.length);
    setModels((a) => [...a, { id: `new${a.length + 1}`, label: p?.label ?? "", model: p?.model ?? "", kind: p?.kind ?? "anthropic", baseUrl: p?.baseUrl ?? "https://apilit.dev" }]);
  };

  const runTest = (m: AiModelEntry) => {
    setTestingId(m.id);
    startTest(async () => {
      const r = await testAi(m.id);
      setTests((t) => ({ ...t, [m.id]: r }));
    });
  };

  const pick = (name: string, label: string, value: number, set: (n: number) => void, inherit: boolean) => (
    <label className="grid grid-cols-[5.5rem_minmax(0,1fr)] items-center gap-2 text-sm">
      <span>{label}</span>
      <select name={name} value={value} onChange={(e) => set(Number(e.target.value))} className={input}>
        {inherit && <option value={-1}>Như trên</option>}
        {models.map((m, i) => <option key={i} value={i}>{m.label || m.model || `Mô hình ${i + 1}`}</option>)}
      </select>
    </label>
  );

  return (
    <form action={saveAction} className="grid gap-4">
      {!hasDb && (
        <p className="rounded border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
          Chưa lưu được trong app: Vercel còn thiếu biến SUPABASE_SERVICE_ROLE_KEY.
        </p>
      )}

      <section className="card grid gap-2 p-4">
        <label className="font-semibold" htmlFor="apiKey">Khóa API</label>
        <input id="apiKey" name="apiKey" type="password" autoComplete="off" className={input}
          placeholder={keyTail ? `Đã lưu ••••${keyTail}, để trống nếu giữ nguyên` : hasEnvKey ? "Đang dùng khóa trên Vercel" : "Dán khóa API vào đây"} />
      </section>

      <section className="card grid gap-3 p-4">
        <h2 className="font-semibold">Dùng mô hình nào</h2>
        {pick("defaultIdx", "Chung", defaultIdx, setDefaultIdx, false)}
        {pick("routeNhe", "Sửa câu", routeNhe, setRouteNhe, true)}
        {pick("routeTep", "Đọc tệp", routeTep, setRouteTep, true)}
      </section>

      <section className="card p-4">
        <h2 className="mb-1 font-semibold">Mô hình</h2>
        {models.map((m, i) => (
          <div key={i} className="border-t border-[var(--line)] py-2 first-of-type:border-0">
            <div className="flex items-center gap-2">
              <span className="min-w-0 flex-1 truncate font-medium">{m.label || m.model || "Mô hình mới"}</span>
              <button type="button" className="btn btn-sm" disabled={testing || m.id.startsWith("new")} title={m.id.startsWith("new") ? "Lưu trước rồi thử" : undefined} onClick={() => runTest(m)}>
                {testing && testingId === m.id ? "Đang thử…" : "Thử"}
              </button>
              <button type="button" className="btn btn-sm" aria-label={`Sửa ${m.label || m.model}`} aria-expanded={editIdx === i} onClick={() => setEditIdx(editIdx === i ? -1 : i)}>✏️</button>
            </div>
            {tests[m.id] && <p className={`mt-1 text-sm ${tests[m.id]!.ok ? "text-green-700" : "text-red-700"}`}>{tests[m.id]!.message}</p>}
            {editIdx === i && (
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                <input aria-label="Tên gọi" value={m.label} onChange={(e) => patch(i, { label: e.target.value })} placeholder="Tên gọi" className={input} />
                <input aria-label="Mã mô hình" value={m.model} onChange={(e) => patch(i, { model: e.target.value })} placeholder="Mã mô hình (pro/gpt-5.6-luna)" className={input} />
                <select aria-label="Chuẩn kết nối" value={m.kind} onChange={(e) => patch(i, { kind: e.target.value as "anthropic" | "openai" })} className={input}>
                  <option value="anthropic">Chuẩn Anthropic (cổng không có /v1)</option>
                  <option value="openai">Chuẩn OpenAI (cổng có /v1)</option>
                </select>
                <input aria-label="Địa chỉ cổng" value={m.baseUrl} onChange={(e) => patch(i, { baseUrl: e.target.value })} placeholder="Địa chỉ cổng (https://…)" className={input} />
                <button type="button" className="btn btn-sm btn-danger justify-self-start" disabled={models.length <= 1} onClick={() => remove(i)}>🗑 Xóa mô hình</button>
              </div>
            )}
          </div>
        ))}
        <div className="mt-2 flex flex-wrap items-center gap-2 border-t border-[var(--line)] pt-3">
          <select className="input min-w-0 flex-1 basis-52 text-sm" aria-label="Thêm mô hình" value=""
            onChange={(e) => { if (e.target.value === "*") add(); else { const p = choices.find((x) => x.model === e.target.value); if (p) add(p); } }}>
            <option value="">+ Thêm mô hình…</option>
            {choices.map((p) => <option key={p.model} value={p.model}>{p.label}</option>)}
            <option value="*">Tự nhập…</option>
          </select>
          <button type="button" className="btn btn-sm" disabled={loading} onClick={load}>{loading ? "Đang tìm…" : "🔄 Tìm mô hình mới"}</button>
        </div>
        {foundMsg && <p className="mt-2 text-sm text-gray-600">{foundMsg}</p>}
      </section>

      <input type="hidden" name="models" value={JSON.stringify(models)} />
      <div className="flex flex-wrap items-center gap-3">
        <button className="btn btn-primary" disabled={saving}>{saving ? "Đang lưu…" : "Lưu"}</button>
        {saveState && <span className={`text-sm ${saveState.ok ? "text-green-700" : "text-red-700"}`}>{saveState.message}</span>}
      </div>
    </form>
  );
}
