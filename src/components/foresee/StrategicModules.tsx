/**
 * โมดูลวิเคราะห์ยุทธศาสตร์รายอำเภอ (ใช้ซ้ำได้)
 * ทุกค่าคำนวณแบบกำหนดผลได้แน่นอนจากข้อมูลที่ยืนยันแล้ว ไม่มีการเรียก AI ขณะแสดงผล
 */

import { useEffect, useMemo, useState } from "react";
import { ExternalLink } from "lucide-react";
import {
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from "recharts";
import { DetailsDisclosure, SectionHeading } from "@/components/foresee/primitives";
import { InterpretationPanel } from "@/components/foresee/InterpretationPanel";
import { NoVerifiedData } from "@/components/foresee/EmptyState";
import type { DistrictRecord } from "@/lib/verified-viz";
import {
  buildMatrix,
  checkPoints,
  districtProfile,
  districtRanks,
  eligibleForCorrelation,
  interpretCorrelation,
  interpretMatrix,
  interpretProfile,
  MIN_PAIRS,
  QUADRANT_LABELS,
  spearman,
  suggestedPairs,
  type DimensionRank,
  type Measure,
  type MatrixPoint,
  type QuadrantKey,
} from "@/lib/strategic-analysis";

const nf = (n: number) =>
  n.toLocaleString("th-TH", { maximumFractionDigits: 2, minimumFractionDigits: 0 });

const selectClass =
  "w-full rounded-md border border-border bg-background px-3 py-2.5 text-sm font-semibold text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-ring";

function MeasureEvidence({ measure }: { measure: Measure }) {
  return (
    <div className="space-y-1.5 text-xs leading-relaxed text-muted-foreground">
      <p>
        <span className="font-semibold text-foreground">หน่วย:</span> {measure.unit} ·{" "}
        <span className="font-semibold text-foreground">การแปลงค่า:</span> {measure.transformation}
      </p>
      <p>
        <span className="font-semibold text-foreground">ช่วงข้อมูล:</span>{" "}
        {measure.periods.map((p) => `${p.indicatorLabel} — ${p.periodLabel}`).join(" | ")}
      </p>
      {measure.mixedPeriods && (
        <p className="font-semibold text-amber">
          ข้อมูลต่างช่วงเวลา: ตัวตั้งและตัวหารมาจากช่วงเวลาต่างกัน โปรดใช้ด้วยความระมัดระวัง
        </p>
      )}
      <p>
        <span className="font-semibold text-foreground">ความครอบคลุม:</span> {measure.coverage} อำเภอ
      </p>
      <ul className="space-y-1">
        {measure.sources.map((s) => (
          <li key={s.label}>
            แหล่งข้อมูล: {s.label}
            {s.url && (
              <a
                href={s.url}
                target="_blank"
                rel="noreferrer noopener"
                className="ml-1 inline-flex items-center gap-1 text-teal underline underline-offset-2"
              >
                ลิงก์ต้นทาง
                <ExternalLink className="h-3 w-3" aria-hidden />
              </a>
            )}
          </li>
        ))}
      </ul>
      {measure.qualityNotes.map((q) => (
        <p key={q}>ข้อจำกัด: {q}</p>
      ))}
    </div>
  );
}

/* ------------------ 1) โปรไฟล์ยุทธศาสตร์รายอำเภอ ------------------ */

/**
 * แถบตำแหน่งอันดับ: จุดบนรางสีกลาง ซ้าย = อันดับ 1 (ไม่ใช้สีเขียว/แดงเพื่อไม่ให้อ่านเป็นดี/ไม่ดี)
 * ด้านแรงกดดันใช้สีเหลืองอำพันเพื่อบอกว่าเป็นด้านที่ “ยิ่งต้นยิ่งเสี่ยง”
 */
export function RankStrip({
  rank,
  of,
  risk = false,
  label,
}: {
  rank: number;
  of: number;
  risk?: boolean;
  label?: string;
}) {
  const pos = of > 1 ? ((rank - 1) / (of - 1)) * 100 : 0;
  return (
    <div
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className="relative mt-2 h-1.5 rounded-full bg-muted"
    >
      <span
        className={`absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-card ${
          risk ? "bg-amber" : "bg-teal"
        }`}
        style={{ left: `${pos}%` }}
      />
    </div>
  );
}

/** ตัดคำนำหน้า “อำเภอ” เพื่อเทียบชื่อจากบริบทส่วนกลางกับทะเบียนอำเภอ */
function normalizeDistrictName(name: string): string {
  return name.replace(/^อำเภอ/, "").trim();
}

export function DistrictStrategicProfile({
  measures,
  districts,
  preferredDistrict = null,
}: {
  measures: Measure[];
  districts: DistrictRecord[];
  /** ชื่ออำเภอจากแถบบริบทส่วนกลาง (null หรือ “ทั้งจังหวัด” = ใช้ค่าตั้งต้นเดิม) */
  preferredDistrict?: string | null;
}) {
  const [districtId, setDistrictId] = useState(districts[0]?.id ?? "");

  const preferredId = useMemo(() => {
    if (!preferredDistrict || preferredDistrict === "ทั้งจังหวัด") return null;
    const target = normalizeDistrictName(preferredDistrict);
    return districts.find((d) => normalizeDistrictName(d.nameTh) === target)?.id ?? null;
  }, [preferredDistrict, districts]);

  useEffect(() => {
    if (preferredId) setDistrictId(preferredId);
  }, [preferredId]);

  const selected = districts.find((d) => d.id === districtId) ?? districts[0];
  const profile = useMemo(
    () => (selected ? districtProfile(measures, selected.id) : []),
    [measures, selected],
  );
  const ranks = useMemo(
    () =>
      selected
        ? districtRanks(
            measures,
            districts.map((d) => d.id),
            selected.id,
          )
        : new Map(),
    [measures, districts, selected],
  );

  if (!selected) return <NoVerifiedData note="ยังไม่มีทะเบียนอำเภอที่ยืนยันแล้วในระบบ" />;

  const name = normalizeDistrictName(selected.nameTh);
  // สรุปเป็นประโยคเดียว: ด้านศักยภาพที่อันดับดีที่สุด และด้านที่อยู่ท้ายสุด (ไม่นับแรงกดดัน)
  const capacityRanks = profile
    .filter((d) => d.dimension !== "pressure" && ranks.has(d.dimension))
    .map((d) => ({ label: d.label, ...(ranks.get(d.dimension) as DimensionRank) }))
    .sort((a, b) => a.rank - b.rank);
  const best = capacityRanks[0];
  const worst = capacityRanks.length > 1 ? capacityRanks[capacityRanks.length - 1] : undefined;

  return (
    <section aria-labelledby="module-profile">
      <SectionHeading
        step={1}
        title="อำเภออยู่ตรงไหนในโคราช"
        description="อันดับเมื่อเทียบกับอำเภออื่นในจังหวัด จากข้อมูลราชการที่ยืนยันแล้ว เป็นการเปรียบเทียบ ไม่ใช่คะแนนดีหรือไม่ดี"
      />
      <div className="surface-panel space-y-5 p-4 sm:p-5">
        <div>
          <label htmlFor="strategic-district" className="text-sm font-semibold text-foreground">
            เลือกอำเภอ
          </label>
          <select
            id="strategic-district"
            className={`${selectClass} mt-1.5`}
            value={selected.id}
            onChange={(e) => setDistrictId(e.target.value)}
          >
            {districts.map((d) => (
              <option key={d.id} value={d.id}>
                {d.nameTh}
              </option>
            ))}
          </select>
        </div>

        {best && (
          <div className="rounded-md bg-primary p-4 text-primary-foreground">
            <p className="text-xs font-semibold opacity-80">สรุปใน 1 ประโยค</p>
            <p id="module-profile" className="mt-1 text-lg font-semibold leading-relaxed">
              {name}โดดเด่นด้าน{best.label} (อันดับ {best.rank} จาก {best.of})
              {worst && worst.label !== best.label && (
                <>
                  {" "}
                  ส่วนด้าน{worst.label}อยู่อันดับ {worst.rank}
                </>
              )}
            </p>
            <p className="mt-1 text-sm opacity-80">เทียบกับอำเภออื่นในโคราชเท่านั้น ไม่ใช่คะแนนดีหรือไม่ดี</p>
          </div>
        )}
        {!best && (
          <h3 id="module-profile" className="text-base font-bold text-foreground">
            {selected.nameTh}
          </h3>
        )}

        <div>
          <div className="flex items-baseline justify-between gap-2">
            <h4 className="text-base font-bold text-foreground">อันดับรายด้าน</h4>
            <span className="text-xs text-muted-foreground">ซ้าย = อันดับ 1</span>
          </div>
          <ul className="mt-3 space-y-3">
            {profile.map((dim) => {
              const r = ranks.get(dim.dimension);
              const risk = dim.dimension === "pressure";
              return (
                <li key={dim.dimension} className="rounded-md border border-border p-3">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                    <span className="text-sm font-semibold text-foreground">{dim.label}</span>
                    <span className="text-sm font-bold text-foreground">
                      {r ? (
                        <>
                          อันดับ {r.rank}
                          <span className="font-normal text-muted-foreground"> จาก {r.of}</span>
                        </>
                      ) : (
                        <span className="font-normal text-muted-foreground">ไม่มีข้อมูล</span>
                      )}
                    </span>
                  </div>
                  {r && (
                    <RankStrip
                      rank={r.rank}
                      of={r.of}
                      risk={risk}
                      label={`${dim.label} อันดับ ${r.rank} จาก ${r.of} อำเภอ`}
                    />
                  )}
                  <p className="mt-1.5 text-xs text-muted-foreground">
                    {risk && r ? "ยิ่งอันดับต้น ยิ่งมีแรงกดดันสูง · " : ""}
                    {r && r.of < districts.length
                      ? `เทียบเฉพาะ ${r.of} อำเภอที่มีข้อมูล · `
                      : ""}
                    ใช้ข้อมูล {dim.available}/{dim.total} รายการ
                  </p>
                </li>
              );
            })}
          </ul>
        </div>

        <DetailsDisclosure summary="คำอธิบายและข้อเสนอแนะ">
          <InterpretationPanel
            interpretation={interpretProfile(selected.nameTh, profile)}
            titleSuffix={selected.nameTh}
          />
        </DetailsDisclosure>

        <DetailsDisclosure summary="วิธีคำนวณและค่าจริง (สำหรับนักวิเคราะห์)">
          <div className="space-y-4">
            <p className="text-xs leading-relaxed text-muted-foreground">
              แต่ละด้านรวมตัวชี้วัดหลายรายการ แปลงเป็นเปอร์เซ็นไทล์เทียบทุกอำเภอ แล้วใช้ค่ามัธยฐานเป็นค่าตำแหน่ง 0–100
              จากนั้นเรียงอันดับ (คะแนนเท่ากันได้อันดับเดียวกัน)
            </p>
            {profile.map((dim) => (
              <div key={dim.dimension}>
                <p className="text-sm font-bold text-foreground">
                  {dim.label}
                  <span className="font-normal text-muted-foreground">
                    {" "}
                    · ค่าตำแหน่ง {dim.score === null ? "ไม่มีข้อมูล" : `${nf(dim.score)}/100`}
                  </span>
                </p>
                <ul className="mt-2 space-y-3">
                  {dim.parts.map((p) => (
                    <li key={p.measure.spec.key} className="border-t border-border pt-2">
                      <p className="text-sm text-foreground">
                        {p.measure.label}:{" "}
                        {p.value === null ? (
                          <span className="font-semibold text-muted-foreground">
                            ไม่มีข้อมูลในไฟล์ต้นทางช่วงนี้ (ไม่ใช่ค่าศูนย์)
                          </span>
                        ) : (
                          <span className="font-semibold">
                            {nf(p.value)} {p.measure.unit} · เปอร์เซ็นไทล์ {nf(p.percentile ?? 0)}
                          </span>
                        )}
                      </p>
                      <MeasureEvidence measure={p.measure} />
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </DetailsDisclosure>
      </div>
    </section>
  );
}

/* ------------------ 2) เมทริกซ์โอกาส–ความเสี่ยง ------------------ */

const QUADRANT_ORDER: QuadrantKey[] = ["grow", "manage", "strengthen", "seed"];
const QUADRANT_FILL: Record<QuadrantKey, string> = {
  grow: "var(--color-teal)",
  manage: "var(--color-amber)",
  strengthen: "var(--color-risk)",
  seed: "var(--color-navy)",
};

export function OpportunityRiskMatrix({
  measures,
  districts,
}: {
  measures: Measure[];
  districts: DistrictRecord[];
}) {
  const matrix = useMemo(() => buildMatrix(measures, districts), [measures, districts]);
  const [activeId, setActiveId] = useState<string | null>(null);

  if (!matrix)
    return (
      <section aria-labelledby="module-matrix">
        <SectionHeading step={2} title="เมทริกซ์โอกาส–ความเสี่ยง" />
        <NoVerifiedData note="ยังมีองค์ประกอบที่ยืนยันแล้วไม่พอสำหรับสร้างแกนศักยภาพและแกนแรงกดดัน (ต้องมีอย่างน้อยแกนละ 2 รายการ)" />
      </section>
    );

  const active = matrix.points.find((p) => p.districtId === activeId) ?? null;

  return (
    <section aria-labelledby="module-matrix">
      <SectionHeading
        step={2}
        title="เมทริกซ์โอกาส–ความเสี่ยง"
        description="แกนนอน = ดัชนีศักยภาพ/โอกาส แกนตั้ง = ดัชนีแรงกดดัน/ความเสี่ยง ทั้งสองแกนเป็นค่ามัธยฐานของเปอร์เซ็นไทล์ขององค์ประกอบที่มีข้อมูลจริง ไม่มีการถ่วงน้ำหนัก"
      />
      <div className="surface-panel space-y-4 p-4 sm:p-5">
        <p className="text-sm text-foreground">
          แสดง {matrix.points.length} จาก {districts.length} อำเภอ · แบ่งกลุ่มที่ค่ามัธยฐานของจังหวัด (ศักยภาพ{" "}
          {nf(matrix.medianOpportunity)} · แรงกดดัน {nf(matrix.medianRisk)})
        </p>
        {matrix.excluded.length > 0 && (
          <p className="rounded-md bg-amber-bg px-3 py-2 text-xs leading-relaxed text-amber">
            อำเภอที่ยังไม่เข้าเกณฑ์ {matrix.excluded.length} แห่ง:{" "}
            {matrix.excluded.map((e) => `${e.name} (${e.reason})`).join(" · ")}
          </p>
        )}

        <div className="h-[360px] w-full min-w-0 sm:h-[440px]">
          <ResponsiveContainer width="100%" height="100%">
            <ScatterChart margin={{ top: 12, right: 16, bottom: 28, left: 4 }}>
              <CartesianGrid stroke="var(--color-border)" />
              <XAxis
                type="number"
                dataKey="opportunity"
                domain={[0, 100]}
                tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }}
                label={{ value: "ดัชนีศักยภาพ (0–100)", position: "insideBottom", offset: -16, fontSize: 12 }}
              />
              <YAxis
                type="number"
                dataKey="risk"
                domain={[0, 100]}
                tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }}
                label={{ value: "ดัชนีแรงกดดัน", angle: -90, position: "insideLeft", fontSize: 12 }}
              />
              <ZAxis range={[70, 70]} />
              <ReferenceLine x={matrix.medianOpportunity} stroke="var(--color-foreground)" />
              <ReferenceLine y={matrix.medianRisk} stroke="var(--color-foreground)" />
              <Tooltip
                cursor={{ strokeDasharray: "3 3" }}
                content={({ payload }) => {
                  const p = payload?.[0]?.payload as MatrixPoint | undefined;
                  if (!p) return null;
                  return (
                    <div className="rounded-md border border-border bg-card px-3 py-2 text-xs text-foreground shadow-sm">
                      <p className="font-bold">{p.name}</p>
                      <p>ศักยภาพ {nf(p.opportunity)} · แรงกดดัน {nf(p.risk)}</p>
                      <p className="text-muted-foreground">{QUADRANT_LABELS[p.quadrant]}</p>
                    </div>
                  );
                }}
              />
              <Scatter
                data={matrix.points}
                onClick={(d: unknown) => setActiveId((d as MatrixPoint).districtId)}
              >
                {matrix.points.map((p) => (
                  <Cell key={p.districtId} fill={QUADRANT_FILL[p.quadrant]} />
                ))}
              </Scatter>
            </ScatterChart>
          </ResponsiveContainer>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          {QUADRANT_ORDER.map((q) => {
            const list = matrix.points
              .filter((p) => p.quadrant === q)
              .sort((a, b) => b.opportunity - a.opportunity || a.name.localeCompare(b.name, "th"));
            return (
              <div key={q} className="rounded-md border border-border p-3">
                <p className="text-sm font-bold text-foreground">{QUADRANT_LABELS[q]}</p>
                <p className="mt-0.5 text-xs text-muted-foreground">{list.length} อำเภอ</p>
                <ul className="mt-2 flex flex-wrap gap-1.5">
                  {list.map((p) => (
                    <li key={p.districtId}>
                      <button
                        type="button"
                        onClick={() => setActiveId(p.districtId)}
                        className="rounded-sm border border-border px-2 py-1 text-xs font-semibold text-foreground hover:bg-muted focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        {p.name}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>

        {active && (
          <div className="rounded-md border border-border p-4">
            <h3 className="text-base font-bold text-foreground">{active.name}</h3>
            <p className="mt-1 text-sm text-foreground">
              ศักยภาพ {nf(active.opportunity)} · แรงกดดัน {nf(active.risk)} ·{" "}
              {QUADRANT_LABELS[active.quadrant]}
            </p>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <div>
                <p className="text-xs font-semibold text-muted-foreground">องค์ประกอบด้านศักยภาพ</p>
                <ul className="mt-1 space-y-1 text-xs text-foreground">
                  {active.opportunityParts.map((p) => (
                    <li key={p.label}>
                      {p.label}: {nf(p.value)} {p.unit} (เปอร์เซ็นไทล์ {nf(p.percentile)})
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <p className="text-xs font-semibold text-muted-foreground">องค์ประกอบด้านแรงกดดัน</p>
                <ul className="mt-1 space-y-1 text-xs text-foreground">
                  {active.riskParts.map((p) => (
                    <li key={p.label}>
                      {p.label}: {nf(p.value)} {p.unit} (เปอร์เซ็นไทล์ {nf(p.percentile)})
                    </li>
                  ))}
                </ul>
              </div>
            </div>
            {active.missing.length > 0 && (
              <p className="mt-3 text-xs text-muted-foreground">
                รายการที่ยังไม่มีข้อมูล: {active.missing.join(" · ")} (คงสถานะไม่มีข้อมูล ไม่ใช่ศูนย์)
              </p>
            )}
            <p className="mt-3 text-xs font-semibold text-foreground">ประเด็นที่ควรตรวจต่อ</p>
            <ul className="mt-1 list-disc space-y-1 pl-5 text-xs leading-relaxed text-muted-foreground">
              {checkPoints(active).map((c) => (
                <li key={c}>{c}</li>
              ))}
            </ul>
          </div>
        )}

        <InterpretationPanel
          interpretation={interpretMatrix(matrix, active)}
          titleSuffix={active ? active.name : "ภาพรวมทั้งจังหวัด"}
        />

        <DetailsDisclosure summary="ดูองค์ประกอบของทั้งสองแกนและข้อจำกัด">
          <div className="space-y-4">
            <div>
              <p className="text-sm font-bold text-foreground">แกนศักยภาพ</p>
              {matrix.opportunityMeasures.map((m) => (
                <div key={m.spec.key} className="mt-2 border-t border-border pt-2">
                  <p className="text-sm text-foreground">{m.label}</p>
                  <MeasureEvidence measure={m} />
                </div>
              ))}
            </div>
            <div>
              <p className="text-sm font-bold text-foreground">แกนแรงกดดัน</p>
              {matrix.riskMeasures.map((m) => (
                <div key={m.spec.key} className="mt-2 border-t border-border pt-2">
                  <p className="text-sm text-foreground">{m.label}</p>
                  <MeasureEvidence measure={m} />
                </div>
              ))}
            </div>
            <p className="text-xs leading-relaxed text-muted-foreground">
              องค์ประกอบมาจากช่วงเวลาต่างกันได้ ทุกช่วงเวลาแสดงไว้ข้างต้น (ข้อมูลต่างช่วงเวลา) ·
              ผลลัพธ์ไวต่อการเลือกองค์ประกอบและข้อมูลที่ขาดหาย ดูวิธี MC-MATRIX-01
            </p>
          </div>
        </DetailsDisclosure>
      </div>
    </section>
  );
}

/* ------------------ 3) ตัวสำรวจความสัมพันธ์ ------------------ */

export function CorrelationExplorer({
  measures,
  districts,
}: {
  measures: Measure[];
  districts: DistrictRecord[];
}) {
  const eligible = useMemo(() => eligibleForCorrelation(measures), [measures]);
  const nameOf = useMemo(
    () => new Map(districts.map((d) => [d.id, d.nameTh] as const)),
    [districts],
  );

  const defaultX =
    eligible.find((m) => m.spec.key === "industrial-establishment-density") ?? eligible[0];
  const defaultY =
    eligible.find((m) => m.spec.key === "road-deaths-per-100k") ?? eligible[1] ?? eligible[0];

  const [xKey, setXKey] = useState(defaultX?.spec.key ?? "");
  const [yKey, setYKey] = useState(defaultY?.spec.key ?? "");

  const x = eligible.find((m) => m.spec.key === xKey) ?? defaultX;
  const y = eligible.find((m) => m.spec.key === yKey) ?? defaultY;
  const result = useMemo(() => (x && y ? spearman(x, y) : null), [x, y]);
  const pairs = useMemo(() => suggestedPairs(measures), [measures]);

  if (eligible.length < 2 || !x || !y || !result)
    return (
      <section aria-labelledby="module-corr">
        <SectionHeading step={3} title="ตัวสำรวจความสัมพันธ์" />
        <NoVerifiedData note={`ยังมีตัวชี้วัดที่มีข้อมูลรายอำเภอครบอย่างน้อย ${MIN_PAIRS} อำเภอไม่พอสำหรับการสำรวจความสัมพันธ์`} />
      </section>
    );

  const data = result.pairs.map((p) => ({ ...p, name: nameOf.get(p.districtId) ?? "" }));
  const enough = result.n >= MIN_PAIRS && result.rho !== null;

  return (
    <section aria-labelledby="module-corr">
      <SectionHeading
        step={3}
        title="ตัวสำรวจความสัมพันธ์"
        description="สหสัมพันธ์อันดับสเปียร์แมนระหว่างตัวชี้วัดสองรายการในระดับอำเภอ ใช้เฉพาะอำเภอที่มีค่าครบทั้งสองด้าน"
      />
      <div className="surface-panel space-y-4 p-4 sm:p-5">
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="corr-x" className="text-sm font-semibold text-foreground">
              ตัวชี้วัดแกนนอน
            </label>
            <select id="corr-x" className={`${selectClass} mt-1.5`} value={x.spec.key} onChange={(e) => setXKey(e.target.value)}>
              {eligible.map((m) => (
                <option key={m.spec.key} value={m.spec.key}>
                  {m.label} ({m.unit})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="corr-y" className="text-sm font-semibold text-foreground">
              ตัวชี้วัดแกนตั้ง
            </label>
            <select id="corr-y" className={`${selectClass} mt-1.5`} value={y.spec.key} onChange={(e) => setYKey(e.target.value)}>
              {eligible.map((m) => (
                <option key={m.spec.key} value={m.spec.key}>
                  {m.label} ({m.unit})
                </option>
              ))}
            </select>
          </div>
        </div>

        {enough ? (
          <p className="rounded-md bg-muted px-3 py-2 text-sm font-semibold text-foreground">
            rho = {result.rho!.toFixed(2)} · n = {result.n} อำเภอ ·{" "}
            {result.direction === "positive"
              ? "ทิศทางเดียวกัน"
              : result.direction === "negative"
                ? "ทิศทางตรงข้าม"
                : "ไม่มีทิศทางชัดเจน"}{" "}
            · {result.strength}
          </p>
        ) : (
          <p className="rounded-md bg-amber-bg px-3 py-2 text-sm font-semibold text-amber">
            ข้อมูลไม่พอ — มีอำเภอที่จับคู่ได้ {result.n} แห่ง ต้องมีอย่างน้อย {MIN_PAIRS} แห่ง
          </p>
        )}

        {enough && (
          <div className="h-[320px] w-full min-w-0 sm:h-[400px]">
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart margin={{ top: 12, right: 16, bottom: 28, left: 4 }}>
                <CartesianGrid stroke="var(--color-border)" />
                <XAxis
                  type="number"
                  dataKey="x"
                  tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }}
                  label={{ value: `${x.label} (${x.unit})`, position: "insideBottom", offset: -16, fontSize: 11 }}
                />
                <YAxis
                  type="number"
                  dataKey="y"
                  tick={{ fontSize: 11, fill: "var(--color-muted-foreground)" }}
                  width={56}
                />
                <ZAxis range={[70, 70]} />
                <Tooltip
                  cursor={{ strokeDasharray: "3 3" }}
                  content={({ payload }) => {
                    const p = payload?.[0]?.payload as { name: string; x: number; y: number } | undefined;
                    if (!p) return null;
                    return (
                      <div className="rounded-md border border-border bg-card px-3 py-2 text-xs text-foreground shadow-sm">
                        <p className="font-bold">{p.name}</p>
                        <p>
                          {x.label}: {nf(p.x)} {x.unit}
                        </p>
                        <p>
                          {y.label}: {nf(p.y)} {y.unit}
                        </p>
                      </div>
                    );
                  }}
                />
                <Scatter data={data} fill="var(--color-teal)" />
              </ScatterChart>
            </ResponsiveContainer>
            <p className="mt-1 text-xs text-muted-foreground">
              แกนตั้ง: {y.label} ({y.unit})
            </p>
          </div>
        )}

        <p className="text-sm leading-relaxed text-foreground">
          เป็นความสัมพันธ์เชิงอันดับระหว่างอำเภอเท่านั้น อาจเกิดจากขนาดประชากร พื้นที่ หรือปัจจัยแฝงอื่น
          และไม่ได้แสดงว่าสิ่งหนึ่งเป็นสาเหตุของอีกสิ่งหนึ่ง
        </p>

        <InterpretationPanel
          interpretation={interpretCorrelation(x, y, result)}
          titleSuffix={`${x.label} × ${y.label}`}
        />

        <DetailsDisclosure summary="ดูช่วงเวลา หน่วย การแปลงค่า ความครอบคลุม และแหล่งข้อมูลของทั้งสองตัวชี้วัด">
          <div className="space-y-3">
            <div>
              <p className="text-sm font-bold text-foreground">{x.label}</p>
              <MeasureEvidence measure={x} />
            </div>
            <div className="border-t border-border pt-3">
              <p className="text-sm font-bold text-foreground">{y.label}</p>
              <MeasureEvidence measure={y} />
            </div>
          </div>
        </DetailsDisclosure>

        {pairs.length > 0 && (
          <div className="rounded-md border border-border p-3">
            <p className="text-sm font-bold text-foreground">คู่ตัวชี้วัดน่าตรวจต่อ</p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              คัดเลือกแบบกำหนดผลได้แน่นอนจากคู่ข้ามหมวดที่จับคู่ได้ตั้งแต่ {MIN_PAIRS} อำเภอขึ้นไป —
              เพื่อการคัดกรองเบื้องต้นเท่านั้น (screening only)
            </p>
            <ul className="mt-2 space-y-1.5 text-xs text-foreground">
              {pairs.map((p) => (
                <li key={`${p.a.spec.key}|${p.b.spec.key}`} className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setXKey(p.a.spec.key);
                      setYKey(p.b.spec.key);
                    }}
                    className="rounded-sm border border-border px-2 py-1 text-left font-semibold hover:bg-muted focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {p.a.label} × {p.b.label}
                  </button>
                  <span className="text-muted-foreground">
                    |rho| = {Math.abs(p.rho).toFixed(2)} · n = {p.n}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}
