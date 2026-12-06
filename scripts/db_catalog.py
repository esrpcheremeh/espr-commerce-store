#!/usr/bin/env python3
"""Extract a schema catalog (public + private) as JSON, or compare two catalogs.

Usage:
  db_catalog.py extract --psql "<libpq connection string>" OUT.json
  db_catalog.py extract --supabase-ref <project-ref> OUT.json   # read-only Management API
  db_catalog.py compare EXPECTED.json ACTUAL.json [--ignore-maintain]

`--supabase-ref` uses the read-only SQL endpoint of the Supabase Management API and reads the
token from SUPABASE_ACCESS_TOKEN. In Claude cloud sessions on the ESPR environment the network
proxy injects the token, so the variable may hold the placeholder `proxy-injected`.
No data rows are read; only catalog metadata.
"""
import json
import os
import subprocess
import sys
import urllib.request

S = "('public','private')"
QUERIES = {
    "schemas": "select nspname, pg_get_userbyid(nspowner) owner, nspacl::text acl from pg_namespace where nspname in ('public','private')",
    "sequences": f"""select n.nspname, c.relname, s.seqtypid::regtype::text typ, s.seqstart, s.seqincrement, s.seqmin, s.seqmax, s.seqcache, s.seqcycle, c.relacl::text acl,
  (select d.refobjid::regclass::text||'.'||a.attname from pg_depend d join pg_attribute a on a.attrelid=d.refobjid and a.attnum=d.refobjsubid where d.objid=c.oid and d.deptype in ('a','i')) owned_by,
  (select d.deptype from pg_depend d where d.objid=c.oid and d.deptype in ('a','i') limit 1) deptype
  from pg_class c join pg_namespace n on n.oid=c.relnamespace join pg_sequence s on s.seqrelid=c.oid where n.nspname in {S}""",
    "tables": f"""select n.nspname, c.relname, c.relrowsecurity rls, c.relforcerowsecurity frls, c.relacl::text acl, pg_get_userbyid(c.relowner) owner,
  obj_description(c.oid,'pg_class') cmt from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname in {S} and c.relkind in ('r','p') order by 2""",
    "columns": f"""select c.relname, a.attnum, a.attname, format_type(a.atttypid,a.atttypmod) typ, a.attnotnull nn, a.attidentity ident, a.attgenerated gen,
  pg_get_expr(d.adbin,d.adrelid) def, a.attacl::text acl, col_description(c.oid,a.attnum) cmt
  from pg_attribute a join pg_class c on c.oid=a.attrelid join pg_namespace n on n.oid=c.relnamespace left join pg_attrdef d on d.adrelid=a.attrelid and d.adnum=a.attnum
  where n.nspname in {S} and c.relkind in ('r','p','v') and a.attnum>0 and not a.attisdropped order by 1,2""",
    "constraints": f"""select conrelid::regclass::text tbl, conname, contype, pg_get_constraintdef(oid) def from pg_constraint
  where connamespace in (select oid from pg_namespace where nspname in {S}) and contype in ('p','u','c','f','x') and conrelid<>0 order by tbl, contype, conname""",
    "indexes": f"""select i.indrelid::regclass::text tbl, ic.relname, pg_get_indexdef(i.indexrelid) def from pg_index i join pg_class ic on ic.oid=i.indexrelid join pg_namespace n on n.oid=ic.relnamespace
  where n.nspname in {S} and not exists (select 1 from pg_constraint k where k.conindid=i.indexrelid and k.contype in ('p','u','x')) order by 1,2""",
    "views": f"""select n.nspname, c.relname, c.reloptions::text opts, c.relacl::text acl, pg_get_viewdef(c.oid) def,
  array(select distinct dc.relname from pg_rewrite r join pg_depend d on d.objid=r.oid join pg_class dc on dc.oid=d.refobjid where r.ev_class=c.oid and dc.relkind='v' and dc.oid<>c.oid)::text deps
  from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname in {S} and c.relkind='v' order by 2""",
    "functions": f"""select n.nspname, p.proname, pg_get_function_identity_arguments(p.oid) args, pg_get_functiondef(p.oid) def, p.proacl::text acl, pg_get_userbyid(p.proowner) owner
  from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname in {S} order by 1,2""",
    "triggers": """select tgrelid::regclass::text tbl, tgname, pg_get_triggerdef(t.oid) def from pg_trigger t join pg_proc p on p.oid=t.tgfoid join pg_namespace n on n.oid=p.pronamespace
  where not tgisinternal and n.nspname in ('public','private')""",
    "event_triggers": "select evtname, evtevent, evtfoid::regproc::text fn, evttags::text tags, evtenabled from pg_event_trigger where evtname='ensure_rls'",
    "policies": f"""select n.nspname, c.relname, p.polname, p.polcmd, p.polpermissive, array(select case when r=0 then 'public' else pg_get_userbyid(r) end from unnest(p.polroles) r)::text roles,
  pg_get_expr(p.polqual,p.polrelid) qual, pg_get_expr(p.polwithcheck,p.polrelid) chk from pg_policy p join pg_class c on c.oid=p.polrelid join pg_namespace n on n.oid=c.relnamespace where n.nspname in {S} order by 2,3""",
}


def run_psql(dsn, sql):
    r = subprocess.run(["psql", "-X", "-At", dsn, "-c", "select coalesce(json_agg(t),'[]'::json) from (" + sql + ") t"],
                       capture_output=True, text=True)
    if r.returncode:
        sys.exit(r.stderr)
    return json.loads(r.stdout)


def run_api(ref, sql):
    token = os.environ.get("SUPABASE_ACCESS_TOKEN", "proxy-injected")
    req = urllib.request.Request(
        f"https://api.supabase.com/v1/projects/{ref}/database/query/read-only",
        data=json.dumps({"query": sql}).encode(), method="POST",
        headers={"Content-Type": "application/json", "Authorization": f"Bearer {token}"})
    with urllib.request.urlopen(req) as resp:
        d = json.load(resp)
    if isinstance(d, dict):
        sys.exit(f"query failed: {d}")
    return d


def extract(mode, target, out):
    run = run_psql if mode == "--psql" else run_api
    data = {k: run(target, q) for k, q in QUERIES.items()}
    with open(out, "w") as f:
        json.dump(data, f, indent=1, sort_keys=True)
    print("extracted:", ", ".join(f"{k}={len(v)}" for k, v in data.items()))


def norm(rows, ignore_maintain):
    out = []
    for r in rows:
        r = dict(r)
        if "seqmax" in r:
            r["seqmax"] = str(r["seqmax"])
        if r.get("acl"):
            items = r["acl"].strip("{}").split(",")
            if ignore_maintain:
                items = [i.split("=")[0] + "=" + i.split("=", 1)[1].replace("m", "") if "=" in i else i for i in items]
            r["acl"] = ",".join(sorted(items))
        out.append(json.dumps(r, sort_keys=True))
    return sorted(out)


def compare(expected, actual, ignore_maintain):
    e, a = json.load(open(expected)), json.load(open(actual))
    total = 0
    for k in QUERIES:
        x, y = norm(e.get(k, []), ignore_maintain), norm(a.get(k, []), ignore_maintain)
        missing, extra = [i for i in x if i not in y], [i for i in y if i not in x]
        total += len(missing) + len(extra)
        print(f"{k:15} expected={len(x):3} actual={len(y):3} differences={len(missing) + len(extra)}")
        for i in missing[:5]:
            print("  missing:", i[:400])
        for i in extra[:5]:
            print("  extra:  ", i[:400])
    print("TOTAL DIFFERENCES:", total)
    return total


if __name__ == "__main__":
    args = sys.argv[1:]
    if len(args) == 4 and args[0] == "extract" and args[1] in ("--psql", "--supabase-ref"):
        extract(args[1], args[2], args[3])
    elif len(args) >= 3 and args[0] == "compare":
        sys.exit(1 if compare(args[1], args[2], "--ignore-maintain" in args) else 0)
    else:
        sys.exit(__doc__)
