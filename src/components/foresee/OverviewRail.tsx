import { useEffect, useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, MapPin } from "lucide-react";
import { usePreferences } from "@/components/foresee/PreferenceOnboarding";
import { buildMeasures, districtProfile, type MeasureDim } from "@/lib/strategic-analysis";
import { fetchProvinceDistrictBundle } from "@/lib/verified-viz";
import { fetchDataStatus, fetchFrontPage } from "@/lib/stories";

/** แสดงคอลัมน์ขวาเฉพาะจอคอม — และไม่โหลดข้อมูลรายอำเภอบนมือถือ */
function useIsDesktop() {
  const [desktop, setDesktop] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const update = () => setDesktop(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  return desktop;
}

const normalize = (name: string) => name.replace(/^อำเภอ/, "").trim();

type AxisRank = { dim: MeasureDim; label: string; rank: number; of: number };

/** อันดับของอำเภอในแต่ละแกน เทียบกับอำเภอที่มีคะแนนในแกนนั้น (1 = สูงสุด) */
function useDistrictRanks(districtName: string | null) {
  const { data } = useQuery({
    queryKey: ["strategic-district-bundle"],
    queryFn: fetchProvinceDistrictBundle,
    enabled: Boolean(districtName),
  });
  return useMemo(() => {
    if (!data || !districtName) return null;
    const target = data.districts.find((d) => normalize(d.nameTh) === normalize(districtName));
    if (!target) return null;
    const measures = buildMeasures(data);
    const profiles = new Map(data.districts.map((d) => [d.id, districtProfile(measures, d.id)]));
    const mine = profiles.get(target.id) ?? [];
    const ranks: AxisRank[] = [];
    for (const axis of mine) {
      if (axis.score === null) continue;
      const scores = [...profiles.values()]
        .map((p) => p.find((x) => x.dimension === axis.dimension)?.score ?? null)
        .filter((v): v is number => v !== null);
      ranks.push({
        dim: axis.dimension,
        label: axis.label,
        rank: 1 + scores.filter((s) => s > (axis.score as number)).length,
        of: scores.length,
      });
    }
    return { name: normalize(target.nameTh), ranks };
  }, [data, districtName]);
}

function RankStrip({ rank, of, risk }: { rank: number; of: number; risk: boolean }) {
  const pos = of > 1 ? ((rank - 1) / (of - 1)) * 100 : 0;
  return (
    <div aria-hidden className="relative mt-1.5 h-1.5 rounded-full bg-muted">
      <span
        className={`absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-card ${
          risk ? "bg-amber" : "bg-teal"
        }`}
        style={{ left: `${pos}%` }}
      />
    </div>
  );
}

function MyDistrictCard() {
  const { data: prefs } = usePreferences();
  const district =
    prefs?.preferredDistrict && prefs.preferredDistrict !== "ทั้งจังหวัด" ? prefs.preferredDistrict : null;
  const result = useDistrictRanks(district);

  if (!district) {
    return (
      <section aria-labelledby="rail-district" className="surface-panel p-4">
        <h2 id="rail-district" className="flex items-center gap-1.5 text-base font-bold text-foreground">
          <MapPin className="h-4 w-4 text-teal" aria-hidden />
          อำเภอของฉัน
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          เลือกอำเภอที่แถบมุมมองด้านบน เพื่อดูว่าอำเภอนั้นอยู่ตรงไหนเมื่อเทียบกับ 32 อำเภอ
        </p>
        <Link to="/app/forecast" className="mt-2 inline-flex min-h-9 items-center text-sm font-semibold text-teal underline underline-offset-2">
          ดูทุกอำเภอ
        </Link>
      </section>
    );
  }

  const strengths = result?.ranks.filter((r) => r.dim !== "pressure").sort((a, b) => a.rank - b.rank) ?? [];
  const best = strengths[0];

  return (
    <section aria-labelledby="rail-district" className="surface-panel p-4">
      <div className="flex items-baseline justify-between gap-2">
        <h2 id="rail-district" className="flex items-center gap-1.5 text-base font-bold text-foreground">
          <MapPin className="h-4 w-4 text-teal" aria-hidden />
          {district}
        </h2>
        <Link to="/app/forecast" className="text-xs font-semibold text-teal underline underline-offset-2">
          ดูทั้งหมด
        </Link>
      </div>
      {!result ? (
        <p className="mt-2 text-sm text-muted-foreground">กำลังโหลดข้อมูลรายอำเภอ…</p>
      ) : result.ranks.length === 0 ? (
        <p className="mt-2 text-sm text-muted-foreground">ยังไม่มีข้อมูลที่ยืนยันแล้วสำหรับอำเภอนี้</p>
      ) : (
        <>
          {best && (
            <p className="mt-2 text-sm leading-relaxed text-foreground">
              โดดเด่นด้าน<span className="font-semibold">{best.label}</span> (อันดับ {best.rank} จาก {best.of})
            </p>
          )}
          <ul className="mt-3 space-y-3">
            {result.ranks.map((r) => (
              <li key={r.dim}>
                <div className="flex items-baseline justify-between gap-2 text-sm">
                  <span className="text-foreground">{r.label}</span>
                  <span className="shrink-0 font-bold text-foreground">
                    อันดับ {r.rank}
                    <span className="font-normal text-muted-foreground">/{r.of}</span>
                  </span>
                </div>
                <RankStrip rank={r.rank} of={r.of} risk={r.dim === "pressure"} />
                {r.dim === "pressure" && (
                  <p className="mt-1 text-xs text-muted-foreground">ยิ่งอันดับต้น ยิ่งมีแรงกดดันสูง</p>
                )}
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
            เทียบกับอำเภออื่นในโคราชเท่านั้น ไม่ใช่คะแนนดีหรือไม่ดี
          </p>
        </>
      )}
    </section>
  );
}

function StatusSummaryCard() {
  const { data } = useQuery({ queryKey: ["front-page"], queryFn: fetchFrontPage });
  if (!data || data.length === 0) return null;
  const urgent = data.filter((s) => s.statusLevel === "urgent").length;
  const watch = data.filter((s) => s.statusLevel === "watch").length;
  return (
    <section aria-labelledby="rail-status" className="surface-panel p-4">
      <h2 id="rail-status" className="text-base font-bold text-foreground">
        สถานะข่าวล่าสุด
      </h2>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <div className="rounded-md bg-risk-bg p-3">
          <p className="text-2xl font-bold text-risk">{urgent}</p>
          <p className="text-xs font-semibold text-risk">เร่งด่วน</p>
        </div>
        <div className="rounded-md bg-amber-bg p-3">
          <p className="text-2xl font-bold text-amber">{watch}</p>
          <p className="text-xs font-semibold text-amber">เฝ้าระวัง</p>
        </div>
      </div>
      <p className="mt-2 text-xs text-muted-foreground">จาก {data.length} เรื่องเด่นล่าสุด</p>
    </section>
  );
}

function AboutDataCard() {
  const { data } = useQuery({ queryKey: ["data-status"], queryFn: fetchDataStatus });
  return (
    <section aria-labelledby="rail-about" className="rounded-lg bg-muted/60 p-4">
      <h2 id="rail-about" className="text-sm font-bold text-foreground">
        เกี่ยวกับข้อมูลนี้
      </h2>
      <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
        สรุปจากข่าวและข้อมูลราชการ{data?.sourceCount ? ` ${data.sourceCount} แหล่ง` : ""} ทุกเรื่องมีลิงก์แหล่งที่มา
        ตรวจสอบกับหน่วยงานก่อนตัดสินใจ
      </p>
      <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs font-semibold">
        <Link to="/app/sources" className="inline-flex min-h-9 items-center gap-1 text-teal underline underline-offset-2">
          แหล่งข้อมูล
          <ArrowRight className="h-3 w-3" aria-hidden />
        </Link>
        <Link to="/app/methods" className="inline-flex min-h-9 items-center gap-1 text-teal underline underline-offset-2">
          วิธีวิเคราะห์
          <ArrowRight className="h-3 w-3" aria-hidden />
        </Link>
      </div>
    </section>
  );
}

/** คอลัมน์ขวาของหน้าภาพรวมบนจอคอม: อำเภอของฉัน · สถานะข่าว · เกี่ยวกับข้อมูล */
export function OverviewRail() {
  const desktop = useIsDesktop();
  if (!desktop) return null;
  return (
    <aside aria-label="ข้อมูลประกอบ" className="space-y-4">
      <MyDistrictCard />
      <StatusSummaryCard />
      <AboutDataCard />
    </aside>
  );
}
