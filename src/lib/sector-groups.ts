/**
 * จัด 14 ด้านเป็น 5 กลุ่ม แต่ละกลุ่มมีสีของตัวเอง เพื่อให้ผู้อ่านแยกเรื่องได้ด้วยตา
 * สีแดง/เหลืองสงวนไว้สำหรับสถานะ (เร่งด่วน/เฝ้าระวัง) จึงไม่ใช้เป็นสีกลุ่ม
 * ชื่อคลาส Tailwind ต้องเขียนเต็มที่นี่ (ห้ามประกอบสตริง) เพื่อให้ Tailwind สร้างคลาสได้
 */
export type SectorGroupId = "econ" | "biz" | "agri" | "social" | "infra";

export type SectorGroup = {
  id: SectorGroupId;
  label: string;
  slugs: string[];
  /** ตัวอักษร/ไอคอนสีกลุ่ม */
  text: string;
  /** พื้นอ่อนสีกลุ่ม */
  bg: string;
  /** จุดสี/แถบสีกลุ่ม */
  dot: string;
  /** เส้นขอบซ้ายสีกลุ่ม */
  borderL: string;
};

export const SECTOR_GROUPS: SectorGroup[] = [
  {
    id: "econ",
    label: "เศรษฐกิจและการคลัง",
    slugs: ["macro-economy", "sentiment", "national-transmission", "public-budget", "property"],
    text: "text-grp-econ",
    bg: "bg-grp-econ-bg",
    dot: "bg-grp-econ",
    borderL: "border-l-grp-econ",
  },
  {
    id: "biz",
    label: "ธุรกิจ ท่องเที่ยว และแรงงาน",
    slugs: ["trade-sme", "tourism", "employment"],
    text: "text-grp-biz",
    bg: "bg-grp-biz-bg",
    dot: "bg-grp-biz",
    borderL: "border-l-grp-biz",
  },
  {
    id: "agri",
    label: "เกษตรและอุตสาหกรรม",
    slugs: ["agriculture", "industry"],
    text: "text-grp-agri",
    bg: "bg-grp-agri-bg",
    dot: "bg-grp-agri",
    borderL: "border-l-grp-agri",
  },
  {
    id: "social",
    label: "สังคม สุขภาพ และการศึกษา",
    slugs: ["health-society", "education"],
    text: "text-grp-social",
    bg: "bg-grp-social-bg",
    dot: "bg-grp-social",
    borderL: "border-l-grp-social",
  },
  {
    id: "infra",
    label: "โครงสร้างพื้นฐานและสิ่งแวดล้อม",
    slugs: ["logistics", "environment"],
    text: "text-grp-infra",
    bg: "bg-grp-infra-bg",
    dot: "bg-grp-infra",
    borderL: "border-l-grp-infra",
  },
];

const FALLBACK = SECTOR_GROUPS[0]!;

export function sectorGroup(slug: string | null | undefined): SectorGroup {
  return SECTOR_GROUPS.find((g) => slug && g.slugs.includes(slug)) ?? FALLBACK;
}
