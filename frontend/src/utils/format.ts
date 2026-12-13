const pad = (n: number) => String(n).padStart(2, "0");

/** ISO 시각 → "2026-12-13 18:05" (내 컴퓨터 시간대 기준) */
export function formatDateTime(iso: string): string {
  const d = new Date(iso);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** 1234567 → "1,234,567" */
export function formatNumber(n: number): string {
  return n.toLocaleString("ko-KR");
}
