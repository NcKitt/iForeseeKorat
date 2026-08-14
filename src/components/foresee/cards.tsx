import { aiDisclosure, type MethodCardData, type ModelCardData } from "@/lib/foresee-data";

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
        <h3 className="font-semibold text-foreground">Method Card</h3>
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
        <h3 className="font-semibold text-foreground">Model Card</h3>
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

export function AiDisclosureCard() {
  return (
    <article className="surface-panel p-5">
      <h3 className="font-semibold text-foreground">การเปิดเผยการใช้ AI</h3>
      <dl className="mt-3">
        <Row label="ผู้ให้บริการ" value={aiDisclosure.provider} />
        <Row label="รหัสแบบจำลอง" value={aiDisclosure.model} />
        <Row label="เวอร์ชัน prompt / schema" value={aiDisclosure.promptVersion} />
        <Row label="ข้อความอ้างอิงที่ดึงมาใช้" value={aiDisclosure.retrievedClaims.join(", ")} />
        <Row label="พารามิเตอร์" value={aiDisclosure.parameters} />
        <Row label="เวลาที่สร้าง" value={aiDisclosure.generatedAt} />
        <Row label="การตรวจสอบ" value={aiDisclosure.validation} />
        <Row label="การตรวจทานโดยมนุษย์" value={aiDisclosure.review} />
      </dl>
      <p className="mt-3 text-xs text-muted-foreground">
        ระบบไม่แสดงค่าความมั่นใจของ AI ที่ไม่มีหลักฐานรองรับ
      </p>
    </article>
  );
}
