#!/usr/bin/env python3
"""
One-time / re-sync migration of REFERENCE data from the old Supabase project into
self-hosted MySQL (iforesee_korat). Codex only ingests *news*, so districts /
indicators / analysis_methods / indicator_observations (+ their reference-data
sources) must be seeded from Supabase for /app/forecast and /app/sectors to work.

Usage:
    python db/migrate_refdata.py refdata.sql          # generate the SQL
    mysql -u admin -p --default-character-set=utf8mb4 < refdata.sql   # load it

Behaviour:
  - districts, indicators, analysis_methods, indicator_observations are
    DELETEd + reinserted (idempotent).
  - The 11 reference-data sources referenced by observations are upserted via
    INSERT ... ON DUPLICATE KEY UPDATE (is_demo=0) so the Codex news sources are
    NOT wiped; observation.source_id is restored, report_id stays NULL (Supabase
    has none).
  - SQL string escaping uses backslash-escapes with sql_mode='' for the load.
    (Gotcha: in Python source "\\'" is backslash+quote; "\'" alone is a no-op.)
KEY below is a Supabase *publishable* (read-only) key, safe to commit.
"""
import json, urllib.request, sys
KEY="sb_publishable_w84fJ-oxTNqF-F1_wmY5Sw_NETM6TM5"
BASE="https://pchjwluqqpzskmgluiak.supabase.co/rest/v1"

def fetch(table):
    rows=[]; off=0
    while True:
        url=f"{BASE}/{table}?select=*&limit=1000&offset={off}"
        req=urllib.request.Request(url, headers={"apikey":KEY,"Accept":"application/json"})
        with urllib.request.urlopen(req, timeout=60) as r:
            batch=json.loads(r.read().decode("utf-8"))
        rows+=batch
        if len(batch)<1000: break
        off+=1000
    return rows

def esc(v):
    if v is None: return "NULL"
    if isinstance(v,bool): return "1" if v else "0"
    if isinstance(v,(int,float)): return str(v)
    if isinstance(v,(dict,list)):
        s=json.dumps(v,ensure_ascii=False)
        return "CAST('"+s.replace("\\","\\\\").replace("'","\\'")+"' AS JSON)"
    s=str(v)
    return "'"+s.replace("\\","\\\\").replace("'","\\'")+"'"

def dt(v):
    # ISO -> MySQL DATETIME 'YYYY-MM-DD HH:MM:SS'
    if v is None: return "NULL"
    s=str(v).replace("T"," ")
    return "'"+s[:19]+"'"

def insert(table, cols, rows, transform):
    out=[]
    for r in rows:
        vals=transform(r)
        out.append(f"INSERT INTO {table} ({','.join(cols)}) VALUES ({','.join(vals)});")
    return out

lines=["SET SESSION sql_mode='';","SET FOREIGN_KEY_CHECKS=0;","USE iforesee_korat;",
       "DELETE FROM indicator_observations;","DELETE FROM indicators;","DELETE FROM districts;","DELETE FROM analysis_methods;"]

# districts
d=fetch("districts")
cols=["id","slug","official_code","name_th","name_en","sort_order","province_code","boundary_geojson","centroid_geojson","boundary_status","boundary_source_url","boundary_source_owner","boundary_verified_at","is_active","created_at","updated_at"]
lines+=insert("districts",cols,d,lambda r:[esc(r.get("id")),esc(r.get("slug")),esc(r.get("official_code")),esc(r.get("name_th")),esc(r.get("name_en")),esc(r.get("sort_order") or 0),esc(r.get("province_code") or "30"),esc(r.get("boundary_geojson")),esc(r.get("centroid_geojson")),esc(r.get("boundary_status") or "pending"),esc(r.get("boundary_source_url")),esc(r.get("boundary_source_owner")),dt(r.get("boundary_verified_at")),esc(r.get("is_active",True)),dt(r.get("created_at")),dt(r.get("updated_at"))])

# indicators
ind=fetch("indicators")
cols=["id","code","name_th","short_name_th","description_th","sector_slug","unit","value_type","aggregation_method","polarity","normalization_basis","preferred_visual","threshold_spec","source_owner","source_url","is_active","created_at","updated_at"]
lines+=insert("indicators",cols,ind,lambda r:[esc(r.get("id")),esc(r.get("code")),esc(r.get("name_th")),esc(r.get("short_name_th")),esc(r.get("description_th")),esc(r.get("sector_slug")),esc(r.get("unit") or ""),esc(r.get("value_type") or "absolute"),esc(r.get("aggregation_method") or "sum"),esc(r.get("polarity") or "neutral"),esc(r.get("normalization_basis")),esc(r.get("preferred_visual") or "kpi"),esc(r.get("threshold_spec") or {}),esc(r.get("source_owner")),esc(r.get("source_url")),esc(r.get("is_active",True)),dt(r.get("created_at")),dt(r.get("updated_at"))])

# analysis_methods
am=fetch("analysis_methods")
cols=["id","code","name_th","academic_method","algorithm_name","purpose","assumptions","limitations","reference_url","version","is_public","created_at","updated_at"]
lines+=insert("analysis_methods",cols,am,lambda r:[esc(r.get("id")),esc(r.get("code")),esc(r.get("name_th")),esc(r.get("academic_method")),esc(r.get("algorithm_name")),esc(r.get("purpose")),esc(r.get("assumptions")),esc(r.get("limitations")),esc(r.get("reference_url")),esc(r.get("version") or "1.0"),esc(r.get("is_public",True)),dt(r.get("created_at")),dt(r.get("updated_at"))])

# indicator_observations (fetched early so we know which sources are referenced)
obs=fetch("indicator_observations")
ref_src_ids={o.get("source_id") for o in obs if o.get("source_id")}

# sources: migrate ONLY the reference-data sources referenced by observations.
# Keep the 29 Codex news sources untouched -> INSERT ... ON DUPLICATE KEY UPDATE (no DELETE).
allsrc=fetch("sources")
src=[s for s in allsrc if s.get("id") in ref_src_ids]
scols=["id","code","name","owner","url","reliability","is_primary","is_demo","source_type","published_at","retrieved_at","access_note","licence_note","last_verified_at","created_at"]
def src_vals(r):
    return [esc(r.get("id")),esc(r.get("code")),esc(r.get("name")),esc(r.get("owner")),esc(r.get("url")),esc(r.get("reliability")),esc(r.get("is_primary",False)),"0",esc(r.get("source_type")),dt(r.get("published_at")),dt(r.get("retrieved_at")),esc(r.get("access_note")),esc(r.get("licence_note")),dt(r.get("last_verified_at")),dt(r.get("created_at"))]
for r in src:
    vals=src_vals(r)
    upd=",".join(f"{c}=VALUES({c})" for c in scols if c!="id")
    lines.append(f"INSERT INTO sources ({','.join(scols)}) VALUES ({','.join(vals)}) ON DUPLICATE KEY UPDATE {upd};")

# indicator_observations (restore source_id now that sources exist; report_id stays NULL - none in Supabase)
cols=["id","observation_key","indicator_id","district_id","period_start","period_end","as_of","value","comparison_value","target_value","lower_bound","upper_bound","claim_type","status_level","source_id","report_id","quality_status","quality_note","retrieved_at","provenance","created_at","updated_at"]
def obs_t(r):
    qs=r.get("quality_status") or "staging"
    if qs=="verified" and r.get("value") is None: qs="staging"
    return [esc(r.get("id")),esc(r.get("observation_key")),esc(r.get("indicator_id")),esc(r.get("district_id")),esc(r.get("period_start")),esc(r.get("period_end")),dt(r.get("as_of")),esc(r.get("value")),esc(r.get("comparison_value")),esc(r.get("target_value")),esc(r.get("lower_bound")),esc(r.get("upper_bound")),esc(r.get("claim_type") or "fact"),esc(r.get("status_level") or "steady"),esc(r.get("source_id")),"NULL",esc(qs),esc(r.get("quality_note")),dt(r.get("retrieved_at")),esc(r.get("provenance") or {}),dt(r.get("created_at")),dt(r.get("updated_at"))]
lines+=insert("indicator_observations",cols,obs,obs_t)

lines.append("SET FOREIGN_KEY_CHECKS=1;")
open(sys.argv[1],"w",encoding="utf-8").write("\n".join(lines))
print(f"districts={len(d)} indicators={len(ind)} methods={len(am)} sources={len(src)} observations={len(obs)} -> {sys.argv[1]}")
