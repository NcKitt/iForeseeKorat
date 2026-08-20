/**
 * แผงการอ่านค่าและแปลผล (ใช้ซ้ำทั้งสามโมดูล)
 * ถ้อยคำถูกเลือกด้วยกฎตายตัวจากค่าที่ยืนยันแล้ว ไม่มีการเรียก LLM ขณะแสดงผล — MC-INTERP-01
 */

import { Link } from "@tanstack/react-router";
import { BarChart3, CheckCircle2, HelpCircle, Info, ListChecks, Search, Users } from "lucide-react";
import { DetailsDisclosure } from "@/components/foresee/primitives";
import type { Interpretation, InterpItem, InterpTag } from "@/lib/strategic-analysis";

const TAG_META: Record<InterpTag, { label: string; className: string }> = {
  fact: { label: "ข้อเท็จจริงจากข้อมูล", className: "bg-positive-bg text-positive" },
  analysis: { label: "ข้อสังเกตเชิงวิเคราะห์", className: "bg-neutral-status-bg text-foreground" },
  ai: { label: "ข้อเสนอแนะจากระบบ AI", className: "bg-amber-bg text-amber" },
};

function TagBadge({ tag }: { tag: InterpTag }) {
  const meta = TAG_META[tag];
  const Icon = tag === "fact" ? CheckCircle2 : tag === "analysis" ? Search : Info;
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1 rounded-sm px-1.5 py-0.5 text-[11px] font-bold ${meta.className}`}
    >
      <Icon className="h-3 w-3" aria-hidden />
      {meta.label}
    </span>
  );
}

function Part({
  icon: Icon,
  title,
  children,
}: {
  icon: typeof Info;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="border-t border-border pt-3 first:border-t-0 first:pt-0">
      <h4 className="flex items-center gap-1.5 text-sm font-bold text-foreground">
        <Icon className="h-4 w-4 shrink-0 text-teal" aria-hidden />
        {title}
      </h4>
      <div className="mt-1.5 space-y-1.5">{children}</div>
    </div>
  );
}

function TaggedList({ items }: { items: InterpItem[] }) {
  return (
    <ul className="space-y-2">
      {items.map((item) => (
        <li key={item.text} className="flex flex-col gap-1 sm:flex-row sm:items-start sm:gap-2">
          <TagBadge tag={item.tag} />
          <span className="text-sm leading-relaxed text-foreground">{item.text}</span>
        </li>
      ))}
    </ul>
  );
}

function PlainList({ items }: { items: string[] }) {
  return (
    <ul className="list-disc space-y-1 pl-5 text-sm leading-relaxed text-foreground">
      {items.map((t) => (
        <li key={t}>{t}</li>
      ))}
    </ul>
  );
}

export function InterpretationPanel({
  interpretation,
  titleSuffix,
}: {
  interpretation: Interpretation;
  titleSuffix?: string;
}) {
  const hasAi = interpretation.next.some((i) => i.tag === "ai");
  return (
    <section
      aria-label={`การอ่านค่าและแปลผล${titleSuffix ? ` — ${titleSuffix}` : ""}`}
      className="rounded-md border border-border bg-muted/40 p-4"
    >
      <h3 className="text-base font-bold text-foreground">
        การอ่านค่าและแปลผล
        {titleSuffix && <span className="font-semibold text-muted-foreground"> — {titleSuffix}</span>}
      </h3>

      <div className="mt-3 space-y-3">
        <Part icon={HelpCircle} title="อ่านกราฟนี้อย่างไร">
          <PlainList items={interpretation.how} />
        </Part>
        <Part icon={BarChart3} title="สิ่งที่ข้อมูลกำลังบอก">
          <TaggedList items={interpretation.what} />
        </Part>
        <Part icon={Info} title="ทำไมจึงสำคัญ">
          <PlainList items={interpretation.why} />
        </Part>
        <Part icon={Users} title="ใครนำไปใช้ได้">
          <PlainList items={interpretation.who} />
        </Part>
        <Part icon={ListChecks} title="ควรตรวจหรือทำอะไรต่อ">
          <TaggedList items={interpretation.next} />
        </Part>
      </div>

      {hasAi && (
        <div className="mt-3">
          <DetailsDisclosure summary="ข้อเสนอแนะจากระบบ AI นี้หมายความว่าอย่างไร">
            <p className="text-xs leading-relaxed text-muted-foreground">
              ถ้อยคำของข้อเสนอแนะเป็นแม่แบบภาษาที่ระบบช่วยร่างไว้ล่วงหน้า และถูกเลือกมาแสดงด้วยกฎตายตัวจากค่าที่ยืนยันแล้วในฐานข้อมูล
              ไม่ใช่การคำนวณด้วยแบบจำลองภาษาขณะเปิดหน้านี้ ไม่ใช่คำสั่งราชการ ไม่ใช่ข้อสรุปเชิงเหตุ–ผล
              และไม่ใช่การรับประกันผลลัพธ์ ผู้ใช้ควรตรวจกับหน่วยงานต้นทางและใช้ดุลยพินิจก่อนตัดสินใจ
            </p>
          </DetailsDisclosure>
        </div>
      )}

      <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
        วิธีที่ใช้: {interpretation.methodCodes.join(" · ")} ·{" "}
        <Link to="/app/methods" className="text-teal underline underline-offset-2">
          ดูวิธีการทั้งหมด
        </Link>{" "}
        ·{" "}
        <Link to="/app/sources" className="text-teal underline underline-offset-2">
          ดูแหล่งข้อมูล
        </Link>
      </p>
    </section>
  );
}
