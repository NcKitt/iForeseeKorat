import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { AlertTriangle, ListChecks, Users } from "lucide-react";
import { StatusPill } from "@/components/foresee/primitives";
import { usePreferences } from "@/components/foresee/PreferenceOnboarding";
import { getRoleProfile } from "@/lib/role-profiles";
import { MAX_PREFERRED_SECTORS } from "@/lib/preferences";
import { fetchFrontPage, type StoryCard } from "@/lib/stories";

const NO_DATA = "ยังไม่มีข้อมูลยืนยัน";

const statusWeight: Record<string, number> = { urgent: 0, watch: 1, steady: 2, good: 3 };

function rank(a: StoryCard, b: StoryCard) {
  const w = (statusWeight[a.statusLevel] ?? 9) - (statusWeight[b.statusLevel] ?? 9);
  if (w !== 0) return w;
  return (b.asOf ?? "").localeCompare(a.asOf ?? "");
}

function Column({
  title,
  icon,
  tint,
  children,
}: {
  title: string;
  icon: React.ReactNode;
  tint: string;
  children: React.ReactNode;
}) {
  return (
    <section className={`${tint} min-w-0 rounded-md p-4`} aria-label={title}>
      <h3 className="flex items-center gap-1.5 text-sm font-bold text-foreground">
        {icon}
        {title}
      </h3>
      <div className="mt-2 space-y-2 text-sm leading-relaxed text-foreground">{children}</div>
    </section>
  );
}

/**
 * แถบตัดสินใจ 3 ช่องตามบทบาท — ใช้เฉพาะข้อความจากเรื่องที่เผยแพร่จริงเท่านั้น
 * หากไม่มีค่าในฐานข้อมูล จะแสดง “ยังไม่มีข้อมูลยืนยัน” ไม่สร้างข้อเท็จจริงหรือคำสั่งขึ้นเอง
 */
export function DecisionStrip() {
  const { data: prefs } = usePreferences();
  const profile = getRoleProfile(prefs?.audienceRole ?? null);
  const chosen = (prefs?.preferredSectors ?? []).slice(0, MAX_PREFERRED_SECTORS);

  const front = useQuery({ queryKey: ["front-page"], queryFn: fetchFrontPage });
  const current = front.data ?? [];

  // ใช้เฉพาะเรื่องของฉบับปัจจุบันเท่านั้น ไม่ดึงฉบับเก่ามาเติมช่องว่าง
  const urgent = current.filter((s) => s.statusLevel === "urgent");
  const scoped =
    chosen.length > 0 ? current.filter((s) => s.sectorSlug && chosen.includes(s.sectorSlug)) : current;
  const rolePriority = new Set(profile?.prioritySectors ?? []);
  const noDomainMatch = chosen.length > 0 && scoped.length === 0;

  // ลำดับความสำคัญ: สถานะเร่งด่วนมาก่อนเสมอ แล้วจึงใช้ความเกี่ยวข้องกับบทบาทเป็นตัวตัดสินรอง
  const pool = Array.from(
    new Map([...urgent, ...scoped].map((s) => [s.id, s])).values(),
  ).sort((a, b) => {
    const w = (statusWeight[a.statusLevel] ?? 9) - (statusWeight[b.statusLevel] ?? 9);
    if (w !== 0) return w;
    const ar = rolePriority.has(a.sectorSlug ?? "") ? 0 : 1;
    const br = rolePriority.has(b.sectorSlug ?? "") ? 0 : 1;
    if (ar !== br) return ar - br;
    return rank(a, b);
  });
  const top = pool.slice(0, 3);
  const impacts = top.filter((s) => s.impactTeaser);
  const loading = front.isLoading;


  return (
    <div className="grid gap-3 lg:grid-cols-3 [&>*]:min-w-0">
      <Column
        title="ต้องรู้ตอนนี้"
        tint="section-tint"
        icon={<AlertTriangle className="h-4 w-4 shrink-0 text-primary" aria-hidden />}
      >
        {loading ? (
          <p className="text-muted-foreground">กำลังโหลด…</p>
        ) : noDomainMatch && top.length === 0 ? (
          <p className="text-muted-foreground">
            ฉบับล่าสุดยังไม่มีเรื่องที่ตรงกับโดเมนที่เลือก (ไม่ดึงฉบับย้อนหลังมาแสดงแทน)
          </p>
        ) : top.length === 0 ? (
          <p className="text-muted-foreground">{NO_DATA}</p>
        ) : (
          <>
            {noDomainMatch && (
              <p className="text-xs font-semibold text-amber">
                ฉบับล่าสุดยังไม่มีเรื่องตรงกับโดเมนที่เลือก ด้านล่างคือสัญญาณเร่งด่วนนอกโดเมน
              </p>
            )}
            <ul className="space-y-2">
            {top.map((s) => (
              <li key={s.id}>
                <StatusPill status={s.statusLevel as never} className="mb-1" />
                <Link
                  to="/app/reports/$reportId"
                  params={{ reportId: s.id }}
                  className="block font-semibold text-foreground underline-offset-2 hover:underline"
                >
                  {s.headline}
                </Link>
                {chosen.length > 0 && !(s.sectorSlug && chosen.includes(s.sectorSlug)) && (
                  <p className="text-xs font-semibold text-amber">
                    สัญญาณเร่งด่วนของฉบับล่าสุด (นอกโดเมนที่เลือก)
                  </p>
                )}
                <p className="text-xs text-muted-foreground">
                  รอบ {s.slot} น. · ข้อมูล ณ{" "}
                  {s.asOf ? new Date(s.asOf).toLocaleString("th-TH", { dateStyle: "medium" }) : NO_DATA}
                </p>
              </li>
              ))}
            </ul>
          </>
        )}
      </Column>

      <Column
        title="กระทบใครหรือพื้นที่ใด"
        tint="section-tint-teal"
        icon={<Users className="h-4 w-4 shrink-0 text-teal" aria-hidden />}
      >
        {loading ? (
          <p className="text-muted-foreground">กำลังโหลด…</p>
        ) : impacts.length === 0 ? (
          <p className="text-muted-foreground">
            {NO_DATA} — ฉบับล่าสุดยังไม่ได้ระบุกลุ่มหรือพื้นที่ที่ได้รับผลกระทบ
          </p>
        ) : (
          <ul className="space-y-2">
            {impacts.map((s) => (
              <li key={s.id}>
                <p className="text-xs font-semibold text-muted-foreground">{s.headline}</p>
                <p>{s.impactTeaser}</p>
              </li>
            ))}
          </ul>
        )}
      </Column>

      <Column
        title="ตรวจหรือทำอะไรต่อ"
        tint="section-tint-amber"
        icon={<ListChecks className="h-4 w-4 shrink-0 text-amber" aria-hidden />}
      >
        {profile ? (
          <>
            <ul className="list-disc space-y-1 pl-4">
              {profile.decisionQuestions.slice(0, 3).map((q) => (
                <li key={q}>{q}</li>
              ))}
            </ul>
            <p className="text-xs text-muted-foreground">
              เป็นคำถามสำหรับตรวจสอบ ไม่ใช่คำสั่งหรือข้อสรุปเชิงข้อเท็จจริง
            </p>
          </>
        ) : (
          <p className="text-muted-foreground">
            เลือกบทบาทของคุณที่แถบด้านบน เพื่อให้ระบบแสดงคำถามที่ควรตรวจก่อนตัดสินใจ
          </p>
        )}
        <nav aria-label="ทางลัด" className="flex flex-wrap gap-x-4 gap-y-1 pt-1 text-xs font-semibold">
          <Link to="/app/forecast" className="text-teal underline underline-offset-2">
            ยุทธศาสตร์จากข้อมูล
          </Link>
          <Link to="/app/sources" className="text-teal underline underline-offset-2">
            แหล่งข้อมูล
          </Link>
          <Link to="/app/methods" className="text-teal underline underline-offset-2">
            วิธีวิเคราะห์
          </Link>
        </nav>
      </Column>
    </div>
  );
}
