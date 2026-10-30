import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { ChevronDown } from "lucide-react";
import { PageHeader } from "@/components/foresee/primitives";
import { NoVerifiedData } from "@/components/foresee/EmptyState";
import { SegmentedTabs, TabPanel } from "@/components/foresee/SegmentedTabs";
import {
  CorrelationExplorer,
  DistrictStrategicProfile,
  OpportunityRiskMatrix,
} from "@/components/foresee/StrategicModules";
import { buildMeasures } from "@/lib/strategic-analysis";
import { usePreferences } from "@/components/foresee/PreferenceOnboarding";
import { fetchProvinceDistrictBundle } from "@/lib/verified-viz";

const MODULE_TABS = [
  { id: "profile", label: "โปรไฟล์อำเภอ" },
  { id: "matrix", label: "โอกาส–ความเสี่ยง" },
  { id: "correlation", label: "สำรวจความสัมพันธ์" },
];

const MODULE_USE: Record<string, string> = {
  profile:
    "เหมาะกับผู้บริหารจังหวัดและนายอำเภอ ใช้ตอบว่าอำเภอที่เลือกอยู่ตำแหน่งใดเมื่อเทียบกับอำเภออื่นในจังหวัด ข้อจำกัด: เป็นค่าเชิงเปรียบเทียบภายในกลุ่ม ไม่ใช่คะแนนคุณภาพและไม่บอกสาเหตุ",
  matrix:
    "เหมาะกับผู้วางแผนและผู้ลงทุน ใช้จัดลำดับพื้นที่ที่ควรพิจารณาก่อนโดยดูศักยภาพคู่กับแรงกดดัน ข้อจำกัด: การแบ่งกลุ่มขึ้นกับการกระจายค่าของอำเภอทั้งหมดในจังหวัด และอำเภอที่ไม่มีข้อมูลจะไม่ปรากฏ",
  correlation:
    "เหมาะกับนักวิเคราะห์และสื่อข้อมูล ใช้ตั้งสมมติฐานว่าตัวชี้วัดสองรายการเคลื่อนไปด้วยกันหรือไม่ ข้อจำกัด: ความสัมพันธ์ไม่ใช่ความเป็นเหตุเป็นผล และเป็นภาพตัดขวางล่าสุดของแต่ละตัวชี้วัดซึ่งอาจเป็นคนละช่วงเวลา",
};


const title = "ศูนย์วิเคราะห์ยุทธศาสตร์รายอำเภอ — iForesee KORAT";
const description =
  "วิเคราะห์ตำแหน่งเชิงเปรียบเทียบรายอำเภอ เมทริกซ์โอกาส–ความเสี่ยง และความสัมพันธ์ระหว่างตัวชี้วัด จากข้อมูลราชการที่ยืนยันแล้วเท่านั้น";

export const Route = createFileRoute("/_app/app/forecast")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  // ?district= มาจากช่องค้นหาที่หัวเว็บ: เปิดหน้าอำเภอที่ค้นโดยไม่เปลี่ยนการตั้งค่าของผู้ใช้
  validateSearch: (search: Record<string, unknown>): { district?: string } =>
    typeof search["district"] === "string" && search["district"] ? { district: search["district"] } : {},
  component: StrategicIntelligencePage,
});

function StrategicIntelligencePage() {
  const [moduleTab, setModuleTab] = useState("profile");
  const { data: prefs } = usePreferences();
  const { district: searchedDistrict } = Route.useSearch();
  const { data, isPending, isError } = useQuery({

    queryKey: ["strategic-district-bundle"],
    queryFn: fetchProvinceDistrictBundle,
  });

  const measures = useMemo(() => (data ? buildMeasures(data) : []), [data]);

  const summary = useMemo(() => {
    if (!data) return null;
    const usedIndicators = new Set<string>();
    for (const m of measures) {
      usedIndicators.add(m.spec.numerator);
      if (m.spec.denominator) usedIndicators.add(m.spec.denominator);
    }
    return {
      districts: data.districts.length,
      indicators: data.indicators.length,
      usedIndicators: usedIndicators.size,
      measures: measures.length,
      derived: measures.filter((m) => m.derived).length,
      full: measures.filter((m) => m.coverage === data.districts.length).length,
    };
  }, [data, measures]);

  return (
    <div className="space-y-8">
      <PageHeader
        title="ศูนย์วิเคราะห์ยุทธศาสตร์รายอำเภอ"
        description="อ่านตำแหน่งของแต่ละอำเภอภายในจังหวัด เปรียบเทียบศักยภาพกับแรงกดดัน และสำรวจความสัมพันธ์ระหว่างตัวชี้วัด โดยใช้เฉพาะข้อมูลราชการที่ผ่านการตรวจสอบแล้วในระบบ"
      />

      {isError && (
        <NoVerifiedData note="ไม่สามารถอ่านข้อมูลที่ยืนยันแล้วจากฐานข้อมูลได้ในขณะนี้ ระบบจะไม่แสดงค่าประมาณหรือข้อมูลจำลองแทน" />
      )}
      {isPending && !isError && (
        <p className="text-sm text-muted-foreground">กำลังอ่านข้อมูลที่ยืนยันแล้ว…</p>
      )}

      {data && summary && (
        <>
          {measures.length === 0 ? (
            <NoVerifiedData note="ยังไม่มีการวัดที่ผ่านเกณฑ์สำหรับการวิเคราะห์เชิงยุทธศาสตร์ ระบบจะไม่สร้างค่าใด ๆ ขึ้นเอง" />
          ) : (
            <>
              <SegmentedTabs
                items={MODULE_TABS}
                activeId={moduleTab}
                onChange={setModuleTab}
                label="เลือกโมดูลวิเคราะห์"
              />
              <div className="section-tint p-4 text-sm leading-relaxed text-foreground">
                <p className="font-bold">ใช้ประโยชน์อย่างไร</p>
                <p className="mt-1">{MODULE_USE[moduleTab]}</p>
              </div>
              <TabPanel id="profile" activeId={moduleTab}>
                <DistrictStrategicProfile
                  measures={measures}
                  districts={data.districts}
                  preferredDistrict={searchedDistrict ?? prefs?.preferredDistrict ?? null}
                />
              </TabPanel>
              <TabPanel id="matrix" activeId={moduleTab}>
                <OpportunityRiskMatrix measures={measures} districts={data.districts} />
              </TabPanel>
              <TabPanel id="correlation" activeId={moduleTab}>
                <CorrelationExplorer measures={measures} districts={data.districts} />
              </TabPanel>
            </>
          )}

        </>
      )}

      {/* รายละเอียดเชิงเทคนิค (สถิติชุดข้อมูล รหัสวิธี ชื่ออัลกอริทึม) พับไว้สำหรับนักวิเคราะห์ */}
      <details className="surface-panel group">
        <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-2 px-4 sm:px-5">
          <h2 id="strategic-methods" className="text-base font-bold text-foreground">
            วิธีการและข้อจำกัด (สำหรับนักวิเคราะห์)
          </h2>
          <ChevronDown className="h-4 w-4 shrink-0 transition-transform group-open:rotate-180" aria-hidden />
        </summary>
        <div className="space-y-3 border-t border-border p-4 sm:p-5">
        {summary && (
          <div className="grid gap-3 rounded-md border border-border p-3 sm:grid-cols-2 lg:grid-cols-4">
            <Stat label="อำเภอในทะเบียน" value={`${summary.districts} อำเภอ`} />
            <Stat
              label="ตัวชี้วัดที่ยืนยันแล้วในระบบ"
              value={`${summary.indicators} รายการ`}
              note={`ใช้ในหน้านี้ ${summary.usedIndicators} รายการ`}
            />
            <Stat
              label="การวัดที่ใช้วิเคราะห์"
              value={`${summary.measures} รายการ`}
              note={`เป็นค่าที่คำนวณขึ้น ${summary.derived} รายการ`}
            />
            <Stat
              label="การวัดที่ครอบคลุมครบทุกอำเภอ"
              value={`${summary.full}/${summary.measures}`}
              note="ที่เหลือคงสถานะไม่มีข้อมูล"
            />
          </div>
        )}
        <ul className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-foreground">
          <li>
            <span className="font-semibold">MC-PCTL-01</span> — เปอร์เซ็นไทล์ภายในจังหวัดด้วยอันดับเฉลี่ยเมื่อค่าเท่ากัน
            (percentile_rank_midrank) เป็นค่าเชิงเปรียบเทียบ ขึ้นกับกลุ่มตัวอย่าง ไม่ใช่คะแนนคุณภาพและไม่ใช่ความสัมพันธ์เชิงสาเหตุ
          </li>
          <li>
            <span className="font-semibold">MC-MATRIX-01</span> — ดัชนีรวมแบบมัธยฐานไม่ถ่วงน้ำหนัก
            (median_percentile_composite) ต้องมีองค์ประกอบอย่างน้อยแกนละ 2 รายการ และแบ่งกลุ่มที่ค่ามัธยฐานของจังหวัด
          </li>
          <li>
            <span className="font-semibold">MC-SPEAR-01</span> — สหสัมพันธ์อันดับสเปียร์แมนแบบ complete case
            (spearman_rank_complete_case) แสดงผลเมื่อจับคู่ได้ตั้งแต่ 16 อำเภอขึ้นไป
          </li>
          <li>
            ทุกการวัดใช้ภาพตัดขวางล่าสุดของตัวชี้วัดนั้นเพียงช่วงเดียว ค่าที่คำนวณขึ้นอาจใช้ตัวตั้งและตัวหารจากคนละช่วงเวลา
            ซึ่งระบุไว้ในกล่องรายละเอียดของแต่ละการวัด
          </li>
          <li>ไม่มีการเรียกโมเดลภาษา (LLM) ในการคำนวณทั้งสามโมดูล และไม่มีการแสดงค่า p-value หรือค่าคาดการณ์</li>
        </ul>
        <p className="rounded-md bg-amber-bg px-3 py-2 text-sm font-semibold text-amber">
          เป็นการสำรวจเชิงพรรณนา ไม่ใช่หลักฐานเชิงเหตุ–ผล และไม่ใช่คำสั่งเชิงนโยบาย
        </p>
        <nav aria-label="ลิงก์ความโปร่งใส" className="flex flex-wrap gap-x-5 gap-y-2">
          <Link
            to="/app/methods"
            className="text-sm font-semibold text-teal underline underline-offset-4 hover:text-primary"
          >
            วิธีวิเคราะห์ที่ใช้
          </Link>
          <Link
            to="/app/sources"
            className="text-sm font-semibold text-teal underline underline-offset-4 hover:text-primary"
          >
            ทะเบียนแหล่งข้อมูล
          </Link>
        </nav>
        </div>
      </details>
    </div>
  );
}

function Stat({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="min-w-0">
      <p className="text-xs font-semibold text-muted-foreground">{label}</p>
      <p className="mt-1 text-xl font-bold text-foreground">{value}</p>
      {note && <p className="mt-0.5 text-xs text-muted-foreground">{note}</p>}
    </div>
  );
}
