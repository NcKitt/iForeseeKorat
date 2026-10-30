import { useEffect, useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { SlidersHorizontal, X } from "lucide-react";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { usePreferences } from "@/components/foresee/PreferenceOnboarding";
import { sectors } from "@/lib/foresee-data";
import { getRoleProfile } from "@/lib/role-profiles";
import { useScope } from "@/lib/scope";
import {
  AUDIENCE_ROLES,
  KORAT_DISTRICTS,
  emptyPreferences,
  savePreferences,
  type AudienceRole,
  type UserPreferences,
} from "@/lib/preferences";

const validSlugs = sectors.map((s) => s.slug);

function sameDraft(a: UserPreferences, b: UserPreferences) {
  return (
    a.audienceRole === b.audienceRole &&
    a.preferredDistrict === b.preferredDistrict &&
    a.preferredSectors.length === b.preferredSectors.length &&
    a.preferredSectors.every((s) => b.preferredSectors.includes(s))
  );
}

/**
 * แถบ “มุมมองของฉัน” — บรรทัดสรุปเดียวทุกขนาดจอ แตะแล้วเปิดแผ่นเลือกบทบาท อำเภอ และด้านที่สนใจ
 * (เดิมจอคอมมีช่องเลือก 3 ช่อง + ปุ่ม “ใช้ตัวกรองแล้ว” ค้างอยู่ ทำให้ผู้ใช้งงว่าข่าวหายไปไหน)
 * การตั้งค่านี้ใช้จัดลำดับและกรองเนื้อหาที่แสดงเท่านั้น ไม่เปลี่ยนสิทธิ์การเข้าถึงข้อมูลใด ๆ
 */
export function DecisionContextBar() {
  const { data, isLoading } = usePreferences();
  // data === undefined หมายถึงยังโหลดไม่เสร็จ ส่วน null คือโหลดแล้วแต่ยังไม่เคยตั้งค่า
  const resolved = data !== undefined;
  const applied = data ?? emptyPreferences;
  const queryClient = useQueryClient();
  const { showAll, setShowAll } = useScope();

  const [draft, setDraft] = useState<UserPreferences>(emptyPreferences);
  const [initialized, setInitialized] = useState(false);
  const initializedRef = useRef(false);
  const dirtyRef = useRef(false);
  const [open, setOpen] = useState(false);

  // ครั้งแรกที่ข้อมูลจริงมาถึง ให้คัดลอกเข้าร่างเสมอหนึ่งครั้ง จากนั้นจึงไม่ทับร่างที่ผู้ใช้กำลังแก้อยู่
  useEffect(() => {
    if (!resolved) return;
    if (!initializedRef.current) {
      initializedRef.current = true;
      dirtyRef.current = false;
      setInitialized(true);
      setDraft(applied);
      return;
    }
    if (!dirtyRef.current) setDraft(applied);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resolved, applied.audienceRole, applied.preferredDistrict, applied.preferredSectors.join(",")]);

  const ready = resolved && initialized && !isLoading;
  const dirty = ready && !sameDraft(draft, applied);
  dirtyRef.current = dirty;

  const mutation = useMutation({
    mutationFn: (next: UserPreferences) => savePreferences(next, validSlugs),
    onSuccess: async (saved) => {
      // อัปเดตแคชด้วยค่าที่บันทึกจริงก่อน เพื่อไม่ให้บรรทัดสรุปกะพริบเป็นค่าเก่า
      queryClient.setQueryData(["user-preferences"], saved);
      setDraft(saved);
      dirtyRef.current = false;
      setShowAll(false); // บันทึกมุมมองใหม่ → ปิดโหมด "ดูทุกเรื่อง"
      setOpen(false);
      await queryClient.invalidateQueries({ queryKey: ["user-preferences"] });
    },
  });

  const apply = () => {
    if (!dirty || mutation.isPending) return;
    mutation.mutate({ ...draft, onboardingCompleted: true });
  };

  const cancel = () => {
    dirtyRef.current = false;
    setDraft(applied);
    mutation.reset();
  };

  const chosen = draft.preferredSectors;

  const toggleSector = (slug: string) => {
    const has = chosen.includes(slug);
    setDraft({
      ...draft,
      preferredSectors: has ? chosen.filter((s) => s !== slug) : [...chosen, slug],
    });
  };

  // เลือกมุมมอง → เลือกความสนใจทั้งหมดที่ตรงกับมุมมองนั้นอัตโนมัติ
  const changeRole = (value: string) => {
    const roleId = (value || null) as AudienceRole | null;
    const profile = roleId ? getRoleProfile(roleId) : null;
    setDraft({
      ...draft,
      audienceRole: roleId,
      preferredSectors: profile
        ? profile.prioritySectors.filter((s) => validSlugs.includes(s))
        : draft.preferredSectors,
    });
  };

  // ใช้คำแรกของชื่อบทบาท (ก่อน " / ") ให้บรรทัดสรุปเห็นอำเภอและจำนวนด้านได้ครบ
  const appliedRole =
    AUDIENCE_ROLES.find((r) => r.id === applied.audienceRole)?.label.split(" / ")[0] ?? "ทุกคน";
  const appliedSummary = `${appliedRole} · ${applied.preferredDistrict ?? "ทั้งจังหวัด"} · ${
    applied.preferredSectors.length > 0 ? `${applied.preferredSectors.length} ด้าน` : "ทุกด้าน"
  }`;
  // บอกตรง ๆ ว่ากำลังกรองข่าวอยู่ พร้อมปุ่มดูทุกเรื่อง เพื่อไม่ให้ข่าว “หายไป” แบบเงียบ ๆ
  const filtering = applied.preferredSectors.length > 0;

  return (
    <section
      aria-label="มุมมองของฉัน"
      className="border-b border-border bg-[color-mix(in_oklab,var(--color-primary)_5%,var(--color-background))]"
    >
      <div className="mx-auto flex max-w-7xl items-center gap-2 px-4 py-1.5">
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-haspopup="dialog"
          className="flex min-h-11 min-w-0 flex-1 items-center gap-2 text-left text-sm"
        >
          <SlidersHorizontal className="h-4 w-4 shrink-0 text-teal" aria-hidden />
          <span className="shrink-0 font-semibold text-muted-foreground">มุมมองของฉัน:</span>
          <span className="min-w-0 truncate font-bold text-foreground">
            {ready ? appliedSummary : "กำลังโหลด…"}
          </span>
          <span className="shrink-0 rounded-md border border-border bg-card px-2 py-1 text-xs font-semibold text-teal">
            เปลี่ยน
          </span>
        </button>
        {ready && filtering && (
          <button
            type="button"
            onClick={() => setShowAll(!showAll)}
            aria-pressed={showAll}
            className={`hidden min-h-9 shrink-0 rounded-md border px-2.5 text-xs font-semibold sm:inline-flex sm:items-center ${
              showAll
                ? "border-teal bg-teal text-teal-foreground"
                : "border-amber/40 bg-amber-bg text-amber hover:border-amber"
            }`}
          >
            {showAll ? "กลับไปกรองตามมุมมอง" : `กรองอยู่ ${applied.preferredSectors.length} ด้าน · ดูทุกเรื่อง`}
          </button>
        )}
      </div>

      <Drawer
        open={open}
        shouldScaleBackground={false}
        onOpenChange={(next) => {
          // ปิดแผ่นโดยไม่กดบันทึก = ยกเลิกร่าง เพื่อให้บรรทัดสรุปตรงกับค่าที่ใช้อยู่จริง
          if (!next && dirty) cancel();
          setOpen(next);
        }}
      >
        {/* จอคอม: แผ่นเดียวกัน จัดกึ่งกลางกว้างพอดีอ่าน */}
        <DrawerContent className="max-h-[88dvh] sm:mx-auto sm:max-w-2xl">
          <form
            className="flex min-h-0 flex-1 flex-col"
            onSubmit={(e) => {
              e.preventDefault();
              if (dirty) apply();
              else setOpen(false);
            }}
          >
            <DrawerHeader className="flex items-center justify-between gap-2 border-b border-border pb-3 text-left">
              <DrawerTitle>มุมมองของฉัน</DrawerTitle>
              <DrawerClose
                aria-label="ปิด"
                className="inline-flex h-11 w-11 items-center justify-center rounded-md text-muted-foreground hover:text-foreground"
              >
                <X className="h-5 w-5" aria-hidden />
              </DrawerClose>
            </DrawerHeader>
            <DrawerDescription className="sr-only">
              เลือกบทบาท อำเภอ และด้านที่สนใจ เพื่อจัดลำดับและกรองข่าวที่แสดง
            </DrawerDescription>

            <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-4 py-4">
              <fieldset>
                <legend className="text-sm font-bold text-foreground">ฉันคือ</legend>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  ใช้จัดลำดับเรื่องให้ตรงงานของคุณ เลือกแล้วระบบเลือกด้านที่เกี่ยวข้องให้อัตโนมัติ
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {AUDIENCE_ROLES.map((r) => {
                    const active = draft.audienceRole === r.id;
                    return (
                      <button
                        key={r.id}
                        type="button"
                        aria-pressed={active}
                        disabled={!ready}
                        onClick={() => changeRole(active ? "" : r.id)}
                        className={`min-h-11 rounded-md px-3 text-sm ${
                          active
                            ? "border-2 border-teal bg-teal/10 font-bold text-foreground"
                            : "border border-border bg-card font-medium text-foreground"
                        }`}
                      >
                        {r.label.split(" / ").slice(0, 2).join(" / ")}
                      </button>
                    );
                  })}
                </div>
              </fieldset>

              <div>
                <label htmlFor="sheet-district" className="text-sm font-bold text-foreground">
                  อำเภอ <span className="text-xs font-medium text-muted-foreground">— ครบ 32 อำเภอ</span>
                </label>
                <select
                  id="sheet-district"
                  disabled={!ready}
                  className="mt-2 min-h-12 w-full rounded-md border border-border bg-card px-3 text-base font-semibold text-foreground"
                  value={draft.preferredDistrict ?? ""}
                  onChange={(e) => setDraft({ ...draft, preferredDistrict: e.target.value || null })}
                >
                  <option value="">ทั้งจังหวัด</option>
                  {KORAT_DISTRICTS.filter((d) => d !== "ทั้งจังหวัด").map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>

              <fieldset>
                <div className="flex items-baseline justify-between">
                  <legend className="text-sm font-bold text-foreground">สนใจด้าน</legend>
                  <span className="text-xs text-muted-foreground">
                    {chosen.length > 0 ? `เลือกแล้ว ${chosen.length} ด้าน` : "ไม่เลือก = ทุกด้าน"}
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  หน้าข่าวจะแสดงเฉพาะด้านที่เลือก กด “ดูทุกเรื่อง” ได้ตลอดโดยไม่ลบการตั้งค่า
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {sectors.map((s) => {
                    const active = chosen.includes(s.slug);
                    return (
                      <button
                        key={s.slug}
                        type="button"
                        aria-pressed={active}
                        disabled={!ready}
                        onClick={() => toggleSector(s.slug)}
                        className={`min-h-11 rounded-full border px-3 text-sm ${
                          active
                            ? "border-teal bg-teal font-semibold text-teal-foreground"
                            : "border-border bg-card font-medium text-foreground"
                        }`}
                      >
                        {s.short ?? s.name}
                      </button>
                    );
                  })}
                </div>
              </fieldset>

              {mutation.isError && (
                <p role="alert" className="rounded-md bg-risk-bg px-3 py-2 text-sm font-semibold text-risk">
                  บันทึกไม่สำเร็จ กรุณากดลองใหม่อีกครั้ง
                </p>
              )}
            </div>

            <div className="flex gap-2 border-t border-border px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
              <button
                type="button"
                disabled={!ready}
                onClick={() =>
                  setDraft({ ...draft, audienceRole: null, preferredDistrict: null, preferredSectors: [] })
                }
                className="min-h-12 rounded-md border border-border bg-card px-4 text-sm font-semibold text-foreground"
              >
                ล้าง
              </button>
              <button
                type="submit"
                disabled={!ready || mutation.isPending}
                className="min-h-12 flex-1 rounded-md bg-primary px-4 text-sm font-bold text-primary-foreground disabled:opacity-60"
              >
                {mutation.isPending ? "กำลังบันทึก…" : dirty ? "บันทึกมุมมอง" : "เสร็จ"}
              </button>
            </div>
          </form>
        </DrawerContent>
      </Drawer>
    </section>
  );
}
