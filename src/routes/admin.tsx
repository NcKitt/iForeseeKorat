import { useCallback, useEffect, useState } from "react";
import { createFileRoute, redirect, useNavigate } from "@tanstack/react-router";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import type { TierId } from "@/lib/foresee-data";

const title = "แผงปฏิบัติการผู้ดูแลระบบ — iForesee KORAT";
const description = "แผงปฏิบัติการภายในสำหรับผู้ดูแลระบบ iForesee KORAT (เข้าถึงเฉพาะผู้ได้รับสิทธิ์)";

export const Route = createFileRoute("/admin")({
  ssr: false,
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { name: "robots", content: "noindex, nofollow" },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  beforeLoad: async () => {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) throw redirect({ to: "/login" });
    const { data: roles } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", data.user.id)
      .eq("role", "system_admin");
    return { isAdmin: Boolean(roles && roles.length > 0), user: data.user };
  },
  component: AdminPage,
});

type CustomerRow = {
  id: string;
  email: string | null;
  display_name: string | null;
  created_at: string;
  tier: TierId | null;
  status: string | null;
};

type EditionRow = {
  id: string;
  edition_date: string;
  slot: string;
  name: string;
  status: string;
  published_at: string;
};

type ReportRow = {
  id: string;
  headline: string;
  sector_slug: string | null;
  min_tier: string;
  status: string;
  as_of: string;
  is_demo: boolean | null;
  review_status: string | null;
  review_note: string | null;
  generated_by: string | null;
  edition_id: string;
  editions: { slot: string; edition_date: string } | null;
};

type PipelineRunRow = {
  id: string;
  run_key: string;
  run_date: string;
  slot: string;
  status: string;
  started_at: string;
  finished_at: string | null;
  source_count: number;
  report_count: number;
  warning_count: number;
  error_message: string | null;
  engine_provider: string | null;
  engine_model: string | null;
};

const RUN_STATUS_LABEL: Record<string, string> = {
  started: "เริ่มทำงาน",
  validating: "กำลังตรวจสอบข้อมูล",
  review: "รอการตรวจทาน",
  approved: "อนุมัติแล้ว",
  published: "เผยแพร่แล้ว",
  failed: "ล้มเหลว",
  no_change: "ไม่พบการเปลี่ยนแปลงที่มีนัยสำคัญ",
};

const REVIEW_LABEL: Record<string, string> = {
  pending: "รอตรวจทาน",
  approved: "อนุมัติแล้ว",
  rejected: "ปฏิเสธ",
  needs_revision: "ขอให้แก้ไข",
};

function formatThai(iso: string | null) {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("th-TH", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Bangkok",
  });
}

const TIER_LABEL: Record<string, string> = {
  pulse: "Pulse (ฟรี)",
  insight: "Insight",
  strategy: "Strategy",
};

function AccessDenied() {
  const navigate = useNavigate();
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-5">
      <div className="surface-panel max-w-md space-y-3 p-6 text-center">
        <h1 className="text-lg font-semibold text-foreground">ไม่มีสิทธิ์เข้าถึง</h1>
        <p className="text-sm text-muted-foreground">
          หน้านี้สงวนไว้สำหรับผู้ดูแลระบบ (system_admin) เท่านั้น บัญชีของท่านไม่ได้รับสิทธิ์
        </p>
        <Button onClick={() => navigate({ to: "/app" })}>กลับสู่หน้าหลัก</Button>
      </div>
    </div>
  );
}

function AdminPage() {
  const { isAdmin } = Route.useRouteContext();
  if (!isAdmin) return <AccessDenied />;
  return <AdminConsole />;
}

function AdminConsole() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [customers, setCustomers] = useState<CustomerRow[]>([]);
  const [editions, setEditions] = useState<EditionRow[]>([]);
  const [reports, setReports] = useState<ReportRow[]>([]);
  const [runs, setRuns] = useState<PipelineRunRow[]>([]);
  const [reviewingId, setReviewingId] = useState<string | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const [profilesRes, entitlementsRes, editionsRes, reportsRes, runsRes] = await Promise.all([
      supabase.from("profiles").select("id, email, display_name, created_at").order("created_at"),
      supabase.from("user_entitlements").select("user_id, tier_id, status"),
      supabase.from("editions").select("id, edition_date, slot, name, status, published_at").order("edition_date", { ascending: false }).limit(20),
      supabase
        .from("reports")
        .select(
          "id, headline, sector_slug, min_tier, status, as_of, is_demo, review_status, review_note, generated_by, edition_id, editions(slot, edition_date)",
        )
        .order("as_of", { ascending: false })
        .limit(80),
      supabase
        .from("pipeline_runs")
        .select(
          "id, run_key, run_date, slot, status, started_at, finished_at, source_count, report_count, warning_count, error_message, engine_provider, engine_model",
        )
        .order("run_date", { ascending: false })
        .order("started_at", { ascending: false })
        .limit(10),
    ]);

    const firstError =
      profilesRes.error ?? entitlementsRes.error ?? editionsRes.error ?? reportsRes.error ?? runsRes.error;
    if (firstError) {
      setError(firstError.message);
      setLoading(false);
      return;
    }

    const entMap = new Map<string, { tier: TierId; status: string }>();
    for (const e of entitlementsRes.data ?? []) {
      const row = e as { user_id: string; tier_id: string; status: string };
      if (row.status === "active" || !entMap.has(row.user_id)) {
        entMap.set(row.user_id, { tier: row.tier_id as TierId, status: row.status });
      }
    }

    setCustomers(
      (profilesRes.data ?? []).map((p) => {
        const row = p as { id: string; email: string | null; display_name: string | null; created_at: string };
        const ent = entMap.get(row.id);
        return { ...row, tier: ent?.tier ?? null, status: ent?.status ?? null };
      }),
    );
    setEditions((editionsRes.data ?? []) as EditionRow[]);
    setReports((reportsRes.data ?? []) as unknown as ReportRow[]);
    setRuns((runsRes.data ?? []) as unknown as PipelineRunRow[]);
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const changeTier = async (userId: string, tier: TierId) => {
    setSavingId(userId);
    setNotice(null);
    setError(null);
    const { data: existing } = await supabase
      .from("user_entitlements")
      .select("id")
      .eq("user_id", userId)
      .maybeSingle();

    const res = existing?.id
      ? await supabase
          .from("user_entitlements")
          .update({ tier_id: tier, status: "active" })
          .eq("id", (existing as { id: string }).id)
      : await supabase.from("user_entitlements").insert({ user_id: userId, tier_id: tier, status: "active" });

    setSavingId(null);
    if (res.error) {
      setError(`ปรับระดับสมาชิกไม่สำเร็จ: ${res.error.message}`);
      return;
    }
    setNotice("ปรับระดับสมาชิกเรียบร้อยแล้ว");
    setCustomers((prev) => prev.map((c) => (c.id === userId ? { ...c, tier, status: "active" } : c)));
  };

  const logAudit = async (action: string, entityId: string, metadata: Record<string, string>) => {
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) return;
    await supabase.from("audit_events").insert({
      actor_id: auth.user.id,
      action,
      entity_type: "report",
      entity_id: entityId,
      metadata: metadata as Record<string, string>,
    });
  };

  const reviewReport = async (
    report: ReportRow,
    decision: "approved" | "rejected" | "needs_revision",
  ) => {
    setReviewingId(report.id);
    setNotice(null);
    setError(null);

    const { error: upErr } = await supabase
      .from("reports")
      .update({
        review_status: decision,
        reviewed_at: new Date().toISOString(),
        status: decision === "approved" ? "published" : "staging",
      })
      .eq("id", report.id);
    if (upErr) {
      setReviewingId(null);
      setError(`บันทึกผลการตรวจทานไม่สำเร็จ: ${upErr.message}`);
      return;
    }

    if (decision === "approved" && report.edition_id) {
      // เผยแพร่รอบต้นทางเมื่อมีอย่างน้อยหนึ่งเรื่องที่ผ่านการอนุมัติ
      await supabase
        .from("editions")
        .update({ status: "published" })
        .eq("id", report.edition_id)
        .neq("status", "published");
    }

    await logAudit(`report_review_${decision}`, report.id, {
      headline: report.headline,
      edition_id: report.edition_id ?? "",
    });

    setReviewingId(null);
    setNotice(
      decision === "approved"
        ? "อนุมัติและเผยแพร่เรื่องเรียบร้อยแล้ว"
        : decision === "rejected"
          ? "ปฏิเสธเรื่องเรียบร้อยแล้ว"
          : "ส่งเรื่องกลับเพื่อแก้ไขเรียบร้อยแล้ว",
    );
    void load();
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    void navigate({ to: "/login" });
  };

  const publishedReports = reports.filter((r) => r.status === "published").length;
  const reviewQueue = reports.filter(
    (r) => r.status === "staging" || r.review_status === "pending" || r.review_status === "needs_revision",
  );

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-primary px-5 py-3 text-primary-foreground">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-3">
          <span className="font-semibold">iForesee KORAT · แผงปฏิบัติการผู้ดูแลระบบ</span>
          <Badge className="bg-amber text-amber-foreground">เฉพาะภายใน</Badge>
          <div className="ml-auto flex gap-2">
            <Button size="sm" variant="secondary" onClick={() => void load()}>
              รีเฟรชข้อมูล
            </Button>
            <Button size="sm" variant="secondary" onClick={() => void signOut()}>
              ออกจากระบบ
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-5 py-8">
        {error ? (
          <div role="alert" className="rounded-md border border-risk/40 bg-risk/10 p-4 text-sm text-foreground">
            {error}
          </div>
        ) : null}
        {notice ? (
          <div role="status" className="rounded-md border border-teal/40 bg-teal/10 p-4 text-sm text-foreground">
            {notice}
          </div>
        ) : null}

        <section aria-label="สรุปภาพรวม" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: "บัญชีลูกค้าทั้งหมด", value: customers.length },
            { label: "สิทธิ์ที่ใช้งานอยู่", value: customers.filter((c) => c.status === "active").length },
            { label: "รอบเผยแพร่ (ล่าสุด 20 รอบ)", value: editions.length },
            { label: "รายงานที่เผยแพร่แล้ว", value: publishedReports },
            { label: "รอตรวจทาน", value: reviewQueue.length },
          ].map((s) => (
            <div key={s.label} className="surface-panel p-4">
              <p className="text-xs text-muted-foreground">{s.label}</p>
              <p className="mt-1 text-2xl font-bold text-primary">{loading ? "—" : s.value}</p>
            </div>
          ))}
        </section>

        <section className="surface-panel p-5">
          <h2 className="text-base font-bold text-foreground">สถานะรอบประมวลผล (Pipeline)</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            อัปเดตวันละ 2 รอบ เวลา 06:00 และ 16:00 น. (เวลาประเทศไทย)
          </p>
          <p className="mt-2 text-sm text-foreground">
            อัปเดตสำเร็จล่าสุด:{" "}
            <span className="font-bold">
              {formatThai(
                runs.find((r) => r.status === "published")?.finished_at ??
                  runs.find((r) => r.status === "published")?.started_at ??
                  null,
              )}
            </span>
          </p>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[46rem] text-sm">
              <caption className="sr-only">ตารางรอบประมวลผลล่าสุด</caption>
              <thead>
                <tr className="border-b border-border text-left text-xs text-muted-foreground">
                  <th scope="col" className="py-2">วันที่</th>
                  <th scope="col" className="py-2">รอบ</th>
                  <th scope="col" className="py-2">สถานะ</th>
                  <th scope="col" className="py-2">แหล่งข้อมูล</th>
                  <th scope="col" className="py-2">เรื่อง</th>
                  <th scope="col" className="py-2">คำเตือน</th>
                  <th scope="col" className="py-2">ข้อผิดพลาด</th>
                </tr>
              </thead>
              <tbody>
                {runs.map((r) => (
                  <tr key={r.id} className="border-b border-border last:border-0">
                    <td className="py-2 text-foreground">{r.run_date}</td>
                    <td className="py-2 font-semibold text-primary">{r.slot}</td>
                    <td className="py-2 text-foreground">{RUN_STATUS_LABEL[r.status] ?? r.status}</td>
                    <td className="py-2 text-foreground">{r.source_count}</td>
                    <td className="py-2 text-foreground">{r.report_count}</td>
                    <td className="py-2 text-foreground">{r.warning_count}</td>
                    <td className="py-2 text-muted-foreground">{r.error_message ?? "—"}</td>
                  </tr>
                ))}
                {!loading && runs.length === 0 ? (
                  <tr>
                    <td className="py-3 text-muted-foreground" colSpan={7}>
                      ยังไม่มีรอบประมวลผลที่บันทึกไว้ (เนื้อหาปัจจุบันนำเข้าด้วยกระบวนการตรวจทานโดยมนุษย์)
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </section>

        <section className="surface-panel p-5">
          <h2 className="text-base font-bold text-foreground">คิวตรวจทานก่อนเผยแพร่</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            แสดงเรื่องที่อยู่ในสถานะ staging หรือรอตรวจทาน/ขอให้แก้ไข ผู้ดูแลระบบเท่านั้นที่อนุมัติเผยแพร่ได้
          </p>
          <ul className="mt-3 space-y-3">
            {reviewQueue.map((r) => (
              <li key={r.id} className="rounded-md border border-border p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="secondary">{r.status}</Badge>
                  {r.review_status ? (
                    <Badge variant="outline">{REVIEW_LABEL[r.review_status] ?? r.review_status}</Badge>
                  ) : null}
                  <Badge variant="outline">
                    {r.editions ? `${r.editions.edition_date} ${r.editions.slot}` : "ไม่ระบุรอบ"}
                  </Badge>
                  <Badge variant="outline">
                    {r.is_demo === false ? "ข้อมูล Pilot" : "ข้อมูลสาธิต"}
                  </Badge>
                  {r.generated_by ? <Badge variant="outline">จัดทำโดย: {r.generated_by}</Badge> : null}
                </div>
                <p className="mt-2 font-semibold text-foreground">{r.headline}</p>
                <p className="text-xs text-muted-foreground">
                  สาขา: {r.sector_slug ?? "—"} · ระดับขั้นต่ำ: {TIER_LABEL[r.min_tier] ?? r.min_tier}
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => navigate({ to: "/app/reports/$reportId", params: { reportId: r.id } })}
                  >
                    เปิดดูตัวอย่าง
                  </Button>
                  <Button size="sm" disabled={reviewingId === r.id} onClick={() => void reviewReport(r, "approved")}>
                    อนุมัติและเผยแพร่
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={reviewingId === r.id}
                    onClick={() => void reviewReport(r, "needs_revision")}
                  >
                    ขอให้แก้ไข
                  </Button>
                  <Button
                    size="sm"
                    variant="destructive"
                    disabled={reviewingId === r.id}
                    onClick={() => void reviewReport(r, "rejected")}
                  >
                    ปฏิเสธ
                  </Button>
                </div>
              </li>
            ))}
            {!loading && reviewQueue.length === 0 ? (
              <li className="rounded-md border border-border p-4 text-sm text-muted-foreground">
                ไม่มีเรื่องที่รอการตรวจทานในขณะนี้
              </li>
            ) : null}
          </ul>
        </section>

        <section className="surface-panel p-5">
          <h1 className="font-semibold text-foreground">บัญชีลูกค้าและระดับสมาชิก</h1>
          <p className="mt-1 text-xs text-muted-foreground">
            ผู้ดูแลระบบสามารถปรับระดับสมาชิกได้ที่นี่ ลูกค้าไม่สามารถแก้ไขสิทธิ์ของตนเองได้ (บังคับด้วย RLS)
          </p>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[40rem] text-sm">
              <caption className="sr-only">ตารางบัญชีลูกค้าและระดับสมาชิก</caption>
              <thead>
                <tr className="border-b border-border text-left text-xs text-muted-foreground">
                  <th scope="col" className="py-2">อีเมล</th>
                  <th scope="col" className="py-2">ชื่อแสดงผล</th>
                  <th scope="col" className="py-2">สถานะสิทธิ์</th>
                  <th scope="col" className="py-2">ระดับสมาชิก</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td className="py-3 text-muted-foreground" colSpan={4}>กำลังโหลดข้อมูล…</td>
                  </tr>
                ) : (
                  customers.map((c) => (
                    <tr key={c.id} className="border-b border-border last:border-0">
                      <td className="py-2 font-mono text-xs text-foreground">{c.email ?? "—"}</td>
                      <td className="py-2 text-foreground">{c.display_name ?? "—"}</td>
                      <td className="py-2 text-foreground">{c.status ?? "ไม่มีสิทธิ์"}</td>
                      <td className="py-2">
                        <Select
                          value={c.tier ?? "pulse"}
                          onValueChange={(v) => void changeTier(c.id, v as TierId)}
                          disabled={savingId === c.id}
                        >
                          <SelectTrigger className="w-44" aria-label={`ระดับสมาชิกของ ${c.email ?? c.id}`}>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {(["pulse", "insight", "strategy"] as TierId[]).map((t) => (
                              <SelectItem key={t} value={t}>
                                {TIER_LABEL[t]}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>

        <section className="surface-panel p-5">
          <h2 className="font-semibold text-foreground">รอบเผยแพร่ (06:00 / 16:00 น. เวลาไทย)</h2>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[36rem] text-sm">
              <caption className="sr-only">ตารางรอบเผยแพร่</caption>
              <thead>
                <tr className="border-b border-border text-left text-xs text-muted-foreground">
                  <th scope="col" className="py-2">วันที่</th>
                  <th scope="col" className="py-2">รอบ</th>
                  <th scope="col" className="py-2">ชื่อรอบ</th>
                  <th scope="col" className="py-2">สถานะ</th>
                  <th scope="col" className="py-2">จำนวนเรื่อง</th>
                </tr>
              </thead>
              <tbody>
                {editions.map((e) => (
                  <tr key={e.id} className="border-b border-border last:border-0">
                    <td className="py-2 text-foreground">{e.edition_date}</td>
                    <td className="py-2 font-semibold text-primary">{e.slot}</td>
                    <td className="py-2 text-foreground">{e.name}</td>
                    <td className="py-2 text-foreground">{e.status}</td>
                    <td className="py-2 text-foreground">
                      {reports.filter((r) => r.editions?.edition_date === e.edition_date && r.editions?.slot === e.slot).length}
                    </td>
                  </tr>
                ))}
                {!loading && editions.length === 0 ? (
                  <tr>
                    <td className="py-3 text-muted-foreground" colSpan={5}>ยังไม่มีรอบเผยแพร่</td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </section>

        <section className="surface-panel p-5">
          <h2 className="font-semibold text-foreground">เรื่อง/รายงานและสถานะการเผยแพร่</h2>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[44rem] text-sm">
              <caption className="sr-only">ตารางรายงาน</caption>
              <thead>
                <tr className="border-b border-border text-left text-xs text-muted-foreground">
                  <th scope="col" className="py-2">พาดหัว</th>
                  <th scope="col" className="py-2">สาขา</th>
                  <th scope="col" className="py-2">ระดับขั้นต่ำ</th>
                  <th scope="col" className="py-2">รอบ</th>
                  <th scope="col" className="py-2">สถานะ</th>
                </tr>
              </thead>
              <tbody>
                {reports.map((r) => (
                  <tr key={r.id} className="border-b border-border last:border-0">
                    <td className="py-2 text-foreground">{r.headline}</td>
                    <td className="py-2 text-muted-foreground">{r.sector_slug ?? "—"}</td>
                    <td className="py-2 text-foreground">{TIER_LABEL[r.min_tier] ?? r.min_tier}</td>
                    <td className="py-2 text-muted-foreground">
                      {r.editions ? `${r.editions.edition_date} ${r.editions.slot}` : "—"}
                    </td>
                    <td className="py-2">
                      <Badge variant={r.status === "published" ? "default" : "secondary"}>{r.status}</Badge>
                      <span className="ml-2 text-xs text-muted-foreground">
                        {r.is_demo === false ? "Pilot" : "สาธิต"}
                      </span>
                    </td>
                  </tr>
                ))}
                {!loading && reports.length === 0 ? (
                  <tr>
                    <td className="py-3 text-muted-foreground" colSpan={5}>ยังไม่มีรายงาน</td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </div>
  );
}
