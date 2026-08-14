/**
 * ตัวนับจำนวนคำภาษาไทย (documented tokenizer)
 *
 * วิธีนับ: ใช้ Intl.Segmenter locale "th" granularity "word" ซึ่งใช้พจนานุกรมตัดคำ
 * ของ ICU (มาตรฐานเดียวกับที่เบราว์เซอร์และ Node ใช้) นับเฉพาะ segment ที่เป็นคำจริง
 * (isWordLike) จึงไม่นับช่องว่างและเครื่องหมายวรรคตอน
 *
 * กรณีสำรอง (fallback): หากสภาพแวดล้อมไม่มี Intl.Segmenter จะประมาณจำนวนคำจาก
 * จำนวนอักขระไทยหารด้วย 4.5 (ค่าเฉลี่ยความยาวคำไทย) ซึ่งใช้เพื่อการแสดงผลเท่านั้น
 *
 * เกณฑ์บรรณาธิการเฟส 2: เนื้อเรื่องหนึ่งเรื่องต้องไม่เกิน 250 คำ
 */
export const MAX_STORY_WORDS = 250;

/** จำนวนคำที่อ่านได้ต่อนาที (ภาษาไทย, ค่าประมาณสำหรับผู้อ่านทั่วไป) */
export const THAI_WORDS_PER_MINUTE = 180;

export function countThaiWords(text: string): number {
  const clean = text.replace(/\s+/g, " ").trim();
  if (!clean) return 0;

  const SegmenterCtor = (Intl as unknown as { Segmenter?: typeof Intl.Segmenter }).Segmenter;
  if (SegmenterCtor) {
    const segmenter = new SegmenterCtor("th", { granularity: "word" });
    let count = 0;
    for (const seg of segmenter.segment(clean)) {
      if (seg.isWordLike) count += 1;
    }
    return count;
  }

  const thaiChars = (clean.match(/[\u0E00-\u0E7F]/g) ?? []).length;
  const otherWords = clean.replace(/[\u0E00-\u0E7F]/g, " ").split(/\s+/).filter(Boolean).length;
  return Math.round(thaiChars / 4.5) + otherWords;
}

export function readMinutes(wordCount: number): number {
  return Math.max(1, Math.round(wordCount / THAI_WORDS_PER_MINUTE));
}
