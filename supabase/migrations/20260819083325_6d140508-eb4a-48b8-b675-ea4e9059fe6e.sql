INSERT INTO public.analysis_methods (code, name_th, academic_method, algorithm_name, purpose, assumptions, limitations, reference_url, version, is_public)
VALUES (
  'MC-INTERP-01',
  'การแปลผลเชิงพรรณนาด้วยกฎและแม่แบบภาษา',
  'Deterministic rule-based descriptive interpretation with provenance-preserving templates',
  'rule_based_interpretation_templates_v1',
  'แปลงผลลัพธ์เชิงตัวเลขของโมดูลวิเคราะห์ยุทธศาสตร์ (โปรไฟล์รายอำเภอ เมทริกซ์โอกาส–ความเสี่ยง และตัวสำรวจความสัมพันธ์) ให้เป็นข้อความภาษาไทยที่อ่านเข้าใจง่าย โดยเลือกแม่แบบข้อความด้วยกฎเกณฑ์ที่กำหนดผลได้แน่นอนจากค่าที่ยืนยันแล้วเท่านั้น',
  'อินพุตคือค่าที่คำนวณจาก MC-PCTL-01, MC-MATRIX-01 และ MC-SPEAR-01 จาก observation ที่ quality_status = ''verified'' เท่านั้น · กฎเกณฑ์การเลือกข้อความ: ตำแหน่งเปรียบเทียบเทียบกับค่ากลาง 50 และค่ามัธยฐานจังหวัด, ความแรงของสหสัมพันธ์แบ่งที่ |rho| = 0.2 / 0.4 / 0.6 และแสดงผลเมื่อ n ≥ 16 อำเภอ · การเลือกข้อความเป็น deterministic ไม่มีการเรียกแบบจำลองภาษาขณะแสดงผล · ทุกข้อความแยกป้ายกำกับ ข้อเท็จจริงจากข้อมูล / ข้อสังเกตเชิงวิเคราะห์ / ข้อเสนอแนะจากระบบ AI',
  'เป็นการพรรณนาเชิงเปรียบเทียบภายในจังหวัด ไม่ใช่ข้อสรุปเชิงเหตุ–ผล และไม่ใช่คำสั่งเชิงนโยบายหรือการรับประกันผลลัพธ์ · ผลไวต่อข้อมูลที่ขาดหายและต่อกรณีที่ตัวตั้งกับตัวหารมาจากคนละช่วงเวลา · ค่าที่ไม่มีข้อมูลคงสถานะ “ไม่มีข้อมูล” เสมอ ไม่ถูกแทนด้วยศูนย์ · ถ้อยคำที่ระบบสร้างไม่ทดแทนการทบทวนโดยผู้เชี่ยวชาญรายสาขาและการตรวจสอบกับหน่วยงานต้นทาง · ไม่แสดงค่า p-value และไม่แสดงเปอร์เซ็นต์ความมั่นใจที่ไม่มีหลักฐานรองรับ',
  'https://www.gov.uk/government/publications/communicating-statistics-sound-bites-and-substance/communicating-statistics-sound-bites-and-substance',
  '1.0',
  true
)
ON CONFLICT (code) DO UPDATE SET
  name_th = EXCLUDED.name_th,
  academic_method = EXCLUDED.academic_method,
  algorithm_name = EXCLUDED.algorithm_name,
  purpose = EXCLUDED.purpose,
  assumptions = EXCLUDED.assumptions,
  limitations = EXCLUDED.limitations,
  reference_url = EXCLUDED.reference_url,
  version = EXCLUDED.version,
  is_public = EXCLUDED.is_public,
  updated_at = now();