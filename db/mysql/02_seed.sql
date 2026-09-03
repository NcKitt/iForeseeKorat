-- ============================================================================
-- iForesee KORAT — MySQL seed (reference data required before ingestion)
-- Safe to re-run (INSERT ... ON DUPLICATE KEY UPDATE).
-- ============================================================================
USE iforesee_korat;

-- Subscription tiers (referenced by reports.min_tier / report_assets.min_tier)
INSERT INTO subscription_tiers (id, name, `rank`, description) VALUES
  ('pulse','Pulse',1,'สมาชิกฟรี: สัญญาณสำคัญ 3 อันดับและตัวชี้วัดที่คัดเลือก'),
  ('insight','Insight',2,'ครบทุกสาขา การเปรียบเทียบ ผลกระทบ และการเฝ้าระวัง 7–30 วัน'),
  ('strategy','Strategy',3,'ทุกสิทธิ์ของ Insight พร้อมแนวโน้ม 7/30/90 วัน ฉากทัศน์ และข้อเสนอเชิงกลยุทธ์')
ON DUPLICATE KEY UPDATE name=VALUES(name), `rank`=VALUES(`rank`), description=VALUES(description);

-- 14 provincial sectors (referenced by reports.sector_slug)
INSERT INTO sectors (slug, name, sort_order) VALUES
  ('macro-economy','เศรษฐกิจมหภาคและกำลังซื้อ',1),
  ('agriculture','เกษตร ปศุสัตว์ และแปรรูปเกษตร',2),
  ('industry','อุตสาหกรรมและการผลิต',3),
  ('trade-sme','ค้าส่ง ค้าปลีก SMEs และวิสาหกิจชุมชน',4),
  ('tourism','ท่องเที่ยว กีฬา และอีเวนต์',5),
  ('logistics','คมนาคม โลจิสติกส์ และโครงสร้างพื้นฐาน',6),
  ('property','อสังหาริมทรัพย์และก่อสร้าง',7),
  ('employment','การจ้างงาน รายได้ และทักษะ',8),
  ('education','การศึกษา Learning City และทุนมนุษย์',9),
  ('health-society','สุขภาพ สังคม และคุณภาพชีวิต',10),
  ('environment','สิ่งแวดล้อม น้ำ ภัยพิบัติ และเศรษฐกิจหมุนเวียน',11),
  ('public-budget','งบประมาณภาครัฐ การลงทุน และโครงการ',12),
  ('sentiment','ความเชื่อมั่นภาคธุรกิจและประชาชน',13),
  ('national-transmission','การส่งผ่านระดับประเทศและภูมิภาคสู่โคราช',14)
ON DUPLICATE KEY UPDATE name=VALUES(name), sort_order=VALUES(sort_order);

-- App settings: keep Open Pilot semantics (informational; access rules live in the API)
INSERT INTO app_settings (`key`, value) VALUES
  ('open_pilot', CAST('true' AS JSON))
ON DUPLICATE KEY UPDATE value=VALUES(value);
