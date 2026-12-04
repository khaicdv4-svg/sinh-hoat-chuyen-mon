/** Biểu tượng của app: cuốn sổ mở trên nền màu nhấn, dải đánh dấu đỏ như bút chấm của thầy cô. Vẽ SVG nên ăn theo màu giao diện. */
export default function Logo({ size = 44 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" role="img" aria-label="Sổ sinh hoạt chuyên môn" className="shrink-0">
      <rect x="1" y="1" width="46" height="46" rx="12" fill="var(--brand)" />
      <path d="M24 15c-3.5-2.4-8.6-3-13-1.6v20c4.4-1.4 9.5-.8 13 1.6z" fill="#fff" />
      <path d="M24 15c3.5-2.4 8.6-3 13-1.6v20c-4.4-1.4-9.5-.8-13 1.6z" fill="#fff" opacity=".88" />
      <path d="M14 19.5c2.6-.6 5.4-.3 7.5.7M14 24c2.6-.6 5.4-.3 7.5.7M14 28.5c2.6-.6 5.4-.3 7.5.7" stroke="var(--brand)" strokeWidth="1.3" strokeLinecap="round" opacity=".55" fill="none" />
      <path d="M30 12.2v10l2.2-1.6 2.2 1.6V12.6c-1.5-.3-3-.4-4.4-.4z" fill="var(--mark)" />
    </svg>
  );
}
