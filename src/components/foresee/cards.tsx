import { useQuery } from "@tanstack/react-query";
import { fetchAiDisclosure } from "@/lib/stories";
import { type MethodCardData, type ModelCardData } from "@/lib/foresee-data";

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid gap-1 border-b border-border py-2 last:border-0 sm:grid-cols-[13rem_minmax(0,1fr)] sm:gap-3">
      <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
      <dd className="text-sm leading-relaxed text-foreground">{value}</dd>
    </div>
  );
}

export function MethodCard({ data }: { data: MethodCardData }) {
  return (
    <article className="surface-panel p-5">
      <header className="flex flex-wrap items-center gap-2">
        <h3 className="font-semibold text-foreground">วิธีวิเคราะห์</h3>
        <span className="font-mono text-xs text-muted-foreground">{data.methodId}</span>
      </header>
      <p className="mt-2 text-sm leading-relaxed text-foreground">{data.question}</p>
      <dl className="mt-3">
        <Row label="วิธีทางวิชาการ" value={data.academicMethod} />
        <Row label="ข้อมูลนำเข้า / ช่วงเวลา / ความถี่" value={data.inputs} />
        <Row label="การจัดการค่าหายและค่าผิดปกติ" value={data.handling} />
        <Row label="ไลบรารีและเวอร์ชัน" value={data.library} />
        <Row label="พารามิเตอร์ / seed" value={data.parameters} />
        <Row label="การออกแบบตรวจสอบความถูกต้อง" value={data.design} />
        <Row label="ค่าฐานเปรียบเทียบ" value={data.baseline} />
        <Row label="ตัวชี้วัดคุณภาพ" value={data.metrics} />
        <Row label="ช่วงเวลาคาดการณ์" value={data.horizon} />
        <Row label="เอกสารอ้างอิง" value={data.reference} />
        <Row label="ข้อสมมติ" value={data.assumptions} />
        <Row label="ข้อจำกัดและการใช้งานที่ไม่อนุญาต" value={data.limitations} />
        <Row label="เวอร์ชัน" value={data.version} />
      </dl>
    </article>
  );
}

export function ModelCard({ data }: { data: ModelCardData }) {
  return (
    <article className="surface-panel p-5">
      <header className="flex flex-wrap items-center gap-2">
        <h3 className="font-semibold text-foreground">โมเดลที่ใช้</h3>
        <span className="font-mono text-xs text-muted-foreground">
          {data.modelId} · {data.version}
        </span>
      </header>
      <dl className="mt-3">
        <Row label="การใช้งานที่ตั้งใจ" value={data.intendedUse} />
        <Row label="การใช้งานที่ไม่อนุญาต" value={data.prohibitedUse} />
        <Row label="ช่วงข้อมูลฝึก" value={data.trainingWindow} />
        <Row label="ตัวแปรเป้าหมาย" value={data.target} />
        <Row label="ค่าฐานเปรียบเทียบ" value={data.baseline} />
        <Row label="การตรวจสอบความถูกต้อง" value={data.validation} />
        <Row label="การตรวจ drift" value={data.drift} />
        <Row label="ผู้ตรวจทาน" value={data.reviewer} />
        <Row label="เวอร์ชันไปป์ไลน์" value={data.pipelineVersion} />
      </dl>
      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[22rem] text-sm">
          <caption className="pb-2 text-left text-xs text-muted-foreground">
            ตัวชี้วัดตามช่วงเวลาคาดการณ์ (ข้อมูลจำลอง)
          </caption>
          <thead>
            <tr className="border-b border-border text-left text-xs text-muted-foreground">
              <th scope="col" className="py-2">ช่วงเวลา</th>
              <th scope="col" className="py-2">MAE</th>
              <th scope="col" className="py-2">ความครอบคลุมของช่วง</th>
            </tr>
          </thead>
          <tbody>
            {data.metrics.map((m) => (
              <tr key={m.horizon} className="border-b border-border last:border-0">
                <td className="py-2 text-foreground">{m.horizon}</td>
                <td className="py-2 text-foreground">{m.mae}</td>
                <td className="py-2 text-foreground">{m.coverage}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </article>
  );
}

const NOT_RECORDED = "ไม่ได้บันทึกในรอบนี้";

function fmt(iso: string | null | undefined) {
  if (!iso) return NOT_RECORDED;
  return new Date(iso).toLocaleString("th-TH", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Bangkok",
  });
}

const VALIDATION_TH: Record<string, string> = {
  passed: "ผ่านการตรวจสอบอัตโนมัติ",
  passed_with_warning: "ผ่านการตรวจสอบอัตโนมัติ พร้อมข้อสังเกต",
  failed: "ไม่ผ่านการตรวจสอบอัตโนมัติ",
};

export function AiDisclosureCard() {
  const { data, isLoading, error } = useQuery({
    queryKey: ["ai-disclosure"],
    queryFn: fetchAiDisclosure,
  });

  return (
    <article className="surface-panel p-5">
      <h3 className="font-semibold text-foreground">การเปิดเผยการใช้ AI (ฉบับเผยแพร่ล่าสุด)</h3>
      {isLoading && <p className="mt-2 text-sm text-muted-foreground">กำลังโหลดข้อมูลกำกับจากฐานข้อมูล…</p>}
      {error && (
        <p className="mt-2 rounded-md bg-risk-bg px-3 py-2 text-sm text-risk">
          ไม่สามารถอ่านข้อมูลการเปิดเผย AI จากฐานข้อมูลได้
        </p>
      )}
      {!isLoading && !error && !data && (
        <p className="mt-2 text-sm text-muted-foreground">
          ยังไม่มีฉบับที่เผยแพร่แล้วในระบบ จึงยังไม่มีข้อมูลกำกับการใช้ AI ให้แสดง
        </p>
      )}
      {data && (
        <>
          <dl className="mt-3">
            <Row
              label="ฉบับอ้างอิง"
              value={`${data.editionName ?? NOT_RECORDED} · ${data.editionDate ?? "—"} รอบ ${data.slot ?? "—"} น. (${data.storyCount} เรื่อง)`}
            />
            <Row label="ผู้ให้บริการ" value={data.engineProvider ?? NOT_RECORDED} />
            <Row label="รหัสแบบจำลอง" value={data.engineModel ?? NOT_RECORDED} />
            <Row label="เวอร์ชัน prompt" value={data.promptVersion ?? NOT_RECORDED} />
            <Row label="เวอร์ชัน schema" value={data.schemaVersion ?? NOT_RECORDED} />
            <Row
              label="ผลการตรวจสอบอัตโนมัติ"
              value={
                data.validationStatus
                  ? (VALIDATION_TH[data.validationStatus] ?? data.validationStatus)
                  : NOT_RECORDED
              }
            />
            <Row label="เวลาที่ดึงหลักฐาน (retrieved_at)" value={fmt(data.retrievedAt)} />
            <Row label="เวลาที่เผยแพร่ฉบับ" value={fmt(data.publishedAt)} />
            <Row label="เวลาแก้ไขเวอร์ชันล่าสุด" value={fmt(data.versionPublishedAt)} />
            <Row
              label="การตรวจทานโดยมนุษย์"
              value={
                data.reviewNote
                  ? "รอบนี้เผยแพร่อัตโนมัติภายใต้นโยบายตรวจสอบที่เจ้าของระบบอนุมัติ ไม่มีการตรวจทานรายเรื่องโดยมนุษย์"
                  : NOT_RECORDED
              }
            />
            <Row label="เวลาบันทึกสถานะตรวจทาน" value={fmt(data.reviewedAt)} />
          </dl>
          <p className="mt-3 text-xs text-muted-foreground">
            ค่าทั้งหมดอ่านจากข้อมูลกำกับที่บันทึกไว้จริงในฐานข้อมูล หากฟิลด์ใดไม่มีการบันทึกจะแสดงว่า
            “{NOT_RECORDED}” ระบบไม่แสดงค่าความมั่นใจของ AI ที่ไม่มีหลักฐานรองรับ
          </p>
        </>
      )}
    </article>
  );
}

