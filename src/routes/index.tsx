import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  CalendarClock,
  Check,
  FileSearch,
  LineChart,
  ShieldCheck,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DisclaimerBlock } from "@/components/foresee/primitives";
import { DemoButton } from "@/components/foresee/DemoButton";
import { SHORT_DISCLAIMER, TAGLINE, editionSlots, sectors, tiers } from "@/lib/foresee-data";

const title = "iForesee KORAT — ข่าวกรองจังหวัดนครราชสีมาเพื่อการตัดสินใจ";
const description =
  "แพลตฟอร์มข่าวกรองและรายงานดิจิทัลของจังหวัดนครราชสีมา รวบรวมหลักฐาน อธิบายผลกระทบ และคาดการณ์อย่างโปร่งใส เพื่อประกอบการตัดสินใจ";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Landing,
});

const howItWorks = [
  {
    icon: FileSearch,
    title: "รวบรวมหลักฐานที่ตรวจสอบได้",
    detail: "ดึงข้อมูลจากแหล่งที่ได้รับอนุมัติ บันทึกสำเนาต้นทาง วันที่ และผู้เป็นเจ้าของข้อมูลทุกครั้ง",
  },
  {
    icon: LineChart,
    title: "อธิบายการเปลี่ยนแปลงและผลกระทบ",
    detail: "วิเคราะห์ข้ามสาขา ระบุว่าอะไรเปลี่ยน เพราะอะไร และกระทบใครในพื้นที่",
  },
  {
    icon: CalendarClock,
    title: "มองล่วงหน้าอย่างโปร่งใส",
    detail: "คาดการณ์พร้อมช่วงความไม่แน่นอน ฉากทัศน์ และข้อจำกัดของวิธีการที่ใช้",
  },
];

const commitments = [
  "ทุกข้อความสำคัญมีรหัสอ้างอิงและสายที่มาของหลักฐาน",
  "ระบุชัดเจนว่าเป็นข้อเท็จจริง ค่าที่คำนวณ สัญญาณเบื้องต้น ค่าประมาณการ หรือข้อเสนอแนะจาก AI",
  "ไม่นำค่าระดับประเทศหรือภูมิภาคมาแสดงเป็นค่าของจังหวัด",
  "ทุกการวิเคราะห์เชื่อมกับ Method Card และ Model Card ที่เปิดเผยวิธี ข้อสมมติ และข้อจำกัด",
  "การแก้ไขจะสร้างเวอร์ชันใหม่เสมอ ไม่ลบประวัติเดิม",
];

function Landing() {
  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-4">
          <div className="flex min-w-0 items-center gap-2">
            <span className="font-semibold tracking-tight text-primary">iForesee</span>
            <span className="text-sm font-medium text-teal">KORAT</span>
          </div>
          <Button asChild size="sm">
            <Link to="/login">เข้าสู่ระบบ</Link>
          </Button>
        </div>
      </header>

      <main>
        <section className="border-b border-border bg-primary text-primary-foreground">
          <div className="mx-auto max-w-6xl px-5 py-16 md:py-20">
            <Badge className="bg-primary-foreground/15 text-primary-foreground">
              Pilot 14 วัน — ระบบทดลองใช้งานจริง
            </Badge>
            <h1 className="mt-5 max-w-3xl text-3xl font-bold leading-snug md:text-4xl">
              ข่าวกรองจังหวัดนครราชสีมา สำหรับผู้ที่ต้องตัดสินใจบนหลักฐาน
            </h1>
            <p className="mt-4 max-w-2xl text-lg text-primary-foreground/85">{TAGLINE}</p>
            <p className="mt-4 max-w-2xl text-sm leading-relaxed text-primary-foreground/75">
              iForesee KORAT รวบรวมหลักฐานที่ผ่านการอนุมัติ อธิบายการเปลี่ยนแปลงและผลกระทบ
              พร้อมการคาดการณ์ ฉากทัศน์ และข้อเสนอแนะอย่างโปร่งใส
              เพื่อสนับสนุนการตัดสินใจของผู้ใช้ ระบบนี้ไม่ใช่ระบบสั่งการ ไม่ใช่ระบบอนุมัติ
              และไม่ใช่ระบบกำหนดนโยบายโดยอัตโนมัติ
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <DemoButton size="lg" variant="secondary" label="ทดลองใช้งานทันที — ระดับสูงสุด" />
              <Button asChild size="lg" variant="outline" className="border-primary-foreground/30 bg-transparent text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground">
                <Link to="/login">
                  เข้าสู่ระบบด้วยบัญชี
                  <ArrowRight className="ml-1.5 h-4 w-4" />
                </Link>
              </Button>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-5 py-14">
          <h2 className="text-xl font-semibold text-foreground">ระบบทำงานอย่างไร</h2>
          <div className="mt-6 grid gap-5 md:grid-cols-3">
            {howItWorks.map((s) => (
              <article key={s.title} className="surface-panel p-6">
                <s.icon className="h-6 w-6 text-teal" aria-hidden />
                <h3 className="mt-4 font-semibold text-foreground">{s.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{s.detail}</p>
              </article>
            ))}
          </div>

          <div className="surface-panel mt-6 grid gap-4 p-6 sm:grid-cols-2">
            {editionSlots.map((e) => (
              <div key={e.time} className="rounded-md border border-border p-4">
                <p className="text-lg font-bold text-primary">{e.time} น.</p>
                <p className="mt-1 text-sm text-foreground">{e.name}</p>
              </div>
            ))}
            <p className="text-xs text-muted-foreground sm:col-span-2">
              อัปเดตวันละ 2 รอบตามเวลาประเทศไทย พร้อมสรุปรายสัปดาห์ รายเดือน และรายงานพิเศษ
            </p>
          </div>
        </section>

        <section className="border-y border-border bg-card">
          <div className="mx-auto max-w-6xl px-5 py-14">
            <div className="flex items-start gap-3">
              <ShieldCheck className="mt-1 h-6 w-6 shrink-0 text-teal" aria-hidden />
              <div>
                <h2 className="text-xl font-semibold text-foreground">
                  คำมั่นด้านความโปร่งใสของหลักฐาน
                </h2>
                <ul className="mt-4 space-y-2">
                  {commitments.map((c) => (
                    <li key={c} className="flex gap-2 text-sm leading-relaxed text-foreground">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-teal" aria-hidden />
                      <span>{c}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-5 py-14">
          <h2 className="text-xl font-semibold text-foreground">ครอบคลุม 14 สาขาของจังหวัด</h2>
          <ul className="mt-5 flex flex-wrap gap-2">
            {sectors.map((s) => (
              <li
                key={s.slug}
                className="rounded-md border border-border bg-card px-3 py-1.5 text-sm text-foreground"
              >
                {s.order}. {s.short}
              </li>
            ))}
          </ul>
        </section>

        <section id="tiers" className="border-t border-border bg-card">
          <div className="mx-auto max-w-6xl px-5 py-14">
            <h2 className="text-xl font-semibold text-foreground">เปรียบเทียบระดับสมาชิก</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              บุคคลใดก็ได้สามารถสมัครสมาชิกระดับใดก็ได้ ไม่จำกัดอาชีพหรือหน่วยงานต้นสังกัด
              ผู้ใช้ทุกระดับเป็นผู้อ่านข้อมูลเท่านั้น
            </p>
            <div className="mt-6 grid gap-5 lg:grid-cols-3">
              {tiers.map((t) => (
                <article
                  key={t.id}
                  className={`surface-panel flex flex-col p-6 ${
                    t.id === "strategy" ? "border-teal" : ""
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-lg font-semibold text-primary">{t.name}</h3>
                    {t.id === "strategy" && (
                      <Badge className="bg-teal text-teal-foreground">ระดับสูงสุด</Badge>
                    )}
                  </div>
                  <p className="mt-1 text-sm font-medium text-amber">{t.price}</p>
                  <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{t.summary}</p>
                  <ul className="mt-4 flex-1 space-y-2">
                    {t.features.map((f) => (
                      <li key={f} className="flex gap-2 text-sm leading-relaxed text-foreground">
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-teal" aria-hidden />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>
            <p className="mt-5 text-xs text-muted-foreground">
              ยังไม่เปิดให้ชำระเงินในขณะนี้ ระบบอยู่ระหว่างการพัฒนาและทดสอบ
            </p>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-5 py-12">
          <DisclaimerBlock variant="short" />
        </section>
      </main>

      <footer className="border-t border-border bg-card py-8">
        <div className="mx-auto max-w-6xl px-5 text-xs leading-relaxed text-muted-foreground">
          <p className="font-medium text-foreground">iForesee KORAT</p>
          <p className="mt-1">{SHORT_DISCLAIMER}</p>
          <p className="mt-1">
            เนื้อหาทั้งหมดในเฟสนี้เป็นข้อมูลจำลองเพื่อสาธิต ไม่ใช่ข้อมูลจริงของจังหวัดนครราชสีมา
            และไม่ได้แสดงถึงการรับรองจากหน่วยงานราชการใด
          </p>
        </div>
      </footer>
    </div>
  );
}
