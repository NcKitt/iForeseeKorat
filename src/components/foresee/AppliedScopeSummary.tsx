import { usePreferences } from "@/components/foresee/PreferenceOnboarding";
import { DetailsDisclosure } from "@/components/foresee/primitives";
import { sectors } from "@/lib/foresee-data";
import { AUDIENCE_ROLES, MAX_PREFERRED_SECTORS } from "@/lib/preferences";

export function sectorLabel(slug: string) {
  const s = sectors.find((x) => x.slug === slug);
  return s?.short ?? s?.name ?? slug;
}

/** สรุปกรอบการอ่านที่ “ใช้อยู่จริง” พร้อมคำอธิบายว่าอะไรถูกกรองและอะไรไม่ถูกกรอง */
export function AppliedScopeSummary() {
  const { data } = usePreferences();
  const role =
    AUDIENCE_ROLES.find((r) => r.id === data?.audienceRole)?.label ?? "ยังไม่ได้เลือกบทบาท";
  const district = data?.preferredDistrict ?? "ทั้งจังหวัด";
  const chosen = (data?.preferredSectors ?? []).slice(0, MAX_PREFERRED_SECTORS);
  const domains = chosen.length > 0 ? `${chosen.length} โดเมน` : "ทุกโดเมน";

  return (
    <section
      aria-label="กรอบที่กำลังใช้"
      className="rounded-md border border-border bg-page px-3 py-2"
    >
      <p className="text-sm font-semibold text-foreground">
        กรอบที่กำลังใช้: {role} · {district} · {domains}
        {chosen.length > 0 && (
          <span className="font-normal text-muted-foreground">
            {" "}
            ({chosen.map(sectorLabel).join(" · ")})
          </span>
        )}
      </p>
      <DetailsDisclosure summary="ตัวกรองนี้มีผลกับส่วนใดบ้าง">
        <ul className="list-disc space-y-1 pl-4 text-sm text-foreground">
          <li>หน้าหนึ่ง — กรองตามโดเมนที่เลือก (เฉพาะฉบับปัจจุบัน)</li>
          <li>สรุปตามบทบาท — จัดลำดับตามบทบาทร่วมกับโดเมนที่เลือก</li>
          <li>ภาพข้อมูลรายอำเภอและหน้ายุทธศาสตร์ — เน้นอำเภอที่เลือก</li>
          <li>แหล่งข้อมูล วิธีวิเคราะห์ และคลังย้อนหลัง — ตั้งใจไม่กรอง เพื่อความโปร่งใส</li>
        </ul>
      </DetailsDisclosure>
    </section>
  );
}
