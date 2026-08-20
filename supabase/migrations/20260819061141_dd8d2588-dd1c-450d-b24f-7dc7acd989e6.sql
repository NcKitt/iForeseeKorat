begin;

insert into public.sources (code, name, owner, url, reliability, is_primary, is_demo, source_type, published_at, retrieved_at, last_verified_at)
values ('DOPA-POP-TAMBON-2569-04', 'สถิติประชากรทางการทะเบียนราษฎร ระดับตำบล เดือนเมษายน 2569', 'กรมการปกครอง สำนักบริหารการทะเบียน', 'https://stat.bora.dopa.go.th/new_stat/file/69/3_6904.xls', 'สูง — ระบบทะเบียนราษฎรของหน่วยงานเจ้าของข้อมูล', true, false, 'ไฟล์สถิติทางการระดับตำบล', '2026-04-30T17:00:00Z', '2026-08-19T06:00:00Z', '2026-08-19T06:00:00Z')
on conflict (code) do update set name = excluded.name, owner = excluded.owner, url = excluded.url, reliability = excluded.reliability, is_primary = true, is_demo = false, source_type = excluded.source_type, published_at = excluded.published_at, retrieved_at = excluded.retrieved_at, last_verified_at = excluded.last_verified_at;

insert into public.indicators (code, name_th, short_name_th, description_th, sector_slug, unit, value_type, aggregation_method, polarity, normalization_basis, preferred_visual, source_owner, source_url, is_active)
values
 ('buffalo-count','จำนวนกระบือ','กระบือ','จำนวนกระบือรายอำเภอ ปีข้อมูล 2567 จากสำนักงานปศุสัตว์จังหวัดนครราชสีมา','agriculture','ตัว','count','sum','neutral','จำนวนตัวต่ออำเภอ ยังไม่ปรับด้วยพื้นที่หรือจำนวนฟาร์ม','map','สำนักงานปศุสัตว์จังหวัดนครราชสีมา','https://nakhonratchasima.gdcatalog.go.th/dataset/0a8da36d-355a-4f8c-acb1-b531585d9e81',true),
 ('pig-count','จำนวนสุกร','สุกร','จำนวนสุกรรายอำเภอ ปีข้อมูล 2567 จากสำนักงานปศุสัตว์จังหวัดนครราชสีมา','agriculture','ตัว','count','sum','neutral','จำนวนตัวต่ออำเภอ ยังไม่ปรับด้วยพื้นที่หรือจำนวนฟาร์ม','map','สำนักงานปศุสัตว์จังหวัดนครราชสีมา','https://nakhonratchasima.gdcatalog.go.th/dataset/0a8da36d-355a-4f8c-acb1-b531585d9e81',true),
 ('goat-count','จำนวนแพะ','แพะ','จำนวนแพะรายอำเภอ ปีข้อมูล 2567 จากสำนักงานปศุสัตว์จังหวัดนครราชสีมา','agriculture','ตัว','count','sum','neutral','จำนวนตัวต่ออำเภอ ยังไม่ปรับด้วยพื้นที่หรือจำนวนฟาร์ม','map','สำนักงานปศุสัตว์จังหวัดนครราชสีมา','https://nakhonratchasima.gdcatalog.go.th/dataset/0a8da36d-355a-4f8c-acb1-b531585d9e81',true),
 ('chicken-count','จำนวนไก่','ไก่','จำนวนไก่รายอำเภอ ปีข้อมูล 2567 จากสำนักงานปศุสัตว์จังหวัดนครราชสีมา','agriculture','ตัว','count','sum','neutral','จำนวนตัวต่ออำเภอ ยังไม่ปรับด้วยพื้นที่หรือจำนวนฟาร์ม','map','สำนักงานปศุสัตว์จังหวัดนครราชสีมา','https://nakhonratchasima.gdcatalog.go.th/dataset/0a8da36d-355a-4f8c-acb1-b531585d9e81',true),
 ('duck-count','จำนวนเป็ด','เป็ด','จำนวนเป็ดรายอำเภอ ปีข้อมูล 2567 จากสำนักงานปศุสัตว์จังหวัดนครราชสีมา','agriculture','ตัว','count','sum','neutral','จำนวนตัวต่ออำเภอ ยังไม่ปรับด้วยพื้นที่หรือจำนวนฟาร์ม','map','สำนักงานปศุสัตว์จังหวัดนครราชสีมา','https://nakhonratchasima.gdcatalog.go.th/dataset/0a8da36d-355a-4f8c-acb1-b531585d9e81',true),
 ('registered-population-total','ประชากรตามทะเบียนราษฎร','ประชากรทะเบียน','ประชากรตามทะเบียนราษฎรรายอำเภอ ณ เดือนเมษายน 2569 รวมจากระดับตำบลของกรมการปกครอง','health-society','คน','count','sum','neutral','จำนวนคนตามทะเบียนบ้าน ไม่ใช่ประชากรที่อาศัยอยู่จริง','map','กรมการปกครอง สำนักบริหารการทะเบียน','https://stat.bora.dopa.go.th/new_stat/webPage/statByYear.php',true),
 ('population-age-0-14','ประชากรวัยเด็ก อายุ 0–14 ปี','เด็ก 0–14 ปี','ประชากรทะเบียนอายุ 0–14 ปี รายอำเภอ ณ เดือนเมษายน 2569','health-society','คน','count','sum','neutral','จำนวนคนตามทะเบียนบ้าน','map','กรมการปกครอง สำนักบริหารการทะเบียน','https://stat.bora.dopa.go.th/new_stat/webPage/statByYear.php',true),
 ('population-age-15-59','ประชากรวัยแรงงาน อายุ 15–59 ปี','วัยแรงงาน 15–59 ปี','ประชากรทะเบียนอายุ 15–59 ปี รายอำเภอ ณ เดือนเมษายน 2569','health-society','คน','count','sum','neutral','จำนวนคนตามทะเบียนบ้าน','map','กรมการปกครอง สำนักบริหารการทะเบียน','https://stat.bora.dopa.go.th/new_stat/webPage/statByYear.php',true),
 ('population-age-60-plus','ประชากรผู้สูงอายุ 60 ปีขึ้นไป','ผู้สูงอายุ 60 ปีขึ้นไป','ประชากรทะเบียนอายุ 60 ปีขึ้นไป รายอำเภอ ณ เดือนเมษายน 2569','health-society','คน','count','sum','neutral','จำนวนคนตามทะเบียนบ้าน','map','กรมการปกครอง สำนักบริหารการทะเบียน','https://stat.bora.dopa.go.th/new_stat/webPage/statByYear.php',true),
 ('elderly-share-percent','สัดส่วนผู้สูงอายุ 60 ปีขึ้นไป','สัดส่วนผู้สูงอายุ','สัดส่วนผู้สูงอายุต่อประชากรทะเบียนที่ทราบอายุ รายอำเภอ ณ เดือนเมษายน 2569','health-society','%','percent','weighted','neutral','ร้อยละของประชากรทะเบียนที่ทราบอายุ','map','กรมการปกครอง สำนักบริหารการทะเบียน','https://stat.bora.dopa.go.th/new_stat/webPage/statByYear.php',true),
 ('registered-population-density','ความหนาแน่นประชากรทะเบียน','ความหนาแน่นประชากร','ความหนาแน่นประชากรทะเบียนต่อพื้นที่อำเภอ ณ เดือนเมษายน 2569','health-society','คน/ตร.กม.','ratio','weighted','neutral','ประชากรทะเบียนหารด้วยพื้นที่อำเภอเป็นตารางกิโลเมตร','map','กรมการปกครอง สำนักบริหารการทะเบียน','https://stat.bora.dopa.go.th/new_stat/webPage/statByYear.php',true)
on conflict (code) do update set name_th = excluded.name_th, short_name_th = excluded.short_name_th, description_th = excluded.description_th, sector_slug = excluded.sector_slug, unit = excluded.unit, value_type = excluded.value_type, aggregation_method = excluded.aggregation_method, polarity = excluded.polarity, normalization_basis = excluded.normalization_basis, preferred_visual = excluded.preferred_visual, source_owner = excluded.source_owner, source_url = excluded.source_url, is_active = true;

-- ปศุสัตว์ ปีข้อมูล 2567 (ปี 2568 ถูกปฏิเสธเพราะแถวอำเภอเมืองในไฟล์ต้นทางเป็นยอดรวมจังหวัด ยกเว้นคอลัมน์โค)
insert into public.indicator_observations (observation_key, indicator_id, district_id, period_start, period_end, as_of, value, claim_type, status_level, quality_status, source_id, retrieved_at, provenance)
select 'buffalo-count|2024|district-' || v.dc, i.id, d.id, '2024-01-01', '2024-12-31', '2024-12-31T17:00:00Z', v.val, 'fact', 'unknown', 'verified', s.id, '2026-08-19T06:00:00Z',
  jsonb_build_object(
    'geographic_level','district','province_code','30','coverage','32/32 districts',
    'academic_method','descriptive statistics: direct record from official registry dataset',
    'algorithm_name','DIRECT_LOOKUP',
    'raw_source_url','https://nakhonratchasima.gdcatalog.go.th/dataset/0a8da36d-355a-4f8c-acb1-b531585d9e81',
    'source_owner','สำนักงานปศุสัตว์จังหวัดนครราชสีมา',
    'source_dataset_year_be',2567,'source_dataset_year_ce',2024,
    'uncertainty','ขึ้นกับความครบถ้วนและวันตัดยอดของทะเบียนเกษตรกรผู้เลี้ยงสัตว์ ซึ่งไฟล์ต้นทางไม่ระบุ',
    'limitations','เป็นจำนวนตัวจากทะเบียน ไม่ใช่จำนวนฟาร์ม มูลค่าผลผลิต หรือรายได้ และปีข้อมูล 2568 ถูกปฏิเสธเพราะแถวอำเภอเมืองเป็นยอดรวมจังหวัด',
    'schema_version','district-indicator-v1',
    'district_official_code', v.dc)
from (values ('3001',2791),('3002',4736),('3003',1093),('3004',12386),('3005',1795),('3006',734),('3007',2158),('3008',2153),('3009',2364),('3010',2602),('3011',1250),('3012',7851),('3013',4281),('3014',4901),('3015',1198),('3016',2745),('3017',3081),('3018',1339),('3019',335),('3020',3073),('3021',693),('3022',1676),('3023',3049),('3024',3150),('3025',1657),('3026',608),('3027',800),('3028',1010),('3029',1580),('3030',2037),('3031',3249),('3032',311)) as v(dc, val)
join public.districts d on d.official_code = v.dc
join public.indicators i on i.code = 'buffalo-count'
join public.sources s on s.code = 'DLD-KORAT-LIVESTOCK'
on conflict (observation_key) do update set value = excluded.value, period_start = excluded.period_start, period_end = excluded.period_end, as_of = excluded.as_of, claim_type = excluded.claim_type, quality_status = 'verified', source_id = excluded.source_id, retrieved_at = excluded.retrieved_at, provenance = excluded.provenance;

commit;