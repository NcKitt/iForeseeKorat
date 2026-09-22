import { useState } from "react";
import { Check, MessageSquarePlus, Send } from "lucide-react";
import { Button } from "@/components/ui/button";

/**
 * กล่องรับความคิดเห็นของผู้ใช้ (สาธารณะ) — ส่งเข้า /api/feedback เก็บใน MySQL
 * ไม่ต้องล็อกอิน ใช้ได้ในโหมด Open Pilot
 */
export function FeedbackBox() {
  const [message, setMessage] = useState("");
  const [contact, setContact] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const text = message.trim();
    if (text.length < 2 || state === "sending") return;
    setState("sending");
    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          message: text,
          contact: contact.trim() || undefined,
          page: typeof window !== "undefined" ? window.location.pathname : undefined,
        }),
      });
      if (!res.ok) throw new Error(String(res.status));
      setMessage("");
      setContact("");
      setState("done");
    } catch {
      setState("error");
    }
  }

  if (state === "done") {
    return (
      <section className="surface-panel p-5" aria-live="polite">
        <div className="flex items-start gap-2.5">
          <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-success-bg text-success">
            <Check className="h-4 w-4" aria-hidden />
          </span>
          <div>
            <h3 className="font-semibold text-foreground">ขอบคุณสำหรับความคิดเห็น</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              ทีมงานได้รับข้อความของคุณแล้ว จะนำไปพิจารณาปรับปรุงระบบต่อไป
            </p>
            <button
              type="button"
              className="mt-2 text-sm font-semibold text-teal hover:underline"
              onClick={() => setState("idle")}
            >
              ส่งความคิดเห็นเพิ่มเติม
            </button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="surface-panel p-5">
      <div className="flex items-center gap-2">
        <MessageSquarePlus className="h-5 w-5 text-teal" aria-hidden />
        <h3 className="font-semibold text-foreground">แสดงความคิดเห็น / แจ้งปัญหาการใช้งาน</h3>
      </div>
      <p className="mt-1 text-sm text-muted-foreground">
        พบข้อผิดพลาด อยากได้ฟีเจอร์ หรือมีข้อเสนอแนะเรื่องข้อมูล/การแสดงผล บอกเราได้ที่นี่
      </p>
      <form className="mt-3 space-y-3" onSubmit={onSubmit}>
        <textarea
          value={message}
          onChange={(e) => {
            setMessage(e.target.value);
            if (state === "error") setState("idle");
          }}
          rows={3}
          maxLength={8000}
          required
          placeholder="พิมพ์ความคิดเห็นของคุณ…"
          className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground focus-visible:border-teal focus-visible:outline-none"
          aria-label="ความคิดเห็น"
        />
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <input
            type="text"
            value={contact}
            onChange={(e) => setContact(e.target.value)}
            maxLength={255}
            placeholder="อีเมล/เบอร์/LINE เผื่อให้ติดต่อกลับ (ไม่บังคับ)"
            className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground focus-visible:border-teal focus-visible:outline-none sm:flex-1"
            aria-label="ช่องทางติดต่อกลับ (ไม่บังคับ)"
          />
          <Button type="submit" disabled={message.trim().length < 2 || state === "sending"} className="shrink-0">
            <Send className="mr-1.5 h-4 w-4" aria-hidden />
            {state === "sending" ? "กำลังส่ง…" : "ส่งความคิดเห็น"}
          </Button>
        </div>
        {state === "error" && (
          <p role="alert" className="text-sm font-medium text-risk">
            ส่งไม่สำเร็จ กรุณาลองใหม่อีกครั้ง
          </p>
        )}
      </form>
    </section>
  );
}
