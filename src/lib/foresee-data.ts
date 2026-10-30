/**
 * ข้อมูลจำลองเพื่อสาธิต (demo data) — Phase 1 only.
 * ห้ามนำไปใช้อ้างอิงเป็นข้อมูลจริงของจังหวัดนครราชสีมา
 */

export const DEMO_LABEL = "ข้อมูลจำลองเพื่อสาธิต";

export const TAGLINE = "เห็นวันนี้ เข้าใจผลกระทบ มองล่วงหน้าก่อนตัดสินใจ";

export const FULL_DISCLAIMER =
  "ข้อมูล การวิเคราะห์ การคาดการณ์ และข้อเสนอแนะในระบบนี้จัดทำขึ้นเพื่อประกอบการพิจารณาเท่านั้น ไม่ถือเป็นคำสั่งราชการ คำรับรองผล หรือข้อบังคับให้ผู้ใช้ปฏิบัติตาม ผู้ใช้ควรตรวจสอบข้อมูลกับหน่วยงานต้นทางและใช้ดุลยพินิจก่อนการตัดสินใจที่มีผลกระทบสูง";

export const SHORT_DISCLAIMER =
  "เพื่อประกอบการพิจารณาเท่านั้น ไม่ใช่คำสั่งราชการหรือคำรับรองผล";

/* ---------------- tiers ---------------- */

export type TierId = "pulse" | "insight" | "strategy";

export const TIER_ORDER: TierId[] = ["pulse", "insight", "strategy"];

export const tiers: {
  id: TierId;
  name: string;
  price: string;
  summary: string;
  features: string[];
}[] = [
  {
    id: "pulse",
    name: "Pulse",
    price: "ไม่มีค่าใช้จ่าย (สมัครสมาชิก)",
    summary: "ภาพรวมรายวันแบบย่อ สำหรับผู้ที่ต้องการติดตามสถานการณ์จังหวัด",
    features: [
      "สัญญาณสำคัญ 3 อันดับแรกของวัน",
      "ตัวชี้วัดและพาดหัวที่คัดเลือกแล้ว",
      "ปฏิทินล่วงหน้า 7 วัน และประวัติย้อนหลัง 7 วัน",
      "ลิงก์แหล่งข้อมูลและคำอธิบายวิธีการอย่างย่อ",
      "ตัวอย่างเนื้อหาระดับพรีเมียม",
    ],
  },
  {
    id: "insight",
    name: "Insight",
    price: "แบบชำระเงิน",
    summary: "ครบทุกสาขา พร้อมการวิเคราะห์ข้ามสาขาและการเตือนล่วงหน้า",
    features: [
      "ครบทั้ง 14 สาขา และรอบอัปเดตรายวัน 2 รอบ",
      "สรุปรายสัปดาห์ และประวัติย้อนหลังประมาณ 12 เดือน",
      "การเปรียบเทียบและกราฟเชิงลึก",
      "การเตือนล่วงหน้า 7–30 วัน และรายการเฝ้าติดตาม",
      "การวิเคราะห์ข้ามสาขาและแนวทางปรับตัว",
      "รายงาน PDF / อินโฟกราฟิกเฉพาะบุคคล",
    ],
  },
  {
    id: "strategy",
    name: "Strategy",
    price: "แบบชำระเงิน ระดับสูงสุด",
    summary: "สำหรับผู้ที่ต้องวางแผนล่วงหน้าและตัดสินใจเชิงกลยุทธ์",
    features: [
      "ทุกสิทธิ์ของ Insight",
      "แนวโน้ม 7 / 30 / 90 วัน และ 3–6 เดือน",
      "ฉากทัศน์ baseline / upside / downside พร้อมช่วงความไม่แน่นอน",
      "ความเสี่ยงและโอกาสที่กำลังก่อตัว",
      "ข้อเสนอเชิงนโยบาย ทางเลือกเชิงกลยุทธ์ และ playbook",
      "การทดลองนำร่องพร้อม KPI",
      "การประเมินแบบจำลอง backtesting และการตรวจ drift",
      "รายงานคาดการณ์รายเดือนและรายงานพิเศษ",
    ],
  },
];

/* ---------------- sectors (14) ---------------- */

export type Sector = {
  slug: string;
  order: number;
  name: string;
  short: string;
  focus: string;
  minTier: TierId;
};

export const sectors: Sector[] = [
  {
    slug: "macro-economy",
    order: 1,
    name: "เศรษฐกิจมหภาคและกำลังซื้อ",
    short: "เศรษฐกิจมหภาค",
    focus: "ภาวะเศรษฐกิจจังหวัด เงินเฟ้อ กำลังซื้อครัวเรือน",
    minTier: "pulse",
  },
  {
    slug: "agriculture",
    order: 2,
    name: "เกษตร ปศุสัตว์ และแปรรูปเกษตร",
    short: "เกษตรและแปรรูป",
    focus: "ผลผลิต ราคาหน้าฟาร์ม ต้นทุน และการแปรรูปเพิ่มมูลค่า",
    minTier: "pulse",
  },
  {
    slug: "industry",
    order: 3,
    name: "อุตสาหกรรมและการผลิต",
    short: "อุตสาหกรรม",
    focus: "การใช้กำลังการผลิต การลงทุน และห่วงโซ่อุปทาน",
    minTier: "insight",
  },
  {
    slug: "trade-sme",
    order: 4,
    name: "ค้าส่ง ค้าปลีก SMEs และวิสาหกิจชุมชน",
    short: "การค้าและ SMEs",
    focus: "ยอดขาย ผลิตภาพ SME และบริการเพิ่มผลิตภาพ",
    minTier: "insight",
  },
  {
    slug: "tourism",
    order: 5,
    name: "ท่องเที่ยว กีฬา และอีเวนต์",
    short: "ท่องเที่ยวและอีเวนต์",
    focus: "ผู้เยี่ยมเยือน อัตราเข้าพัก และปฏิทินกิจกรรม",
    minTier: "pulse",
  },
  {
    slug: "logistics",
    order: 6,
    name: "คมนาคม โลจิสติกส์ และโครงสร้างพื้นฐาน",
    short: "โลจิสติกส์",
    focus: "การเดินทาง ต้นทุนขนส่ง และโครงการโครงสร้างพื้นฐาน",
    minTier: "insight",
  },
  {
    slug: "property",
    order: 7,
    name: "อสังหาริมทรัพย์และก่อสร้าง",
    short: "อสังหาฯ และก่อสร้าง",
    focus: "อุปทานคงค้าง การโอน และต้นทุนวัสดุ",
    minTier: "insight",
  },
  {
    slug: "employment",
    order: 8,
    name: "การจ้างงาน รายได้ และทักษะ",
    short: "แรงงานและทักษะ",
    focus: "ตำแหน่งงาน ค่าจ้าง และตลาดทักษะสู่รายได้",
    minTier: "insight",
  },
  {
    slug: "education",
    order: 9,
    name: "การศึกษา Learning City และทุนมนุษย์",
    short: "การศึกษาและ Learning City",
    focus: "การเรียนรู้ตลอดชีวิตและการยกระดับทุนมนุษย์",
    minTier: "insight",
  },
  {
    slug: "health-society",
    order: 10,
    name: "สุขภาพ สังคม และคุณภาพชีวิต",
    short: "สุขภาพและสังคม",
    focus: "ภาระโรค บริการสาธารณสุข และคุณภาพชีวิต",
    minTier: "insight",
  },
  {
    slug: "environment",
    order: 11,
    name: "สิ่งแวดล้อม น้ำ ภัยพิบัติ และเศรษฐกิจหมุนเวียน",
    short: "สิ่งแวดล้อมและน้ำ",
    focus: "น้ำต้นทุน ฝุ่น ภัยพิบัติ และตลาดแลกเปลี่ยนวัสดุหมุนเวียน",
    minTier: "pulse",
  },
  {
    slug: "public-budget",
    order: 12,
    name: "งบประมาณภาครัฐ การลงทุน และโครงการ",
    short: "งบประมาณและโครงการ",
    focus: "การเบิกจ่าย โครงการลงทุน และผลกระทบต่อพื้นที่",
    minTier: "strategy",
  },
  {
    slug: "sentiment",
    order: 13,
    name: "ความเชื่อมั่นภาคธุรกิจและประชาชน",
    short: "ความเชื่อมั่น",
    focus: "ดัชนีความเชื่อมั่นและสัญญาณเชิงพฤติกรรม",
    minTier: "insight",
  },
  {
    slug: "national-transmission",
    order: 14,
    name: "การส่งผ่านระดับประเทศและภูมิภาคสู่โคราช",
    short: "การส่งผ่านสู่โคราช",
    focus: "นโยบายและภาวะภายนอกที่ส่งผลถึงจังหวัด",
    minTier: "strategy",
  },
];

export const getSector = (slug: string) => sectors.find((s) => s.slug === slug);

/* ---------------- evidence labels ---------------- */

export type ClaimKind = "fact" | "calculation" | "signal" | "forecast" | "recommendation";

export const claimKindLabel: Record<ClaimKind, string> = {
  fact: "ข้อเท็จจริงที่ยืนยันแล้ว",
  calculation: "ค่าที่คำนวณ",
  signal: "สัญญาณเบื้องต้น",
  forecast: "ค่าประมาณการ/ฉากทัศน์",
  recommendation: "ข้อเสนอแนะจาก AI",
};

export type Claim = {
  claimId: string;
  kind: ClaimKind;
  statement: string;
  geography: string;
  observedAt: string;
  asOf: string;
  publishedAt: string;
  retrievedAt: string;
  sourceId: string;
  transformation: string;
  methodId?: string;
  modelRunId?: string;
  interval?: string;
  limitations: string;
  reviewStatus: string;
};

export const claims: Claim[] = [
  {
    claimId: "CLM-2568-0412",
    kind: "fact",
    statement: "ตัวอย่างข้อมูลจำลอง: ปริมาณน้ำใช้การได้ในอ่างเก็บน้ำหลักอยู่ที่ 61% ของความจุ",
    geography: "จังหวัดนครราชสีมา (ตัวอย่าง)",
    observedAt: "2568-06-30",
    asOf: "2568-07-01",
    publishedAt: "2568-07-01",
    retrievedAt: "2568-07-01",
    sourceId: "SRC-DEMO-01",
    transformation: "รวมค่ารายอ่างเป็นค่าเฉลี่ยถ่วงน้ำหนักตามความจุ",
    methodId: "MTH-AGG-01",
    limitations: "ข้อมูลจำลอง ไม่ใช่ค่าจริง ใช้เพื่อสาธิตโครงสร้างการอ้างอิงเท่านั้น",
    reviewStatus: "ตรวจทานโดยบรรณาธิการ (จำลอง)",
  },
  {
    claimId: "CLM-2568-0413",
    kind: "calculation",
    statement: "ตัวอย่างข้อมูลจำลอง: อัตราการเปลี่ยนแปลงเทียบ 30 วันก่อนหน้า เท่ากับ -7.2%",
    geography: "จังหวัดนครราชสีมา (ตัวอย่าง)",
    observedAt: "2568-06-30",
    asOf: "2568-07-01",
    publishedAt: "2568-07-01",
    retrievedAt: "2568-07-01",
    sourceId: "SRC-DEMO-01",
    transformation: "คำนวณผลต่างร้อยละแบบ period-over-period",
    methodId: "MTH-AGG-01",
    limitations: "ข้อมูลจำลอง อาจไม่สะท้อนฤดูกาลจริง",
    reviewStatus: "ตรวจทานโดยบรรณาธิการ (จำลอง)",
  },
  {
    claimId: "CLM-2568-0417",
    kind: "forecast",
    statement: "ตัวอย่างข้อมูลจำลอง: คาดว่าน้ำใช้การได้จะอยู่ที่ 48% ภายใน 60 วัน หากไม่มีฝนเสริม",
    geography: "จังหวัดนครราชสีมา (ตัวอย่าง)",
    observedAt: "2568-06-30",
    asOf: "2568-07-01",
    publishedAt: "2568-07-01",
    retrievedAt: "2568-07-01",
    sourceId: "SRC-DEMO-01",
    transformation: "แบบจำลองสมดุลน้ำอย่างง่าย",
    methodId: "MTH-WB-02",
    modelRunId: "RUN-DEMO-2568-07-01-06",
    interval: "ช่วงคาดการณ์ 80%: 42%–55%",
    limitations: "ไม่รวมการปล่อยน้ำนอกแผนและพายุฤดูร้อน",
    reviewStatus: "รอการตรวจทานโดยผู้เชี่ยวชาญ (จำลอง)",
  },
];

export const getClaim = (id: string) => claims.find((c) => c.claimId === id);

/* ---------------- editions & signals ---------------- */

export const editionSlots = [
  { time: "06:00", name: "สรุปผู้บริหารเช้า", status: "เผยแพร่แล้ว" },
  { time: "16:00", name: "ความพร้อมช่วงเย็นและมุมมองล่วงหน้า", status: "เผยแพร่แล้ว" },
];

export const latestEdition = {
  name: "ความพร้อมช่วงเย็น",
  timestamp: "1 ก.ค. 2568 เวลา 16:00 น. (เวลาไทย)",
  state: "fresh" as "fresh" | "unchanged" | "delayed",
};

/** สถานะแบบอ่าน 10 วินาที */
export type StatusLevel = "good" | "steady" | "watch" | "urgent";

export const statusLabel: Record<StatusLevel, string> = {
  good: "ดีขึ้น",
  steady: "ทรงตัว",
  watch: "เฝ้าระวัง",
  urgent: "เร่งด่วน",
};

export const topSignals: {
  id: string;
  kind: ClaimKind;
  claimId: string;
  sectorSlug: string;
  title: string;
  detail: string;
  direction: "up" | "down" | "flat";
  status: StatusLevel;
  /** ทิศทางที่เพิ่มขึ้นเป็นผลลบหรือไม่ */
  adverseWhenUp: boolean;
  impact: string;
  minTier: TierId;
  spark: number[];
}[] = [
  {
    id: "SIG-01",
    kind: "signal",
    claimId: "CLM-2568-0412",
    sectorSlug: "environment",
    title: "น้ำต้นทุนลุ่มน้ำหลักลดเร็วกว่าค่าเฉลี่ย",
    detail: "ข้อมูลจำลอง: อัตราการลดลงเร็วกว่าค่าเฉลี่ย 5 ปี ส่งผลต่อแผนเพาะปลูกรอบถัดไป",
    direction: "down",
    status: "urgent",
    adverseWhenUp: false,
    impact: "กระทบเกษตรกรผู้ใช้น้ำชลประทานในอำเภอฝั่งตะวันตกและแผนเพาะปลูกรอบถัดไป",
    minTier: "pulse",
    spark: [70, 69, 67, 66, 64, 62, 61],
  },
  {
    id: "SIG-02",
    kind: "signal",
    claimId: "CLM-2568-0413",
    sectorSlug: "tourism",
    title: "อุปสงค์ท่องเที่ยวช่วงวันหยุดยาวเร่งตัว",
    detail: "ข้อมูลจำลอง: การจองที่พักล่วงหน้าเพิ่มขึ้น กระทบการจราจรและกำลังคนบริการ",
    direction: "up",
    status: "good",
    adverseWhenUp: false,
    impact: "กระทบผู้ประกอบการที่พักและร้านอาหารในเขตเมืองและปากช่อง รวมถึงการจราจรถนนสายหลัก",
    minTier: "pulse",
    spark: [92, 94, 95, 98, 101, 104, 107],
  },
  {
    id: "SIG-03",
    kind: "signal",
    claimId: "CLM-2568-0417",
    sectorSlug: "agriculture",
    title: "ต้นทุนการผลิตพืชไร่ยังทรงตัวระดับสูง",
    detail: "ข้อมูลจำลอง: แรงกดดันต่อรายได้เกษตรกรรายย่อยในเขตอำเภอฝั่งตะวันตก",
    direction: "flat",
    status: "watch",
    adverseWhenUp: true,
    impact: "กระทบเกษตรกรรายย่อยและผู้รับจ้างผลิต ต้นทุนที่สูงขึ้นลดรายได้สุทธิต่อไร่",
    minTier: "pulse",
    spark: [104, 105, 105, 106, 106, 105, 106],
  },
];


export const whatChanged = [
  { kind: "fact" as ClaimKind, text: "ข้อมูลจำลอง: ระดับน้ำใช้การได้ปรับลดจาก 66% เป็น 61%" },
  { kind: "calculation" as ClaimKind, text: "ข้อมูลจำลอง: ดัชนีการค้าปลีกจังหวัดเพิ่มขึ้น 1.4% เทียบเดือนก่อน" },
  { kind: "signal" as ClaimKind, text: "ข้อมูลจำลอง: ประกาศรับสมัครงานภาคบริการเพิ่มขึ้นต่อเนื่อง 3 สัปดาห์" },
];

export const risksOpportunities = {
  risks: [
    "ข้อมูลจำลอง: ความเสี่ยงขาดแคลนน้ำเพื่อการเกษตรในไตรมาสถัดไป",
    "ข้อมูลจำลอง: ต้นทุนขนส่งผันผวนตามราคาพลังงาน",
  ],
  opportunities: [
    "ข้อมูลจำลอง: โอกาสขยายตลาดอีเวนต์กีฬาช่วงปลายปี",
    "ข้อมูลจำลอง: โอกาสยกระดับผลิตภาพ SME ผ่านบริการให้คำปรึกษาแบบกลุ่ม",
  ],
};

export const transmission = [
  {
    source: "นโยบายการเงินระดับประเทศ",
    channel: "ต้นทุนสินเชื่อธุรกิจและครัวเรือน",
    korat: "ข้อมูลจำลอง: กระทบการลงทุนอสังหาริมทรัพย์ในเขตเมืองและปากช่อง",
  },
  {
    source: "ราคาสินค้าเกษตรตลาดโลก",
    channel: "ราคาหน้าฟาร์มและรายได้เกษตรกร",
    korat: "ข้อมูลจำลอง: กระทบกำลังซื้อในอำเภอเกษตรกรรมหลัก",
  },
  {
    source: "การท่องเที่ยวภูมิภาค",
    channel: "การเดินทางผ่านถนนสายหลัก",
    korat: "ข้อมูลจำลอง: กระทบอัตราเข้าพักและการจ้างงานภาคบริการ",
  },
];

export const forwardWatch: { horizon: string; items: string[] }[] = [
  {
    horizon: "7 วัน",
    items: ["ข้อมูลจำลอง: ปริมาณฝนสะสมรายสัปดาห์", "ข้อมูลจำลอง: ปริมาณจราจรถนนสายหลักช่วงวันหยุด"],
  },
  {
    horizon: "30 วัน",
    items: ["ข้อมูลจำลอง: การเบิกจ่ายงบลงทุนของหน่วยงานในพื้นที่", "ข้อมูลจำลอง: ราคาผลผลิตเกษตรหลัก"],
  },
  {
    horizon: "90 วัน",
    items: ["ข้อมูลจำลอง: แนวโน้มการจ้างงานภาคบริการ", "ข้อมูลจำลอง: สถานะน้ำต้นทุนก่อนฤดูเพาะปลูก"],
  },
];

/* ---------------- charts series ---------------- */

export const populationSeries = [
  { year: "2564", actual: 2628, forecast: null as number | null },
  { year: "2565", actual: 2634, forecast: null },
  { year: "2566", actual: 2641, forecast: null },
  { year: "2567", actual: 2650, forecast: 2650 },
  { year: "2568", actual: null, forecast: 2661 },
  { year: "2569", actual: null, forecast: 2672 },
  { year: "2570", actual: null, forecast: 2684 },
];

export const economySeries = [
  { quarter: "Q1/67", agri: 42, industry: 78, service: 96 },
  { quarter: "Q2/67", agri: 39, industry: 81, service: 101 },
  { quarter: "Q3/67", agri: 45, industry: 84, service: 108 },
  { quarter: "Q4/67", agri: 51, industry: 86, service: 118 },
  { quarter: "Q1/68", agri: 44, industry: 89, service: 121 },
  { quarter: "Q2/68", agri: 41, industry: 92, service: 127 },
];

export const rainfallSeries = [
  { month: "ม.ค.", rain: 8, avg: 12 },
  { month: "ก.พ.", rain: 14, avg: 20 },
  { month: "มี.ค.", rain: 31, avg: 44 },
  { month: "เม.ย.", rain: 62, avg: 78 },
  { month: "พ.ค.", rain: 141, avg: 155 },
  { month: "มิ.ย.", rain: 108, avg: 112 },
  { month: "ก.ค.", rain: 121, avg: 118 },
  { month: "ส.ค.", rain: 158, avg: 166 },
  { month: "ก.ย.", rain: 232, avg: 245 },
  { month: "ต.ค.", rain: 121, avg: 138 },
  { month: "พ.ย.", rain: 26, avg: 34 },
  { month: "ธ.ค.", rain: 9, avg: 11 },
];

export const scenarioSeries = [
  { period: "ปัจจุบัน", baseline: 100, upside: 100, downside: 100 },
  { period: "7 วัน", baseline: 100.4, upside: 101.1, downside: 99.4 },
  { period: "30 วัน", baseline: 101.2, upside: 103.0, downside: 98.6 },
  { period: "90 วัน", baseline: 102.6, upside: 106.2, downside: 97.4 },
  { period: "6 เดือน", baseline: 104.1, upside: 109.5, downside: 95.8 },
];

export const sectorTrend = [
  { period: "ม.ค.", value: 96, benchmark: 100 },
  { period: "ก.พ.", value: 98, benchmark: 100 },
  { period: "มี.ค.", value: 101, benchmark: 100 },
  { period: "เม.ย.", value: 99, benchmark: 100 },
  { period: "พ.ค.", value: 103, benchmark: 100 },
  { period: "มิ.ย.", value: 105, benchmark: 100 },
];

export const sectorIndicators = [
  { label: "ดัชนีกิจกรรมสาขา", value: "105.2", unit: "ดัชนี", delta: "+2.1%", kind: "calculation" as ClaimKind },
  { label: "การเปลี่ยนแปลงเทียบปีก่อน", value: "+3.4", unit: "%", delta: "+0.5 จุด", kind: "calculation" as ClaimKind },
  { label: "สัญญาณเฝ้าระวัง", value: "2", unit: "รายการ", delta: "คงที่", kind: "signal" as ClaimKind },
  { label: "ความครบถ้วนข้อมูล", value: "86", unit: "%", delta: "+4%", kind: "fact" as ClaimKind },
];

/* ---------------- reports / archive / calendar ---------------- */

export type ReportItem = {
  reportId: string;
  title: string;
  slot: string;
  date: string;
  sectorSlug: string;
  version: string;
  corrected: boolean;
  minTier: TierId;
  summary: string;
  claimIds: string[];
};

export const reports: ReportItem[] = [
  {
    reportId: "RPT-2568-0701-16",
    title: "ความพร้อมช่วงเย็น: น้ำต้นทุนและการเดินทางช่วงวันหยุด",
    slot: "16:00",
    date: "1 ก.ค. 2568",
    sectorSlug: "environment",
    version: "v3",
    corrected: true,
    minTier: "pulse",
    summary:
      "ข้อมูลจำลองเพื่อสาธิต: สรุปสถานการณ์น้ำต้นทุน ผลกระทบต่อภาคเกษตร และความพร้อมด้านการเดินทาง",
    claimIds: ["CLM-2568-0412", "CLM-2568-0413", "CLM-2568-0417"],
  },
  {
    reportId: "RPT-2568-0630-16",
    title: "ความพร้อมช่วงเย็น: การค้าปลีกและกำลังซื้อครัวเรือน",
    slot: "16:00",
    date: "30 มิ.ย. 2568",
    sectorSlug: "trade-sme",
    version: "v1",
    corrected: false,
    minTier: "insight",
    summary: "ข้อมูลจำลองเพื่อสาธิต: ความเคลื่อนไหวยอดขายค้าปลีกและสัญญาณกำลังซื้อ",
    claimIds: ["CLM-2568-0413"],
  },
  {
    reportId: "RPT-2568-0701-06",
    title: "สรุปผู้บริหารเช้า: ภาพรวมจังหวัดและประเด็นเร่งด่วน",
    slot: "06:00",
    date: "1 ก.ค. 2568",
    sectorSlug: "macro-economy",
    version: "v2",
    corrected: false,
    minTier: "pulse",
    summary: "ข้อมูลจำลองเพื่อสาธิต: ประเด็นสำคัญของวันและสิ่งที่ควรเฝ้าติดตาม",
    claimIds: ["CLM-2568-0412"],
  },
  {
    reportId: "RPT-2568-0630-06",
    title: "สรุปผู้บริหารเช้า: แรงงานและทักษะ",
    slot: "06:00",
    date: "30 มิ.ย. 2568",
    sectorSlug: "employment",
    version: "v1",
    corrected: false,
    minTier: "strategy",
    summary: "ข้อมูลจำลองเพื่อสาธิต: ความต้องการทักษะและช่องว่างของตลาดแรงงานจังหวัด",
    claimIds: ["CLM-2568-0413"],
  },
];

export const getReport = (id: string) => reports.find((r) => r.reportId === id);

export const calendarItems: { date: string; horizon: "7" | "30" | "90"; title: string; sector: string }[] = [
  { date: "3 ก.ค. 2568", horizon: "7", title: "ข้อมูลจำลอง: รายงานสถานการณ์น้ำรายสัปดาห์", sector: "สิ่งแวดล้อมและน้ำ" },
  { date: "5 ก.ค. 2568", horizon: "7", title: "ข้อมูลจำลอง: ช่วงวันหยุดยาว การจราจรหนาแน่น", sector: "โลจิสติกส์" },
  { date: "15 ก.ค. 2568", horizon: "30", title: "ข้อมูลจำลอง: ประกาศตัวเลขเศรษฐกิจรายเดือน", sector: "เศรษฐกิจมหภาค" },
  { date: "28 ก.ค. 2568", horizon: "30", title: "ข้อมูลจำลอง: กำหนดเบิกจ่ายงบลงทุนรอบเดือน", sector: "งบประมาณและโครงการ" },
  { date: "20 ส.ค. 2568", horizon: "90", title: "ข้อมูลจำลอง: เริ่มฤดูเพาะปลูกรอบหลัก", sector: "เกษตรและแปรรูป" },
  { date: "18 ก.ย. 2568", horizon: "90", title: "ข้อมูลจำลอง: ฤดูฝนสูงสุด เฝ้าระวังอุทกภัย", sector: "สิ่งแวดล้อมและน้ำ" },
];

/* ---------------- sources ---------------- */

export type SourceRecord = {
  sourceId: string;
  owner: string;
  title: string;
  url: string;
  urlNote: string;
  geography: string;
  observation: string;
  publication: string;
  retrieval: string;
  reliability: "สูง" | "ปานกลาง" | "ต่ำ";
  primary: boolean;
  freshness: string;
};

/**
 * URL ที่ปรากฏเป็นหน้าแรกของหน่วยงานจริงเท่านั้น
 * ไม่มีการสร้างลิงก์เอกสารสมมุติ
 */
export const sourceRecords: SourceRecord[] = [
  {
    sourceId: "SRC-DEMO-01",
    owner: "ตัวอย่างหน่วยงานด้านทรัพยากรน้ำ",
    title: "ตัวอย่างระเบียนแหล่งข้อมูล: สถานการณ์น้ำในอ่างเก็บน้ำ",
    url: "https://www.rid.go.th/",
    urlNote: "ลิงก์หน้าแรกของหน่วยงานจริง (ยังไม่ได้เชื่อมต่อเอกสารต้นทาง)",
    geography: "จังหวัดนครราชสีมา (ตัวอย่าง)",
    observation: "30 มิ.ย. 2568",
    publication: "1 ก.ค. 2568",
    retrieval: "1 ก.ค. 2568",
    reliability: "สูง",
    primary: true,
    freshness: "ภายใน 24 ชั่วโมง",
  },
  {
    sourceId: "SRC-DEMO-02",
    owner: "ตัวอย่างหน่วยงานสถิติ",
    title: "ตัวอย่างระเบียนแหล่งข้อมูล: สถิติประชากรและครัวเรือน",
    url: "https://www.nso.go.th/",
    urlNote: "ลิงก์หน้าแรกของหน่วยงานจริง (ยังไม่ได้เชื่อมต่อเอกสารต้นทาง)",
    geography: "ระดับประเทศ/จังหวัด (ตัวอย่าง)",
    observation: "ไตรมาส 1/2568",
    publication: "พ.ค. 2568",
    retrieval: "1 ก.ค. 2568",
    reliability: "สูง",
    primary: true,
    freshness: "รายไตรมาส",
  },
  {
    sourceId: "SRC-DEMO-03",
    owner: "ตัวอย่างหน่วยงานด้านอุตุนิยมวิทยา",
    title: "ตัวอย่างระเบียนแหล่งข้อมูล: ปริมาณฝนและพยากรณ์อากาศ",
    url: "https://www.tmd.go.th/",
    urlNote: "ลิงก์หน้าแรกของหน่วยงานจริง (ยังไม่ได้เชื่อมต่อเอกสารต้นทาง)",
    geography: "ภาคตะวันออกเฉียงเหนือตอนล่าง (ตัวแทนพื้นที่ ไม่ใช่ค่าเฉพาะจังหวัด)",
    observation: "รายวัน",
    publication: "1 ก.ค. 2568",
    retrieval: "1 ก.ค. 2568",
    reliability: "ปานกลาง",
    primary: false,
    freshness: "ภายใน 12 ชั่วโมง",
  },
  {
    sourceId: "SRC-DEMO-04",
    owner: "ตัวอย่างหน่วยงานเศรษฐกิจ",
    title: "ตัวอย่างระเบียนแหล่งข้อมูล: ภาวะเศรษฐกิจภูมิภาค",
    url: "https://www.bot.or.th/",
    urlNote: "ลิงก์หน้าแรกของหน่วยงานจริง (ยังไม่ได้เชื่อมต่อเอกสารต้นทาง)",
    geography: "ภาคตะวันออกเฉียงเหนือ (ตัวแทนภูมิภาค)",
    observation: "รายเดือน",
    publication: "มิ.ย. 2568",
    retrieval: "1 ก.ค. 2568",
    reliability: "สูง",
    primary: false,
    freshness: "รายเดือน",
  },
];

/* ---------------- methods & models ---------------- */

export type MethodCardData = {
  methodId: string;
  question: string;
  academicMethod: string;
  inputs: string;
  handling: string;
  library: string;
  parameters: string;
  design: string;
  baseline: string;
  metrics: string;
  horizon: string;
  reference: string;
  assumptions: string;
  limitations: string;
  version: string;
};

export const methodCards: MethodCardData[] = [
  {
    methodId: "MTH-AGG-01",
    question: "รวมค่ารายพื้นที่เป็นค่าระดับจังหวัดอย่างไรให้เปรียบเทียบได้",
    academicMethod: "Capacity-weighted aggregation with period-over-period percentage change",
    inputs: "ตัวอย่าง: ค่ารายอ่าง/รายอำเภอ ความถี่รายวัน ช่วง 24 เดือน",
    handling: "ค่าหายใช้ last-observation-carried-forward ไม่เกิน 3 คาบ ค่าผิดปกติตรวจด้วย IQR",
    library: "ตัวอย่าง: pandas 2.x",
    parameters: "seed = 20250701",
    design: "ไม่มีการฝึกแบบจำลอง เป็นการแปลงเชิงพรรณนา",
    baseline: "ค่าเฉลี่ยเคลื่อนที่ 7 วัน",
    metrics: "ไม่ใช้ metric เชิงพยากรณ์ รายงานความครบถ้วนของข้อมูลแทน",
    horizon: "ไม่มี (ค่าปัจจุบัน)",
    reference: "ตัวอย่างอ้างอิงเชิงวิธี: มาตรฐานการรวมข้อมูลเชิงพื้นที่ (ระบุ DOI ในเฟสถัดไป)",
    assumptions: "หน่วยวัดสอดคล้องกันทุกแหล่ง",
    limitations: "ไม่เหมาะกับการอนุมานเชิงสาเหตุ",
    version: "v0.1 (จำลอง) — 1 ก.ค. 2568",
  },
  {
    methodId: "MTH-WB-02",
    question: "น้ำใช้การได้จะเปลี่ยนแปลงอย่างไรใน 30–90 วันข้างหน้า",
    academicMethod: "Deterministic water-balance model with seasonal-naive benchmark",
    inputs: "ตัวอย่าง: น้ำไหลเข้า การระเหย การปล่อยน้ำตามแผน ความถี่รายวัน",
    handling: "ค่าหายเติมด้วยค่าเฉลี่ยตามฤดูกาล ค่าผิดปกติทำ winsorize ที่ 1%/99%",
    library: "ตัวอย่าง: numpy 2.x",
    parameters: "ค่าสัมประสิทธิ์การระเหยตามฤดูกาล, seed = 20250701",
    design: "Rolling-origin validation 12 รอบ",
    baseline: "Seasonal naive",
    metrics: "MAE, MAPE และ interval coverage รายช่วงเวลา (ตัวอย่าง)",
    horizon: "7 / 30 / 90 วัน",
    reference: "ตัวอย่างอ้างอิงเชิงวิธี: water balance modelling (ระบุ DOI ในเฟสถัดไป)",
    assumptions: "ไม่มีการปล่อยน้ำนอกแผนขนาดใหญ่",
    limitations: "ไม่รองรับเหตุการณ์สุดขั้วที่ไม่เคยปรากฏในข้อมูลฝึก",
    version: "v0.1 (จำลอง) — 1 ก.ค. 2568",
  },
];

export type ModelCardData = {
  modelId: string;
  version: string;
  intendedUse: string;
  prohibitedUse: string;
  trainingWindow: string;
  target: string;
  baseline: string;
  validation: string;
  metrics: { horizon: string; mae: string; coverage: string }[];
  drift: string;
  reviewer: string;
  pipelineVersion: string;
};

export const modelCards: ModelCardData[] = [
  {
    modelId: "MDL-WATER-01",
    version: "v0.1 (จำลอง)",
    intendedUse: "ประกอบการวางแผนบริหารน้ำระดับจังหวัด",
    prohibitedUse: "ห้ามใช้เป็นเกณฑ์เดียวในการสั่งการหรือประกาศภัยพิบัติ",
    trainingWindow: "ตัวอย่าง: 2562–2567",
    target: "สัดส่วนน้ำใช้การได้ (%) รายวัน",
    baseline: "Seasonal naive",
    validation: "Rolling-origin, 12 รอบ",
    metrics: [
      { horizon: "7 วัน", mae: "1.8 จุด", coverage: "82%" },
      { horizon: "30 วัน", mae: "3.6 จุด", coverage: "79%" },
      { horizon: "90 วัน", mae: "6.4 จุด", coverage: "74%" },
    ],
    drift: "ตรวจ population stability index รายเดือน (จำลอง)",
    reviewer: "ผู้ตรวจทานเชิงวิชาการ (จำลอง)",
    pipelineVersion: "pipeline v0.1",
  },
];

export const aiDisclosure = {
  provider: "OpenAI (จะเชื่อมต่อในเฟสที่ 4)",
  model: "ยังไม่กำหนดในเฟสนี้",
  promptVersion: "prompt-schema v0.1 (จำลอง)",
  retrievedClaims: ["CLM-2568-0412", "CLM-2568-0417"],
  parameters: "temperature ต่ำ, structured output ตาม schema",
  generatedAt: "ยังไม่มีการเรียกใช้จริงในเฟสที่ 1",
  validation: "ตรวจสอบว่าทุกข้อความอ้างอิงกลับไปยัง claim ที่มีอยู่",
  review: "ข้อเสนอที่มีผลกระทบสูงต้องผ่านการตรวจทานโดยมนุษย์",
};

/* ---------------- account mock ---------------- */

export const accountMock = {
  displayName: "ผู้ใช้ทดลอง (จำลอง)",
  maskedEmail: "de••••@example.org",
  tierNote: "สิทธิ์จริงจะถูกบังคับใช้ที่ฝั่งเซิร์ฟเวอร์ในเฟสถัดไป",
  devices: [
    { name: "อุปกรณ์ที่ 1 — เดสก์ท็อป", lastSeen: "1 ก.ค. 2568 15:42 น.", current: true },
    { name: "อุปกรณ์ที่ 2 — มือถือ", lastSeen: "30 มิ.ย. 2568 21:10 น.", current: false },
  ],
  sessions: [{ label: "เซสชันปัจจุบัน (จำลอง)", detail: "อนุญาต 1 เซสชันพร้อมกัน" }],
  policy: [
    "ช่วงทดลองใช้ฟรี เปิดให้อ่านครบทุกระดับโดยไม่ต้องเข้าสู่ระบบ",
    "ลงทะเบียนอุปกรณ์ได้สูงสุด 2 เครื่องในระยะเริ่มต้น",
    "ใช้งานพร้อมกันได้ 1 เซสชัน อุปกรณ์ใหม่ต้องยืนยันตัวตนซ้ำ",
    "ไฟล์ดาวน์โหลดมีลายน้ำเฉพาะบุคคลและถูกบันทึกการใช้งาน",
    "ระบบตรวจจับความผิดปกติมีขั้นตอนตรวจทานโดยมนุษย์และช่องทางอุทธรณ์",
  ],
};

/* ---------------- admin mock ---------------- */

export const adminMock = {
  runs: [
    { key: "2568-07-01 / 16:00 / v0.1", status: "สำเร็จ", claims: 128, reports: 1 },
    { key: "2568-07-01 / 06:00 / v0.1", status: "สำเร็จบางส่วน", claims: 94, reports: 1 },
  ],
  queue: [
    { item: "ข้อเสนอเชิงนโยบายผลกระทบสูง (จำลอง)", state: "รอตรวจทาน" },
    { item: "การแก้ไขรายงาน RPT-2568-0701-16 (จำลอง)", state: "อนุมัติแล้ว" },
  ],
};

/* ---------------- interpretation cards (ข้อมูลจำลองเพื่อสาธิต) ---------------- */

export type InterpretationCardData = {
  id: string;
  headline: string;
  label: string;
  value: string;
  unit: string;
  changeAbs: string;
  changePct: string;
  comparison: string;
  benchmark?: string;
  status: StatusLevel;
  /** ค่าที่เพิ่มขึ้นถือเป็นผลลบหรือไม่ (เช่น PM2.5 หรือหนี้ครัวเรือน) */
  adverseWhenUp: boolean;
  impact: string;
  asOf: string;
  sourceId: string;
  claimId: string;
  kind: ClaimKind;
  spark: number[];
  /** สำหรับกราฟเทียบเป้าหมาย */
  target?: { current: number; target: number; max: number; unit: string };
};

export const interpretationCards: InterpretationCardData[] = [
  {
    id: "IC-WATER",
    headline: "น้ำใช้การได้ลดลงต่อเนื่อง ต่ำกว่าค่าอ้างอิงฤดูกาล",
    label: "น้ำใช้การได้ในอ่างเก็บน้ำหลัก",
    value: "61",
    unit: "% ของความจุ",
    changeAbs: "-5 จุด",
    changePct: "-7.6%",
    comparison: "เทียบ 30 วันก่อนหน้า",
    benchmark: "ค่าอ้างอิงฤดูกาล 68%",
    status: "urgent",
    adverseWhenUp: false,
    impact: "กระทบเกษตรกรผู้ใช้น้ำชลประทานและแผนจัดสรรน้ำของอำเภอฝั่งตะวันตก",
    asOf: "1 ก.ค. 2568",
    sourceId: "SRC-DEMO-01",
    claimId: "CLM-2568-0412",
    kind: "fact",
    spark: [70, 69, 67, 66, 64, 62, 61],
    target: { current: 61, target: 68, max: 100, unit: "%" },
  },
  {
    id: "IC-RETAIL",
    headline: "การค้าปลีกจังหวัดฟื้นตัวช้า ๆ แต่ยังต่ำกว่าค่าฐาน",
    label: "ดัชนีการค้าปลีกจังหวัด",
    value: "98.6",
    unit: "ดัชนี (ฐาน 100)",
    changeAbs: "+1.4 จุด",
    changePct: "+1.4%",
    comparison: "เทียบเดือนก่อนหน้า",
    benchmark: "ค่าฐานเปรียบเทียบ 100",
    status: "steady",
    adverseWhenUp: false,
    impact: "กระทบร้านค้าปลีกและ SMEs ในเขตเมือง รายได้ต่อสาขายังไม่กลับสู่ค่าฐาน",
    asOf: "1 ก.ค. 2568",
    sourceId: "SRC-DEMO-04",
    claimId: "CLM-2568-0413",
    kind: "calculation",
    spark: [95.4, 96.1, 96.0, 96.8, 97.2, 98.6],
    target: { current: 98.6, target: 100, max: 110, unit: "ดัชนี" },
  },
  {
    id: "IC-JOBS",
    headline: "ประกาศรับสมัครงานภาคบริการเพิ่มขึ้นต่อเนื่องสามสัปดาห์",
    label: "ประกาศรับสมัครงานภาคบริการ",
    value: "1,240",
    unit: "ตำแหน่ง/สัปดาห์",
    changeAbs: "+86 ตำแหน่ง",
    changePct: "+7.5%",
    comparison: "เทียบสัปดาห์ก่อนหน้า",
    benchmark: "ค่าเฉลี่ย 12 สัปดาห์ 1,150 ตำแหน่ง",
    status: "good",
    adverseWhenUp: false,
    impact: "เป็นผลบวกต่อผู้หางานภาคบริการ แต่เพิ่มแรงกดดันด้านทักษะให้ผู้ประกอบการ",
    asOf: "1 ก.ค. 2568",
    sourceId: "SRC-DEMO-02",
    claimId: "CLM-2568-0413",
    kind: "signal",
    spark: [1080, 1105, 1098, 1140, 1154, 1240],
  },
  {
    id: "IC-COST",
    headline: "ต้นทุนการผลิตพืชไร่ยังสูงกว่าปีก่อน การเพิ่มขึ้นถือเป็นผลลบ",
    label: "ดัชนีต้นทุนการผลิตพืชไร่",
    value: "106.2",
    unit: "ดัชนี (ฐาน 100)",
    changeAbs: "+0.4 จุด",
    changePct: "+0.4%",
    comparison: "เทียบเดือนก่อนหน้า",
    benchmark: "ค่าฐานเปรียบเทียบ 100",
    status: "watch",
    adverseWhenUp: true,
    impact: "กระทบเกษตรกรรายย่อย ต้นทุนที่สูงขึ้นลดรายได้สุทธิต่อไร่",
    asOf: "1 ก.ค. 2568",
    sourceId: "SRC-DEMO-04",
    claimId: "CLM-2568-0413",
    kind: "calculation",
    spark: [104, 105, 105, 106, 106, 105, 106.2],
  },
];

/* ---------------- กระทบใคร/พื้นที่ใด ---------------- */

export const impactGroups: {
  who: string;
  where: string;
  how: string;
  status: StatusLevel;
}[] = [
  {
    who: "เกษตรกรผู้ใช้น้ำชลประทาน",
    where: "อำเภอฝั่งตะวันตกของจังหวัด",
    how: "ข้อมูลจำลอง: อาจต้องเลื่อนหรือปรับแผนเพาะปลูกรอบถัดไป",
    status: "urgent",
  },
  {
    who: "ผู้ประกอบการที่พักและร้านอาหาร",
    where: "เขตเมืองและปากช่อง",
    how: "ข้อมูลจำลอง: อุปสงค์ช่วงวันหยุดยาวเพิ่ม ต้องเตรียมกำลังคนบริการ",
    status: "good",
  },
  {
    who: "ผู้ใช้ถนนสายหลัก",
    where: "ถนนมิตรภาพและทางเลี่ยงเมือง",
    how: "ข้อมูลจำลอง: การจราจรหนาแน่นขึ้นในช่วงวันหยุด",
    status: "watch",
  },
];

/* ---------------- comparison & composition ---------------- */

export const sectorComparison: { name: string; value: number; adverse?: boolean }[] = [
  { name: "ท่องเที่ยวและอีเวนต์", value: 4.8 },
  { name: "การค้าและ SMEs", value: 1.4 },
  { name: "อุตสาหกรรม", value: 0.9 },
  { name: "โลจิสติกส์", value: 0.3 },
  { name: "เกษตรและแปรรูป", value: -2.6, adverse: true },
  { name: "อสังหาฯ และก่อสร้าง", value: -3.4, adverse: true },
];

export const compositionSeries = [
  { quarter: "Q3/67", agri: 45, industry: 84, service: 108 },
  { quarter: "Q4/67", agri: 51, industry: 86, service: 118 },
  { quarter: "Q1/68", agri: 44, industry: 89, service: 121 },
  { quarter: "Q2/68", agri: 41, industry: 92, service: 127 },
];

/** actual (เส้นทึบ) + forecast (เส้นประ) + แถบความไม่แน่นอน */
export const forecastBandSeries: {
  period: string;
  actual: number | null;
  forecast: number | null;
  lower: number | null;
  upper: number | null;
}[] = [
  { period: "เม.ย.", actual: 99, forecast: null, lower: null, upper: null },
  { period: "พ.ค.", actual: 100, forecast: null, lower: null, upper: null },
  { period: "มิ.ย.", actual: 100.6, forecast: null, lower: null, upper: null },
  { period: "ก.ค.", actual: 100.9, forecast: 100.9, lower: 100.9, upper: 100.9 },
  { period: "ส.ค.", actual: null, forecast: 101.4, lower: 99.9, upper: 102.9 },
  { period: "ก.ย.", actual: null, forecast: 102.1, lower: 99.4, upper: 104.8 },
  { period: "ต.ค.", actual: null, forecast: 102.8, lower: 98.7, upper: 106.9 },
];
