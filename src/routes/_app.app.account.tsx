import { createFileRoute } from "@tanstack/react-router";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/foresee/primitives";
import { PreferenceForm, usePreferences } from "@/components/foresee/PreferenceOnboarding";
import { emptyPreferences } from "@/lib/preferences";
import { useDemoTier } from "@/lib/demo-tier";
import { useSession } from "@/lib/session";
import { tiers } from "@/lib/foresee-data";


const title = "บัญชีของฉัน — iForesee KORAT";
const description = "จัดการสมาชิก อุปกรณ์ที่ลงทะเบียน เซสชัน และนโยบายบัญชีระบุตัวบุคคลของ iForesee KORAT";

export const Route = createFileRoute("/_app/app/account")({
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
  component: AccountPage,
});

function AccountPage() {
  const { tier } = useDemoTier();
  const { profile, user } = useSession();
  const current = tiers.find((t) => t.id === tier);
  const { data: prefs, isLoading: prefsLoading } = usePreferences();


  return (
    <div className="space-y-6">
      <PageHeader
        title="บัญชีของฉัน"
        description="ข้อมูลสมาชิก สิทธิ์การเข้าถึง และการตั้งค่าส่วนบุคคลจากระบบจริง"
      />

      <section className="surface-panel p-5">
        <h2 className="font-semibold text-foreground">ข้อมูลสมาชิก</h2>
        <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-xs text-muted-foreground">ชื่อผู้ใช้</dt>
            <dd className="text-foreground">{profile?.displayName ?? user?.email ?? "—"}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">อีเมล</dt>
            <dd className="text-foreground">{profile?.email ?? user?.email ?? "—"}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">ระดับสมาชิกปัจจุบัน</dt>
            <dd className="text-foreground">{current?.name}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">สถานะการชำระเงิน</dt>
            <dd className="text-foreground">ยังไม่เปิดให้ชำระเงินในเฟสนี้</dd>
          </div>
        </dl>
        <p className="mt-3 text-xs text-muted-foreground">
          สิทธิ์การเข้าถึงเนื้อหาบังคับใช้ที่ฐานข้อมูล (RLS) ไม่ใช่การซ่อนบนหน้าจอ
        </p>
      </section>

      <section className="surface-panel p-5">
        <h2 className="font-semibold text-foreground">การตั้งค่าประสบการณ์ส่วนบุคคล</h2>
        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
          ใช้จัดลำดับและคัดเลือกเนื้อหาที่แสดงให้คุณเท่านั้น ไม่เกี่ยวข้องกับระดับสมาชิกหรือสิทธิ์การเข้าถึงเนื้อหา
          ซึ่งบังคับใช้ที่ฐานข้อมูล
        </p>
        <div className="mt-4">
          {prefsLoading ? (
            <p className="text-sm text-muted-foreground">กำลังโหลดการตั้งค่า…</p>
          ) : (
            <PreferenceForm initial={prefs ?? emptyPreferences} />
          )}
        </div>
      </section>


      <section className="surface-panel p-5">
        <h2 className="font-semibold text-foreground">อุปกรณ์และเซสชัน</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          การจัดการอุปกรณ์ที่ลงทะเบียนและเซสชันการใช้งาน <span className="font-semibold text-foreground">ยังไม่เปิดใช้งาน</span>{" "}
          ระบบจึงยังไม่แสดงรายการอุปกรณ์หรือเซสชันใด ๆ
        </p>
      </section>

      <section className="surface-panel p-5">
        <h2 className="font-semibold text-foreground">นโยบายบัญชีระบุตัวบุคคล</h2>
        <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-foreground">
          <li>บัญชีเป็นแบบระบุตัวบุคคล ห้ามใช้ร่วมกับผู้อื่น</li>
          <li>สิทธิ์การเข้าถึงเนื้อหาบังคับใช้ที่ฐานข้อมูล (RLS) ไม่ใช่การซ่อนบนหน้าจอ</li>
          <li>ระบบบันทึกเหตุการณ์การเข้าถึงเพื่อการตรวจสอบ</li>
        </ul>
        <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
          ระบบใช้ลายน้ำเฉพาะบุคคลบนหน้าจอและไฟล์ดาวน์โหลดเพื่อลดการเผยแพร่ต่อโดยไม่ได้รับอนุญาต
          อย่างไรก็ตาม ระบบไม่สามารถป้องกันการถ่ายภาพหน้าจอได้อย่างสมบูรณ์
        </p>
      </section>
    </div>
  );
}
