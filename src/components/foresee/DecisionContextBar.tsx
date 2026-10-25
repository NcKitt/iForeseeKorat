import { useEffect, useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Check, MapPin, SlidersHorizontal, UserRound, X } from "lucide-react";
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
 * แถบบริบทการตัดสินใจ (sticky) — แก้ไขแบบร่างแล้วกด “ใช้ตัวกรองนี้” เพียงครั้งเดียว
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
  const [justApplied, setJustApplied] = useState(false);
  // บนมือถือย่อแถบเหลือปุ่มสรุปบรรทัดเดียว (เดิมสูง ~250px ค้างบนจอ) แตะเพื่อเปิดแผ่นแก้ไขจากด้านล่าง
  const [mobileOpen, setMobileOpen] = useState(false);

  // ป็อปโอเวอร์ "ปรับความสนใจ" — คุมด้วย state เอง (แทน <details> เดิม) เพื่อให้ปิดได้จริง
  const [interestOpen, setInterestOpen] = useState(false);
  const interestRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!interestOpen) return;
    const onPointer = (e: PointerEvent) => {
      if (interestRef.current && !interestRef.current.contains(e.target as Node)) {
        setInterestOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setInterestOpen(false);
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [interestOpen]);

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
      // อัปเดตแคชด้วยค่าที่บันทึกจริงก่อน เพื่อไม่ให้เกิดสถานะ “ยังไม่ได้ใช้” กะพริบ
      queryClient.setQueryData(["user-preferences"], saved);
      setDraft(saved);
      dirtyRef.current = false;
      setShowAll(false); // ใช้ตัวกรองใหม่ → ปิดโหมด "ดูทั้งหมด"
      setJustApplied(true);
      setMobileOpen(false);
      setInterestOpen(false);
      await queryClient.invalidateQueries({ queryKey: ["user-preferences"] });
    },
  });

  const apply = () => {
    if (!dirty || mutation.isPending) return;
    setJustApplied(false);
    mutation.mutate({ ...draft, onboardingCompleted: true });
  };

  const cancel = () => {
    dirtyRef.current = false;
    setDraft(applied);
    mutation.reset();
  };

  const roleLabel =
    AUDIENCE_ROLES.find((r) => r.id === draft.audienceRole)?.label ?? "ยังไม่ได้เลือกบทบาท";
  const districtLabel = draft.preferredDistrict ?? "ทั้งจังหวัด";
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

  // ใช้คำแรกของชื่อบทบาท (ก่อน " / ") ให้บรรทัดสรุปบนมือถือเห็นอำเภอและจำนวนด้านได้ครบ
  const appliedRole =
    AUDIENCE_ROLES.find((r) => r.id === applied.audienceRole)?.label.split(" / ")[0] ?? "ทุกคน";
  const appliedSummary = `${appliedRole} · ${applied.preferredDistrict ?? "ทั้งจังหวัด"} · ${
    applied.preferredSectors.length > 0 ? `${applied.preferredSectors.length} ด้าน` : "ทุกด้าน"
  }`;

  const buttonLabel = !ready
    ? "กำลังโหลด…"
    : mutation.isPending
    ? "กำลังใช้…"
    : dirty
      ? "ใช้ตัวกรองนี้"
      : "ใช้ตัวกรองแล้ว";

  return (
    <section
      aria-label="บริบทการอ่าน"
      className="border-b border-border bg-[color-mix(in_oklab,var(--color-primary)_5%,var(--color-background))]"
    >
      <form
        className="mx-auto max-w-7xl px-4 py-1.5"
        onSubmit={(e) => {
          e.preventDefault();
          apply();
        }}
      >
        {/* มือถือ: บรรทัดสรุปเดียว แตะแล้วเปิดแผ่นเลือกมุมมองจากด้านล่าง */}
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          aria-haspopup="dialog"
          className="flex min-h-11 w-full items-center gap-2 text-left text-sm lg:hidden"
        >
          <SlidersHorizontal className="h-4 w-4 shrink-0 text-teal" aria-hidden />
          <span className="shrink-0 font-semibold text-muted-foreground">มุมมองของฉัน:</span>
          <span className="min-w-0 flex-1 truncate font-bold text-foreground">
            {ready ? appliedSummary : "กำลังโหลด…"}
          </span>
          <span className="shrink-0 rounded-md border border-border bg-card px-2 py-1 text-xs font-semibold text-teal">
            เปลี่ยน
          </span>
        </button>

        <div className="hidden lg:flex lg:flex-row lg:items-end lg:gap-4">
          <div className="min-w-0 lg:max-w-sm lg:flex-1">
            <label
              htmlFor="context-role"
              className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground"
            >
              <UserRound className="h-3.5 w-3.5" aria-hidden />
              กำลังดูในมุม: <span className="truncate text-foreground">{roleLabel}</span>
            </label>
            <select
              id="context-role"
              disabled={!ready}
              className="mt-0.5 min-h-11 w-full rounded-md border border-border bg-card px-2 text-sm font-semibold text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal"
              value={draft.audienceRole ?? ""}
              onChange={(e) => changeRole(e.target.value)}
            >
              <option value="">— เลือกบทบาทของคุณ —</option>
              {AUDIENCE_ROLES.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.label}
                </option>
              ))}
            </select>
          </div>

          <div className="min-w-0 sm:w-64 lg:w-48">
            <label
              htmlFor="context-district"
              className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground"
            >
              <MapPin className="h-3.5 w-3.5" aria-hidden />
              พื้นที่: <span className="truncate text-foreground">{districtLabel}</span>
            </label>
            <select
              id="context-district"
              disabled={!ready}
              className="mt-0.5 min-h-11 w-full rounded-md border border-border bg-card px-2 text-sm font-semibold text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal"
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

          <div ref={interestRef} className="relative min-w-0 lg:w-auto lg:shrink-0">
            <button
              type="button"
              onClick={() => setInterestOpen((v) => !v)}
              aria-expanded={interestOpen}
              aria-haspopup="dialog"
              className="inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-md border border-border bg-card px-2.5 text-xs font-semibold text-teal lg:w-auto"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden />
              {ready ? `ปรับความสนใจ (${chosen.length} ด้าน)` : "กำลังโหลดการตั้งค่า…"}
            </button>
            {interestOpen && (
            <div className="mt-2 rounded-md border border-border bg-card p-3 lg:absolute lg:right-0 lg:z-40 lg:w-[32rem] lg:shadow-lg">
              <div className="mb-2 flex items-center justify-between gap-2">
                <p className="text-xs font-bold text-foreground">เลือกด้านที่สนใจ</p>
                <button
                  type="button"
                  onClick={() => setInterestOpen(false)}
                  aria-label="ปิด"
                  className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-border bg-card text-muted-foreground hover:border-teal hover:text-foreground"
                >
                  <X className="h-4 w-4" aria-hidden />
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {sectors.map((s) => {
                  const active = chosen.includes(s.slug);
                  return (
                    <button
                      key={s.slug}
                      type="button"
                      aria-pressed={active}
                      disabled={!ready}
                      onClick={() => toggleSector(s.slug)}
                      className={`min-h-9 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
                        active
                          ? "border-teal bg-teal text-teal-foreground"
                          : "border-border bg-card text-foreground hover:border-teal"
                      }`}
                    >
                      {s.short ?? s.name}
                    </button>
                  );
                })}
              </div>
              <p className="mt-2 text-xs text-muted-foreground">
                เลือกกี่ด้านก็ได้ · เลือกมุมมองด้านบนจะเลือกด้านที่เกี่ยวข้องให้อัตโนมัติ · ต้องกด “ใช้ตัวกรองนี้” จึงจะมีผล
              </p>

              <div className="mt-3 rounded-md border border-border bg-page p-3 text-xs leading-relaxed text-foreground">
                <p className="font-bold">ตัวกรองนี้มีผลอย่างไร</p>
                <ul className="mt-1 list-disc space-y-1 pl-4">
                  <li>
                    <span className="font-semibold">บทบาท:</span> จัดลำดับสัญญาณ คำถามตัดสินใจ
                    และทางลัดให้เหมาะกับงานของคุณ โดยใช้เป็นเกณฑ์รองจากสถานะความเร่งด่วน
                  </li>
                  <li>
                    <span className="font-semibold">พื้นที่:</span>{" "}
                    ตั้งค่าและเน้นอำเภอที่เลือกในหน้าวิเคราะห์เชิงยุทธศาสตร์และภาพข้อมูลรายอำเภอที่ยืนยันแล้ว
                    ส่วนเรื่องระดับจังหวัดหรือระดับประเทศยังแสดงตามปกติเมื่อไม่มีข้อมูลระบุอำเภอ
                  </li>
                  <li>
                    <span className="font-semibold">โดเมน:</span> กรองรายการเรื่องใน “หน้าหนึ่ง”
                    ของฉบับปัจจุบันและสัญญาณตามโดเมนที่เลือก ทั้งนี้สัญญาณสถานะเร่งด่วนของฉบับล่าสุด
                    อาจยังแสดงอยู่แม้อยู่นอกโดเมนที่เลือก เพื่อไม่ให้พลาดคำเตือนสำคัญ
                    (ระบบไม่ได้ระบุว่าเป็นการเตือนครอบคลุมทั้งจังหวัด เว้นแต่มีข้อมูลกำกับ)
                  </li>
                  <li>
                    แหล่งข้อมูล วิธีวิเคราะห์ คลังฉบับย้อนหลัง และทะเบียนหลักฐาน
                    ยังคงแสดงครบถ้วนโดยไม่ถูกกรอง เพื่อความโปร่งใส
                  </li>
                </ul>
              </div>
            </div>
            )}
          </div>

          <div className="flex min-w-0 flex-wrap items-center gap-2 lg:ml-auto lg:shrink-0">
            <button
              type="submit"
              disabled={!dirty || mutation.isPending}
              className={`inline-flex min-h-11 items-center gap-1.5 rounded-md px-3 text-sm font-bold transition-colors ${
                dirty && !mutation.isPending
                  ? "bg-primary text-primary-foreground hover:opacity-90"
                  : "cursor-not-allowed border border-border bg-card text-muted-foreground"
              }`}
            >
              {!dirty && !mutation.isPending && <Check className="h-4 w-4" aria-hidden />}
              {buttonLabel}
            </button>
            {dirty && (
              <button
                type="button"
                onClick={cancel}
                className="min-h-11 rounded-md border border-border bg-card px-2.5 text-xs font-semibold text-foreground"
              >
                ยกเลิกการเปลี่ยนแปลง
              </button>
            )}
            {applied.preferredSectors.length > 0 && (
              <button
                type="button"
                onClick={() => setShowAll(!showAll)}
                aria-pressed={showAll}
                className={`min-h-11 rounded-md border px-2.5 text-xs font-semibold ${
                  showAll
                    ? "border-teal bg-teal text-teal-foreground"
                    : "border-border bg-card text-foreground hover:border-teal"
                }`}
              >
                {showAll ? "กรองตามมุมมอง" : "ดูทั้งหมด"}
              </button>
            )}
            <span aria-live="polite" className="contents">
              {mutation.isError ? (
                <span className="text-xs font-semibold text-risk">
                  ใช้ตัวกรองไม่สำเร็จ กรุณากดลองใหม่อีกครั้ง
                </span>
              ) : dirty ? (
                <span className="rounded-sm bg-amber-bg px-1.5 py-0.5 text-xs font-semibold text-amber">
                  มีการเปลี่ยนแปลงที่ยังไม่ได้ใช้
                </span>
              ) : justApplied ? (
                <span className="text-xs font-semibold text-teal">ใช้ตัวกรองแล้ว</span>
              ) : null}
            </span>
          </div>
        </div>
      </form>

      <Drawer
        open={mobileOpen}
        shouldScaleBackground={false}
        onOpenChange={(open) => {
          // ปิดแผ่นโดยไม่กดบันทึก = ยกเลิกร่าง เพื่อให้บรรทัดสรุปตรงกับค่าที่ใช้อยู่จริง
          if (!open && dirty) cancel();
          setMobileOpen(open);
        }}
      >
        <DrawerContent className="max-h-[88dvh]">
          <form
            className="flex min-h-0 flex-1 flex-col"
            onSubmit={(e) => {
              e.preventDefault();
              if (dirty) apply();
              else setMobileOpen(false);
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
                  เลือกแล้วระบบเลือกด้านที่เกี่ยวข้องให้อัตโนมัติ ปรับเพิ่มลดได้ด้านล่าง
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
