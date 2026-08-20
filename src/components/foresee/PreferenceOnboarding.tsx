import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Settings2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { sectors } from "@/lib/foresee-data";
import {
  AUDIENCE_ROLES,
  KORAT_DISTRICTS,
  MAX_PREFERRED_SECTORS,
  READING_MODES,
  emptyPreferences,
  fetchPreferences,
  savePreferences,
  type UserPreferences,
} from "@/lib/preferences";

const validSlugs = sectors.map((s) => s.slug);

export function usePreferences() {
  return useQuery({ queryKey: ["user-preferences"], queryFn: fetchPreferences });
}

export function PreferenceForm({
  initial,
  onSaved,
  submitLabel = "บันทึกการตั้งค่า",
  compact = false,
}: {
  initial: UserPreferences;
  onSaved?: () => void;
  submitLabel?: string;
  compact?: boolean;
}) {
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState<UserPreferences>(initial);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => setDraft(initial), [initial]);

  const mutation = useMutation({
    mutationFn: (next: UserPreferences) => savePreferences(next, validSlugs),
    onSuccess: async () => {
      setMessage("บันทึกการตั้งค่าเรียบร้อยแล้ว");
      await queryClient.invalidateQueries({ queryKey: ["user-preferences"] });
      onSaved?.();
    },
    onError: () => setMessage("บันทึกไม่สำเร็จ กรุณาลองใหม่อีกครั้ง"),
  });

  const toggleSector = (slug: string) => {
    setDraft((d) => {
      const has = d.preferredSectors.includes(slug);
      if (has) return { ...d, preferredSectors: d.preferredSectors.filter((s) => s !== slug) };
      if (d.preferredSectors.length >= MAX_PREFERRED_SECTORS) return d;
      return { ...d, preferredSectors: [...d.preferredSectors, slug] };
    });
  };

  const full = draft.preferredSectors.length >= MAX_PREFERRED_SECTORS;

  return (
    <form
      className="space-y-6"
      onSubmit={(e) => {
        e.preventDefault();
        setMessage(null);
        mutation.mutate({ ...draft, onboardingCompleted: true });
      }}
    >
      <fieldset>
        <legend className="text-sm font-bold text-foreground">คุณอ่านรายงานนี้ในบทบาทใด</legend>
        <p className="mt-1 text-xs text-muted-foreground">
          ใช้เพื่อจัดลำดับเนื้อหาให้เหมาะกับคุณเท่านั้น ไม่เกี่ยวกับระดับสมาชิกหรือสิทธิ์การเข้าถึง
        </p>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {AUDIENCE_ROLES.map((r) => {
            const active = draft.audienceRole === r.id;
            return (
              <button
                key={r.id}
                type="button"
                aria-pressed={active}
                onClick={() => setDraft((d) => ({ ...d, audienceRole: r.id }))}
                className={`min-h-11 rounded-md border p-3 text-left transition-colors ${
                  active ? "border-teal bg-teal/10" : "border-border hover:border-teal"
                }`}
              >
                <span className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
                  {active && <Check className="h-4 w-4 text-teal" aria-hidden />}
                  {r.label}
                </span>
                <span className="mt-0.5 block text-xs text-muted-foreground">{r.hint}</span>
              </button>
            );
          })}
        </div>
      </fieldset>

      <fieldset>
        <legend className="text-sm font-bold text-foreground">
          เลือกโดเมนที่สนใจได้สูงสุด {MAX_PREFERRED_SECTORS} ด้าน
        </legend>
        <p className="mt-1 text-xs text-muted-foreground">
          เลือกแล้ว {draft.preferredSectors.length}/{MAX_PREFERRED_SECTORS} ด้าน
          {full ? " — หากต้องการเปลี่ยน ให้เอาด้านเดิมออกก่อน" : ""}
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          {sectors.map((s) => {
            const active = draft.preferredSectors.includes(s.slug);
            const disabled = !active && full;
            return (
              <button
                key={s.slug}
                type="button"
                aria-pressed={active}
                disabled={disabled}
                onClick={() => toggleSector(s.slug)}
                className={`min-h-11 rounded-md border px-3 py-2 text-sm font-medium transition-colors ${
                  active
                    ? "border-teal bg-teal text-teal-foreground"
                    : disabled
                      ? "cursor-not-allowed border-border text-muted-foreground opacity-60"
                      : "border-border text-foreground hover:border-teal"
                }`}
              >
                {s.name}
              </button>
            );
          })}
        </div>
      </fieldset>

      {!compact && (
        <fieldset>
          <legend className="text-sm font-bold text-foreground">พื้นที่ที่สนใจ</legend>
          <select
            className="mt-2 min-h-11 w-full max-w-sm rounded-md border border-border bg-card px-3 text-sm text-foreground"
            value={draft.preferredDistrict ?? ""}
            onChange={(e) => setDraft((d) => ({ ...d, preferredDistrict: e.target.value || null }))}
          >
            <option value="">ไม่ระบุ</option>
            {KORAT_DISTRICTS.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </fieldset>
      )}

      <fieldset>
        <legend className="text-sm font-bold text-foreground">โหมดการอ่านที่ต้องการ</legend>
        <div className="mt-3 grid gap-2 sm:grid-cols-3">
          {READING_MODES.map((m) => {
            const active = draft.readingMode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                aria-pressed={active}
                onClick={() => setDraft((d) => ({ ...d, readingMode: m.id }))}
                className={`min-h-11 rounded-md border p-3 text-left transition-colors ${
                  active ? "border-teal bg-teal/10" : "border-border hover:border-teal"
                }`}
              >
                <span className="text-sm font-semibold text-foreground">{m.label}</span>
                <span className="mt-0.5 block text-xs text-muted-foreground">{m.hint}</span>
              </button>
            );
          })}
        </div>
      </fieldset>

      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={mutation.isPending} className="min-h-11">
          {mutation.isPending ? "กำลังบันทึก…" : submitLabel}
        </Button>
        {message && <p className="text-sm font-medium text-foreground">{message}</p>}
      </div>
    </form>
  );
}

/** แสดงเฉพาะครั้งแรกที่ผู้ใช้ยังไม่ได้ตั้งค่า — ไม่บล็อกการอ่านเนื้อหา */
export function PreferenceOnboarding() {
  const { data, isLoading } = usePreferences();
  const [dismissed, setDismissed] = useState(false);
  const [open, setOpen] = useState(false);

  if (isLoading || !data || data.onboardingCompleted || dismissed) return null;

  return (
    <section className="section-tint-teal p-5" aria-labelledby="pref-onboarding-title">
      <div className="flex flex-wrap items-start gap-3">
        <Settings2 className="mt-0.5 h-5 w-5 shrink-0 text-teal" aria-hidden />
        <div className="min-w-0 flex-1">
          <h2 id="pref-onboarding-title" className="text-base font-bold text-foreground">
            ตั้งค่าให้หน้าแรกตรงกับงานของคุณ
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
            เลือกบทบาทและโดเมนที่สนใจสูงสุด 3 ด้าน เพื่อจัดลำดับเนื้อหาให้เหมาะกับคุณ
            การตั้งค่านี้ใช้จัดลำดับเนื้อหาที่แสดงเท่านั้น และแก้ไขได้ทุกเมื่อที่หน้า “สรุปสำหรับฉัน”
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button type="button" className="min-h-11" onClick={() => setOpen((v) => !v)}>
              {open ? "ซ่อนแบบฟอร์ม" : "ตั้งค่าตอนนี้"}
            </Button>
            <Button type="button" variant="outline" className="min-h-11" onClick={() => setDismissed(true)}>
              ข้ามไปก่อน
            </Button>
            <Badge variant="outline">ใช้เวลาไม่ถึง 1 นาที</Badge>
          </div>
        </div>
      </div>
      {open && (
        <div className="mt-5 border-t border-border pt-5">
          <PreferenceForm
            initial={data ?? emptyPreferences}
            submitLabel="บันทึกและเริ่มใช้งาน"
            onSaved={() => setOpen(false)}
          />
        </div>
      )}
    </section>
  );
}
