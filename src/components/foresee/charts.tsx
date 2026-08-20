/**
 * กราฟย่อยที่ใช้ประกอบการ์ด (Sparkline / BulletBar)
 * หมายเหตุ: กราฟสาธิตชุดเดิมถูกถอดออกแล้ว ภาพข้อมูลทั้งหมดต้องมาจาก
 * ชั้นข้อมูลที่ยืนยันแล้วใน @/lib/verified-viz เท่านั้น
 */

/* ---------- Sparkline (แนวโน้มย่อในการ์ด) ---------- */

export function Sparkline({
  values,
  adverse = false,
  ariaLabel,
}: {
  values: number[];
  adverse?: boolean;
  ariaLabel: string;
}) {
  if (values.length < 2) return null;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const points = values
    .map((v, i) => {
      const x = (i / (values.length - 1)) * 100;
      const y = 30 - ((v - min) / span) * 26 - 2;
      return `${x.toFixed(2)},${y.toFixed(2)}`;
    })
    .join(" ");
  const stroke = adverse ? "var(--color-risk)" : "var(--color-teal)";
  const last = values[values.length - 1]!;
  const lastX = 100;
  const lastY = 30 - ((last - min) / span) * 26 - 2;

  return (
    <svg
      viewBox="0 0 100 30"
      preserveAspectRatio="none"
      role="img"
      aria-label={ariaLabel}
      className="h-10 w-full"
    >
      <polyline points={points} fill="none" stroke={stroke} strokeWidth={2} vectorEffect="non-scaling-stroke" />
      <circle cx={lastX} cy={lastY} r={2.2} fill={stroke} />
    </svg>
  );
}

/* ---------- Bullet / progress เทียบเป้าหมาย ---------- */

export function BulletBar({
  current,
  target,
  max,
  unit,
  adverse = false,
}: {
  current: number;
  target: number;
  max: number;
  unit: string;
  adverse?: boolean;
}) {
  const pct = Math.max(0, Math.min(100, (current / max) * 100));
  const targetPct = Math.max(0, Math.min(100, (target / max) * 100));
  return (
    <div>
      <div
        className="relative h-3 w-full rounded-sm bg-neutral-status-bg"
        role="img"
        aria-label={`ค่าปัจจุบัน ${current} ${unit} เทียบค่าอ้างอิง ${target} ${unit}`}
      >
        <div
          className={`h-3 rounded-sm ${adverse ? "bg-risk" : "bg-teal"}`}
          style={{ width: `${pct}%` }}
        />
        <div
          className="absolute top-[-3px] h-[18px] w-[3px] bg-foreground"
          style={{ left: `calc(${targetPct}% - 1.5px)` }}
        />
      </div>
      <p className="mt-1.5 text-xs text-muted-foreground">
        ปัจจุบัน {current} {unit} · ค่าอ้างอิง/เป้าหมาย {target} {unit}
      </p>
    </div>
  );
}

