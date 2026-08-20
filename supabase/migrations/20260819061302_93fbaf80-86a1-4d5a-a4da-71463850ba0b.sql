begin;

-- ปศุสัตว์ ปีข้อมูล 2567 (ปฏิเสธปี 2568 เพราะแถวอำเภอเมืองในไฟล์ต้นทางเป็นยอดรวมจังหวัด ยกเว้นคอลัมน์โค)
insert into public.indicator_observations (observation_key, indicator_id, district_id, period_start, period_end, as_of, value, claim_type, status_level, quality_status, source_id, retrieved_at, provenance)
select ind.code || '|2024|district-' || v.dc, i.id, d.id, '2024-01-01', '2024-12-31', '2024-12-31T17:00:00Z',
  case ind.code
    when 'buffalo-count' then v.buffalo
    when 'pig-count' then v.pig
    when 'goat-count' then v.goat
    when 'chicken-count' then v.chicken
    else v.duck end,
  'fact', 'unknown', 'verified', s.id, '2026-08-19T06:00:00Z',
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
from (values
 ('3001',2791,7495,3019,371149,118396),('3002',4736,19019,3529,699222,92841),('3003',1093,1035,1745,201022,15549),('3004',12386,11482,2816,573715,27599),
 ('3005',1795,1620,20,100021,3256),('3006',734,13425,915,173474,8483),('3007',2158,29194,2623,3556450,261090),('3008',2153,10528,18962,1804323,39779),
 ('3009',2364,39816,4256,677306,147944),('3010',2602,6544,4662,198880,19838),('3011',1250,5179,2312,469665,6043),('3012',7851,8274,887,193228,21417),
 ('3013',4281,3412,722,160668,9494),('3014',4901,26602,8717,4597689,67431),('3015',1198,3075,1017,174046,54893),('3016',2745,26538,1944,490278,20563),
 ('3017',3081,5078,963,870520,32837),('3018',1339,19890,5247,1623097,14522),('3019',335,4106,886,80178,52358),('3020',3073,8892,22283,2267486,39954),
 ('3021',693,106782,9233,1806989,53748),('3022',1676,56208,665,3520346,1193),('3023',3049,2807,761,87456,10586),('3024',3150,2296,143,156392,6685),
 ('3025',1657,1555,1981,205946,5681),('3026',608,269,5327,36416,1371),('3027',800,2069,39,44822,4784),('3028',1010,3623,4299,474979,6389),
 ('3029',1580,4294,317,232104,14994),('3030',2037,4304,236,85924,4858),('3031',3249,2437,334,71572,4127),('3032',311,4431,187,1389121,9616)
) as v(dc, buffalo, pig, goat, chicken, duck)
join public.districts d on d.official_code = v.dc
join public.sources s on s.code = 'nma-cattle-by-district-2566-2568'
join public.indicators ind on ind.code in ('buffalo-count','pig-count','goat-count','chicken-count','duck-count')
join public.indicators i on i.id = ind.id
on conflict (observation_key) do update set value = excluded.value, period_start = excluded.period_start, period_end = excluded.period_end, as_of = excluded.as_of, claim_type = excluded.claim_type, quality_status = 'verified', source_id = excluded.source_id, retrieved_at = excluded.retrieved_at, provenance = excluded.provenance;

-- ประชากรทะเบียนราษฎร เมษายน 2569 (รวมจากระดับตำบล 4 หลักแรกของรหัสตำบล)
insert into public.indicator_observations (observation_key, indicator_id, district_id, period_start, period_end, as_of, value, claim_type, status_level, quality_status, source_id, retrieved_at, provenance)
select ind.code || '|2026-04|district-' || v.dc, ind.id, d.id, '2026-04-01', '2026-04-30', '2026-04-30T17:00:00Z',
  case ind.code
    when 'registered-population-total' then v.total::numeric
    when 'population-age-0-14' then v.a0::numeric
    when 'population-age-15-59' then v.a15::numeric
    when 'population-age-60-plus' then v.a60::numeric
    when 'elderly-share-percent' then v.share
    else v.density end,
  'calculated', 'unknown', 'verified', s.id, '2026-08-19T06:00:00Z',
  jsonb_build_object(
    'geographic_level','district','province_code','30','coverage','32/32 districts',
    'academic_method','descriptive statistics: deterministic aggregation of official registry micro-tables',
    'algorithm_name', case when ind.code in ('elderly-share-percent','registered-population-density') then 'DIRECT_FORMULA' else 'GROUP_BY_DISTRICT' end,
    'formula', case ind.code
      when 'registered-population-total' then 'sum(ผลรวมประชากรทั้งหมด) over all tambon rows whose รหัสตำบล starts with the district code'
      when 'population-age-0-14' then 'sum(ชาย+หญิง single-year age columns 0..14) over all tambon rows of the district'
      when 'population-age-15-59' then 'sum(ชาย+หญิง single-year age columns 15..59) over all tambon rows of the district'
      when 'population-age-60-plus' then 'sum(ชาย+หญิง single-year age columns 60..100+) over all tambon rows of the district'
      when 'elderly-share-percent' then '100 * population aged 60+ / population with known age'
      else 'registered population (DOPA 04/2569) / district area in sq.km (indicator district-area-sqkm)' end,
    'raw_source_url','https://stat.bora.dopa.go.th/new_stat/file/69/3_6904.xls',
    'source_owner','กรมการปกครอง สำนักบริหารการทะเบียน',
    'source_period','เมษายน 2569','source_dataset_year_be',2569,'source_dataset_year_ce',2026,
    'validation','ผลรวมทุกตำบลของจังหวัดรหัส 30 เท่ากับ 2,609,638 คน ตรงกับยอดจังหวัดในไฟล์ทางการเดือนเดียวกัน',
    'uncertainty', case when ind.code = 'registered-population-total' then 'เป็นประชากรตามทะเบียนบ้าน อาจต่างจากประชากรที่อาศัยอยู่จริง'
      when ind.code = 'registered-population-density' then 'พื้นที่อำเภอมาจากตัวชี้วัด district-area-sqkm ที่นำเข้าไว้แล้ว'
      else 'ไม่รวมผู้ที่ไฟล์ต้นทางไม่ระบุอายุ (ทะเบียนบ้านกลาง ผู้มิใช่สัญชาติไทย และผู้อยู่ระหว่างย้าย) รวมทั้งจังหวัด 11,185 คน หรือประมาณ 0.43%' end,
    'limitations','เป็นข้อมูลทะเบียนราษฎร ไม่ใช่ประชากรที่อาศัยอยู่จริงหรือประชากรแฝง',
    'schema_version','district-indicator-v1',
    'district_official_code', v.dc)
from (values
 ('3001',469481,62571,303012,100498,21.56,621.34),('3002',95086,13134,60160,21320,22.53,52.34),('3003',69396,10547,45802,12750,18.45,57.82),
 ('3004',77651,10131,49306,18041,23.29,170.76),('3005',20226,2671,12818,4685,23.22,92.41),('3006',70746,9860,45714,14922,21.17,141.02),
 ('3007',84216,11492,53376,18830,22.50,167.12),('3008',127241,17529,80217,29309,23.07,89.10),('3009',69345,8933,43486,16803,24.27,127.94),
 ('3010',122431,16093,76889,29096,23.83,180.85),('3011',42210,5460,26300,10352,24.58,141.75),('3012',78941,10203,50355,18123,23.03,258.80),
 ('3013',75431,9797,48847,16679,22.14,125.58),('3014',114365,14501,70763,28853,25.28,83.22),('3015',125016,15650,79953,29107,23.34,139.39),
 ('3016',75037,10280,48879,15759,21.03,151.54),('3017',81047,10946,51993,17944,22.19,149.93),('3018',85083,11706,53395,19689,23.22,108.68),
 ('3019',30575,4231,19436,6854,22.46,150.17),('3020',123031,17400,77151,27724,22.67,98.66),('3021',198984,27780,127000,42439,21.52,109.02),
 ('3022',60324,8738,39327,12132,20.15,102.17),('3023',35633,4875,22610,8053,22.66,332.22),('3024',24487,3235,15525,5634,23.10,126.61),
 ('3025',46151,6780,29405,9773,21.27,40.84),('3026',25300,3738,16419,5055,20.05,70.78),('3027',27154,3467,17292,6339,23.39,106.27),
 ('3028',40502,5578,25751,9082,22.47,112.66),('3029',32156,4558,20900,6647,20.70,104.25),('3030',23336,2797,14838,5643,24.24,218.31),
 ('3031',23063,2864,14785,5232,22.87,141.64),('3032',35993,4607,22767,8462,23.61,141.65)
) as v(dc, total, a0, a15, a60, share, density)
join public.districts d on d.official_code = v.dc
join public.sources s on s.code = 'DOPA-POP-TAMBON-2569-04'
join public.indicators ind on ind.code in ('registered-population-total','population-age-0-14','population-age-15-59','population-age-60-plus','elderly-share-percent','registered-population-density')
on conflict (observation_key) do update set value = excluded.value, period_start = excluded.period_start, period_end = excluded.period_end, as_of = excluded.as_of, claim_type = excluded.claim_type, quality_status = 'verified', source_id = excluded.source_id, retrieved_at = excluded.retrieved_at, provenance = excluded.provenance;

commit;