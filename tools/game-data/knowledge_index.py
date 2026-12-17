"""MI-1 local derived SQLite index. No scoring, no publication, no inventory."""
import argparse
from collections import Counter, defaultdict, deque
from contextlib import contextmanager, closing
import json
from pathlib import Path
import os
import shutil
import sqlite3
import struct
import sys
import tempfile
import time

from snapshot_context import (ROOT, FULL, inspect_cache, require, check_form, json_bytes,
                              read_json, canonical_hash, sha_bytes, file_hash, MissingArtifacts, IntegrityError)
from normalize_curves import path_key

SCHEMA = Path(__file__).parent/'schema/001-knowledge.sql'
PILOT = {'weapon:10mm-pistol':('00004822','10mm',45),
         'weapon:handmade-rifle':('00113854','DLC04_HandMadeGun',45)}


def compact(v): return json_bytes(v).decode().rstrip('\n')
def form(b, off=0): return f'{struct.unpack_from("<I",b,off)[0]:08X}'
def fields(r, tag): return [(i,bytes.fromhex(f['hex'])) for i,f in enumerate(r['fields']) if f['tag']==tag]


def native_projection(r, *, mod_decoder=None, template_decoder=None):
    """Typed edges only; no byte scanning, guessed CTDA operands or runtime claims.
    Decoders are the existing pinned implementation. Injection is for synthetic unit tests.
    """
    t=r['type']; edges=[]; gaps=[]; ops=[]; slots=[]
    def add(path, relation, target_type, fid):
        if check_form(fid): edges.append((path,relation,target_type,fid))
    def gap(path, reason): gaps.append((path,reason))
    def array(tag, target, relation, repeat=False):
        fs=fields(r,tag)
        if (not repeat and len(fs)>1) or any(len(b)%4 for _,b in fs):
            gap(tag,'unsupported_array_layout');return []
        result=[]
        for i,b in fs:
            for off in range(0,len(b),4):
                fid=form(b,off);add(f'{tag}[{i}]+{off}',relation,target,fid);result.append(fid)
        return result
    def single(tag,target,relation):
        fs=fields(r,tag)
        if len(fs)>1 or any(len(b)!=4 for _,b in fs): gap(tag,'unsupported_single_link');return
        for i,b in fs: add(f'{tag}[{i}]',relation,target,form(b))
    if t=='WEAP':
        array('KWDA','KYWD','keyword'); array('APPR','KYWD','root_slot');single('CVT0','CURV','damage_curve')
        for i,b in fields(r,'DAMA'):
            if len(b)%12 or not b: gap('DAMA','unsupported_damage_array');continue
            for off in range(0,len(b),12):
                add(f'DAMA[{i}]+{off}','damage_type','DMGT',form(b,off));add(f'DAMA[{i}]+{off+8}','damage_curve','CURV',form(b,off+8))
        for tag,size,target,rel in [('DNAM',170,'AMMO','ammo'),('RGW3',53,'PROJ','projectile_override')]:
            fs=fields(r,tag)
            if len(fs)>1 or any(len(b)!=size for _,b in fs):gap(tag,'unsupported_layout');continue
            for i,b in fs:add(f'{tag}[{i}]+0',rel,target,form(b))
        if fields(r,'OBTS'):
            try:
                if template_decoder is None:
                    from reference_base import templates as template_decoder
                for q in template_decoder(r):
                    for j,fid in enumerate(q['keywords']):add(f'OBTS[{q["fieldIndex"]}].keyword[{j}]','template_keyword','KYWD',fid)
                    for j,c in enumerate(q['includes']):add(f'OBTS[{q["fieldIndex"]}].include[{j}]','template_include','OMOD',c['formId']);slots.append((c['formId'],'template',None))
                    if q['parent']!=-1 or q['properties'] or any(c['flags']!=[0,0,1] for c in q['includes']):gap(f'OBTS[{q["fieldIndex"]}]','template_semantics_unreviewed')
            except (ValueError,KeyError,TypeError,IndexError,struct.error):gap('OBTS','unsupported_template_layout')
    elif t=='OMOD':
        fs=fields(r,'DATA')
        if len(fs)!=1 or len(fs[0][1])<14:gap('DATA','unsupported_modifier_header')
        else:
            i,b=fs[0]; kind=b[10:14]
            if kind in (b'WEAP',b'NONE'):
                array('MNAM','KYWD','mod_target',True);array('FNAM','KYWD','mod_filter',True)
                if len(b)<28:gap('DATA','short_modifier_header')
                else:
                    n=struct.unpack_from('<I',b,20)[0]
                    add(f'DATA[{i}]+16','attach_slot','KYWD',form(b,16))
                    if 24+4*n+4>len(b):gap('DATA','unsupported_child_slots')
                    else:
                        for off in range(24,24+4*n,4):add(f'DATA[{i}]+{off}','child_slot','KYWD',form(b,off))
                    try:
                        if kind==b'WEAP':
                            if mod_decoder is None:
                                from reference_10mm import mod_data as mod_decoder
                            children, raw_ops, _=mod_decoder(r)
                        else:
                            n=struct.unpack_from('<I',b,0)[0]
                            require(len(b)==28+7*n and all(struct.unpack_from('<I',b,o)[0]==0 for o in (4,20,24)),'Unsupported collection')
                            children=[form(b,p) for p in range(28,len(b),7)];raw_ops=[]
                        for j,c in enumerate(children):add(f'DATA[{i}].include[{j}]','mod_include','OMOD',c)
                        for op in raw_ops:
                            ops.append(op)
                            add(f'DATA[{i}]+{op["offset"]+20}','modifier_curve','CURV',op['curve'])
                            if op['property']==65 and op['type']==4:add(f'DATA[{i}]+{op["offset"]+12}','enchantment','ENCH',f'{op["value1"]:08X}')
                            if op['property']==31 and op['type']==4 and op['function'] in (1,2):add(f'DATA[{i}]+{op["offset"]+12}','keyword_operation','KYWD',f'{op["value1"]:08X}')
                    except (ValueError,KeyError,TypeError,IndexError,struct.error):gap('DATA','unsupported_modifier_body')
                for tag in ('FNAM','ENAM','DNAM','XNAM','VMAD'):
                    if fields(r,tag):gap(tag,'modifier_metadata_unreviewed')
                # Other metadata references are deliberately not projected until typed review.
            else:gap('DATA','nonweapon_modifier_not_modeled')
    elif t=='ENCH':
        active=False; mapping={'EFID':('MGEF','magic_effect'),'CVT0':('CURV','effect_curve'),'MAGA':('AVIF','magnitude_actor_value')}
        for i,field in enumerate(r['fields']):
            tag=field['tag']
            if tag=='EFID':active=True
            if active and tag in mapping:
                b=bytes.fromhex(field['hex']);target,rel=mapping[tag]
                if len(b)==4:add(f'{tag}[{i}]',rel,target,form(b))
                else:gap(tag,'unsupported_effect_link')
    elif t=='MGEF':
        fs=fields(r,'DATA')
        if len(fs)==1 and len(fs[0][1])==160:
            i,b=fs[0];add(f'DATA[{i}]+140','perk','PERK',form(b,140));add(f'DATA[{i}]+72','actor_value','AVIF',form(b,72));add(f'DATA[{i}]+12','associated_item','*',form(b,12))
        elif fs:gap('DATA','unsupported_magic_effect_layout')
    elif t=='COBJ':single('CNAM','*','recipe_output')
    # Generic condition flags can be recorded, not interpreted or linked by guessing operand types.
    if fields(r,'CTDA'):gap('CTDA','condition_semantics_unreviewed')
    if fields(r,'VMAD'):gap('VMAD','script_semantics_unreviewed')
    if t in ('PERK','AMMO','PROJ','EXPL','AVIF','SPEL','GLOB','FLST','DMGT'):
        gap('record','additional_typed_dependencies_not_indexed')
    return sorted(set(edges)),sorted(set(gaps)),ops,slots


def exact_levels(r):
    fs=fields(r,'EILV')
    if len(fs)!=1 or len(fs[0][1])%4:return []
    values=[x[0] for x in struct.iter_unpack('<I',fs[0][1])]
    return values if values and values==sorted(set(values)) and min(values)>0 else []


@contextmanager
def staged_directory(destination):
    """Publish once; no replacement; same-volume staging and cooperative writer lock."""
    destination=Path(destination);destination.parent.mkdir(parents=True,exist_ok=True)
    lock=destination.with_name(destination.name+'.lock')
    try: fd=os.open(lock,os.O_CREAT|os.O_EXCL|os.O_WRONLY,0o600)
    except FileExistsError:raise IntegrityError('Destination locked; inspect before recovery')
    os.close(fd);temp=None
    try:
        require(not destination.exists() and not destination.is_symlink(),'Destination already exists')
        temp=Path(tempfile.mkdtemp(prefix='.stage-',dir=destination.parent))
        yield temp
        require(not destination.exists() and not destination.is_symlink(),'Destination already exists')
        temp.rename(destination);temp=None
    finally:
        if temp is not None:shutil.rmtree(temp,ignore_errors=True)
        lock.unlink()


def database_path(ctx): return ctx.cache/'index'/ctx.snapshot_id/'knowledge.sqlite'

def check_db(db):
    require(db.execute('PRAGMA user_version').fetchone()[0]==1,'Unsupported index schema')
    require(db.execute('PRAGMA integrity_check').fetchall()==[('ok',)],'SQLite integrity check failed')
    require(not db.execute('PRAGMA foreign_key_check').fetchall(),'SQLite foreign key check failed')


@contextmanager
def readonly(path):
    path=Path(path).resolve();require(path.is_file(),'Missing knowledge index')
    with closing(sqlite3.connect(path.as_uri()+'?mode=ro',uri=True)) as db:
        db.execute('PRAGMA foreign_keys=ON');check_db(db);yield db


def write_index(ctx, destination=None, *, pilots=PILOT, mod_decoder=None, template_decoder=None):
    start=time.perf_counter();dest=Path(destination or database_path(ctx).parent)
    require(ctx.audit['ready'], 'Incomplete audited source cannot be indexed')
    sid=ctx.snapshot_id; keys=set(ctx.records); full_types=set(ctx.full); byid={f:t for t,f in keys}
    with staged_directory(dest) as stage:
        db_path=stage/'knowledge.sqlite'
        with closing(sqlite3.connect(db_path)) as db:
            db.execute('PRAGMA foreign_keys=ON');db.executescript(SCHEMA.read_text(encoding='utf-8'))
            with db:
                db.execute('INSERT INTO snapshots VALUES (?,?,0)',(sid,compact(ctx.identity)))
                for a in ctx.artifacts:
                    name=a['name'];s=ctx.snapshots.get(name)
                    db.execute('INSERT INTO artifacts VALUES (?,?,?,?,?,?,?)',(sid,name,a['rawSha256'],a['semanticSha256'],a['kind'],compact(a['selection']) if a['selection'] else None,compact({k:v for k,v in s.items() if k!='records'}) if s else None))
                for (t,f),r in sorted(ctx.records.items()):
                    db.execute('INSERT INTO native_records VALUES (?,?,?,?,?,?,?)',(sid,t,f,r['editorId'],r['flags'],r['payloadSha256'],compact(r)))
                    db.executemany('INSERT INTO record_artifacts VALUES (?,?,?,?,?)',[(sid,t,f,a,i) for a,i in ctx.origins[t,f]])
                for path,(points,sha) in sorted(ctx.curves.items()):
                    status='increasing' if all(a['x']<b['x'] for a,b in zip(points,points[1:])) else 'non_increasing'
                    db.execute('INSERT INTO curves VALUES (?,?,?,?,?,?)',(sid,path,ctx.identity['archiveSha256'],sha,status,'unverified'))
                    db.executemany('INSERT INTO curve_points VALUES (?,?,?,?,?,?)',[(sid,path,i,p['x'],p['y'],compact(p)) for i,p in enumerate(points)])
                for (t,f),r in sorted(ctx.records.items()):
                    edges,gaps,ops,slots=native_projection(r,mod_decoder=mod_decoder,template_decoder=template_decoder)
                    for p,rel,tt,tf in edges:
                        if tt=='*':tt=byid.get(tf,'*')
                        status='resolved' if (tt,tf) in keys else 'unresolved_type' if tt=='*' else 'type_mismatch' if tf in byid else 'absent_in_full_selection' if tt in full_types else 'not_extracted'
                        db.execute('INSERT INTO native_links VALUES (?,?,?,?,?,?,?,?)',(sid,t,f,p,rel,tt,tf,status))
                        if status!='resolved':gaps.append((p,status+':'+tt+':'+tf))
                    if t=='CURV':
                        paths=set()
                        for tag in ('CRVE','JASF'):
                            for _,b in fields(r,tag):
                                try:paths.add(path_key(b.rstrip(b'\0').decode('ascii')))
                                except (ValueError,UnicodeError):gaps.append((tag,'invalid_curve_path'))
                        matches=paths & ctx.curves.keys()
                        for p in sorted(paths):
                            status='resolved' if p in matches and len(matches)==1 else 'ambiguous' if p in matches else 'missing'
                            db.execute('INSERT INTO curve_bindings(snapshot_id,form_id,candidate_path,status) VALUES (?,?,?,?)',(sid,f,p,status))
                        if len(matches)!=1:gaps.append(('CRVE/JASF','missing_or_ambiguous_curve'))
                    if t=='WEAP' and not exact_levels(r):gaps.append(('EILV','unresolved_exact_levels'))
                    db.executemany('INSERT INTO research_gaps VALUES (?,?,?,?,?)',[(sid,t,f,p,g) for p,g in sorted(set(gaps))])
                    db.executemany('INSERT INTO modifier_programs(snapshot_id,form_id,field_offset,operation_json,status) VALUES (?,?,?,?,?)',[(sid,f,o['offset'],compact(o),'raw_unreviewed') for o in ops])
                    for mid,rel,slot in sorted(set(slots)):
                        if ('OMOD',mid) in keys:db.execute('INSERT OR IGNORE INTO slot_options(snapshot_id,weapon_id,mod_id,relation,slot_id,legality) VALUES (?,?,?,?,?,?)',(sid,f,mid,rel,slot,'unknown'))
                # Native target keyword matches, not legal or complete graph. Include only weapon/collection headers.
                db.execute('''INSERT OR IGNORE INTO slot_options(snapshot_id,weapon_id,mod_id,relation,slot_id,legality)
                    SELECT a.snapshot_id,a.from_id,b.from_id,'keyword-match',c.target_id,'unknown'
                    FROM native_links a JOIN native_links b ON a.snapshot_id=b.snapshot_id AND a.target_id=b.target_id
                    LEFT JOIN native_links c ON c.snapshot_id=b.snapshot_id AND c.from_type='OMOD' AND c.from_id=b.from_id AND c.relation='attach_slot'
                    WHERE a.relation='keyword' AND b.relation='mod_target' AND a.from_type='WEAP' AND b.from_type='OMOD'
                    AND a.target_type='KYWD' AND b.target_type='KYWD' AND a.status='resolved' AND b.status='resolved' ''')
                for eid,(fid,edid,level) in sorted(pilots.items()):
                    r=ctx.records.get(('WEAP',fid));require(r is not None and r['editorId']==edid,'Pilot crosswalk mismatch: '+eid)
                    levels=exact_levels(r);require(level in levels,'Pilot exact level missing: '+eid)
                    db.execute('INSERT INTO entities VALUES (?)',(eid,));db.execute('INSERT INTO entity_versions VALUES (?,?,?,?,?,?,?)',(sid,eid,'WEAP',fid,edid,'unknown','exact_identity_only'))
                    db.executemany('INSERT INTO entity_levels VALUES (?,?,?)',[(sid,eid,n) for n in levels])
            check_db(db);summary=summary_db(db,sid)
        report={'schemaVersion':1,'snapshotId':sid,'productionEligible':False,'databaseSha256':file_hash(db_path),'summary':summary,'elapsedSeconds':round(time.perf_counter()-start,3),'dependencyCompleteness':'partial-typed-projection'}
        (stage/'index-report.json').write_bytes(json_bytes(report))
    return report


def summary_db(db,sid):
    return {'records':dict(db.execute('SELECT record_type,count(*) FROM native_records WHERE snapshot_id=? GROUP BY record_type ORDER BY record_type',(sid,))),
            **{t:db.execute(f'SELECT count(*) FROM {t} WHERE snapshot_id=?',(sid,)).fetchone()[0] for t in ('artifacts','record_artifacts','curves','curve_points','curve_bindings','native_links','slot_options','modifier_programs','research_gaps','entity_levels')},
            'linkStatus':dict(db.execute('SELECT status,count(*) FROM native_links WHERE snapshot_id=? GROUP BY status',(sid,)))}


def get_identity(db):
    rows=db.execute('SELECT id,identity_json,production_eligible FROM snapshots').fetchall();require(len(rows)==1,'Expected one snapshot per index')
    sid,raw,eligible=rows[0];identity=json.loads(raw);require(eligible==0 and canonical_hash(identity)==sid,'Invalid index identity')
    return sid,identity


def reverse_dependencies(db, sid, record=None, curve=None, limit=10000):
    require(type(limit) is int and 1<=limit<=100000,'Invalid traversal limit')
    roots=[record] if record else [("CURV",r[0]) for r in db.execute('SELECT form_id FROM curve_bindings WHERE snapshot_id=? AND candidate_path=? AND status IN (\'resolved\',\'ambiguous\') ORDER BY form_id',(sid,curve))]
    seen=set();todo=deque(sorted(roots));edges=set()
    while todo and len(seen)<limit:
        t,f=todo.popleft()
        if (t,f) in seen:continue
        seen.add((t,f))
        consumers=list(db.execute('SELECT DISTINCT from_type,from_id,relation FROM native_links WHERE snapshot_id=? AND target_type=? AND target_id=? AND status=\'resolved\' ORDER BY from_type,from_id,relation',(sid,t,f)))
        if t=='OMOD':consumers.extend(('WEAP',r[0],'candidate:'+r[1]) for r in db.execute('SELECT weapon_id,relation FROM slot_options WHERE snapshot_id=? AND mod_id=? ORDER BY weapon_id,relation',(sid,f)))
        for ct,cf,rel in consumers:
            edges.add((ct,cf,t,f,rel))
            if (ct,cf) not in seen:todo.append((ct,cf))
    return {'snapshotId':sid,'roots':[list(x) for x in roots],'affectedRecords':[list(x) for x in sorted(seen)],'edges':[list(x) for x in sorted(edges)],'truncated':any(x not in seen for x in todo),'dependencyCompleteness':'partial-typed-projection','productionEligible':False}


def main():
    p=argparse.ArgumentParser(description=__doc__);s=p.add_subparsers(dest='command',required=True)
    a=s.add_parser('sync');a.add_argument('--cache',type=Path,required=True);a.add_argument('--audit-only',action='store_true',required=True)
    a=s.add_parser('index');a.add_argument('--cache',type=Path,required=True);a.add_argument('--snapshot')
    a=s.add_parser('query');a.add_argument('--db',type=Path,required=True);g=a.add_mutually_exclusive_group(required=True);g.add_argument('--query-record');g.add_argument('--curve');g.add_argument('--summary',action='store_true');a.add_argument('--limit',type=int,default=10000)
    args=p.parse_args()
    if args.command=='sync':out=inspect_cache(args.cache)
    elif args.command=='index':
        ctx=inspect_cache(args.cache,build=True);require(args.snapshot in (None,ctx.snapshot_id),'Snapshot ID mismatch');out=write_index(ctx)
    else:
        with readonly(args.db) as db:
            sid,_=get_identity(db)
            if args.summary:out=summary_db(db,sid)
            elif args.query_record:
                t,sep,f=args.query_record.partition(':');require(sep and len(t)==4 and t.isascii() and t.isalnum() and t.upper()==t and check_form(f),'Expected TYPE:FORMID');out=reverse_dependencies(db,sid,record=(t,f),limit=args.limit)
            else:out=reverse_dependencies(db,sid,curve=path_key(args.curve),limit=args.limit)
    print(compact(out))

if __name__=='__main__':
    try:main()
    except MissingArtifacts as e:print(str(e),file=sys.stderr);sys.exit(3)
    except (IntegrityError,sqlite3.Error,OSError) as e:print('Index failed: '+str(e)[:500],file=sys.stderr);sys.exit(4)
    except (ValueError,KeyError,TypeError) as e:print('Invalid index input: '+str(e)[:500],file=sys.stderr);sys.exit(2)
