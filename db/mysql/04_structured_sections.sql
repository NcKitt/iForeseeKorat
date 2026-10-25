-- 04: ส่วนเนื้อหาแบบมีโครงสร้าง (ไม่บังคับ) ให้หน้าเรื่องเต็มแสดงเป็นรายการได้
--   checklist_title : หัวข้อรายการตรวจ เช่น "เข้าเกณฑ์ไหม?" หรือ "ตัวเลขสำคัญ"
--   checklist       : JSON array ของข้อความ แต่ละข้อคือเงื่อนไข/ข้อเท็จจริงหนึ่งข้อ
--   next_steps      : JSON array ของขั้นตอนที่ผู้อ่านควรทำต่อ เรียงตามลำดับ
-- เรื่องเก่าที่ไม่มีค่าเหล่านี้ยังแสดงเป็นย่อหน้าเดิม (body_evidence / body_next)
ALTER TABLE report_versions
  ADD COLUMN checklist_title VARCHAR(160) NULL AFTER body_next,
  ADD COLUMN checklist JSON NULL AFTER checklist_title,
  ADD COLUMN next_steps JSON NULL AFTER checklist;
