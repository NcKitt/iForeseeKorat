import { Link } from "@tanstack/react-router";
import { Info } from "lucide-react";

const AI_DISCLAIMER =
  "ข้อควรทราบ: ข้อมูล สรุป บทวิเคราะห์ การคาดการณ์ และข้อเสนอแนะบนเว็บไซต์นี้จัดทำหรือประมวลผลด้วยระบบปัญญาประดิษฐ์ (AI) จากแหล่งข้อมูลที่ระบุ จึงอาจมีความคลาดเคลื่อน ไม่ครบถ้วน หรือล้าสมัย โปรดตรวจสอบกับแหล่งข้อมูลต้นทางและผู้เชี่ยวชาญที่เกี่ยวข้องก่อนนำไปใช้ตัดสินใจ เว็บไซต์นี้เป็นเพียงข้อมูลประกอบการตัดสินใจ ไม่ใช่คำสั่งหรือการรับรองผลลัพธ์";

export function AiDisclaimerFooter() {
  return (
    <footer className="border-t border-border bg-muted/40" aria-labelledby="ai-disclaimer-heading">
      <aside className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-8">
        <div className="flex gap-3">
          <Info className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden />
          <div className="min-w-0">
            <h2 id="ai-disclaimer-heading" className="text-sm font-bold text-foreground">
              ข้อจำกัดและคำเตือนเกี่ยวกับ AI
            </h2>
            <p className="mt-1.5 break-words text-sm leading-relaxed text-foreground">
              {AI_DISCLAIMER}
            </p>
            <nav aria-label="ลิงก์ความโปร่งใส" className="mt-3 flex flex-wrap gap-x-5 gap-y-2">
              <Link
                to="/app/sources"
                className="text-sm font-semibold text-teal underline underline-offset-4 hover:text-primary"
              >
                แหล่งข้อมูล
              </Link>
              <Link
                to="/app/methods"
                className="text-sm font-semibold text-teal underline underline-offset-4 hover:text-primary"
              >
                วิธีวิเคราะห์และความโปร่งใส
              </Link>
            </nav>
          </div>
        </div>
      </aside>
    </footer>
  );
}
