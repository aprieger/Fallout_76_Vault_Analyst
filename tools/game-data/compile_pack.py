"""MI-1: compile an immutable research-only preview pack from a verified index."""
import argparse
from collections import Counter
from pathlib import Path
import json
import sqlite3
import sys

from snapshot_context import (ROOT, FULL, canonical_hash, file_hash, json_bytes,
    read_json, sha_bytes, require, IntegrityError, MissingArtifacts, selection, check_form)
from knowledge_index import (PILOT, compact, readonly, get_identity, summary_db,
    staged_directory, exact_levels)

COMPILER='mi-preview-pack-v1'
DATASET='weapon-graphs.json'
FIXTURES={'weapon:10mm-pistol':'native-optimizer-10mm.json',
          'weapon:handmade-rifle':'native-optimizer-handmade.json'}


def load_index_inputs(db,sid,identity):
    """Rebuild the legacy decoder input from relational rows, not fixture data.
    Source envelopes are reconstructed and checked against semantic digests.
    """
    full={}; all_records={}
    for t,f,raw,payload,edid,flags in db.execute('SELECT record_type,form_id,record_json,payload_sha,editor_id,flags FROM native_records WHERE snapshot_id=? ORDER BY record_type,form_id',(sid,)):
        r=json.loads(raw)
        require((r['type'],r['formId'],r['payloadSha256'],r['editorId'],r['flags'])==(t,f,payload,edid,flags),'Index native record mismatch')
        all_records[t,f]=r
    referenced=set();counts=None
    for name,raw_sha,semantic,kind,env in db.execute('SELECT name,raw_sha,semantic_sha,kind,envelope_json FROM artifacts WHERE snapshot_id=? ORDER BY name',(sid,)):
        require(identity['artifactPins'].get(name)==raw_sha,'Index artifact pin mismatch')
        if kind!='snapshot':continue
        s=json.loads(env);rows=list(db.execute('SELECT record_type,form_id,ordinal FROM record_artifacts WHERE snapshot_id=? AND artifact=? ORDER BY ordinal',(sid,name)))
        require([x[2] for x in rows]==list(range(len(rows))),'Invalid source record ordinals')
        s['records']=[all_records[t,f] for t,f,_ in rows];referenced.update((t,f) for t,f,_ in rows)
        require(s['snapshotSha256']==semantic==canonical_hash({k:v for k,v in s.items() if k!='snapshotSha256'}),'Index snapshot digest mismatch')
        require(raw_sha in {sha_bytes(json_bytes(s)),sha_bytes(json_bytes(s).replace(b'\n',b'\r\n'))},'Reconstructed native snapshot does not match raw pin')
        require(s['inputSha256']==identity['masterSha256'] and s['observedClientVersion']==identity['gameVersion'] and s['productionEligible'] is False,'Index mixed snapshot')
        if counts is None:counts=s['recordCounts']
        selection(s,counts)
        if s['source']['kind']=='native-esm-raw-v1':
            t=s['source']['types'][0];require(t not in full,'Duplicate full snapshot');full[t]=s
    require(referenced==set(all_records) and set(full)==set(FULL),'Incomplete index source provenance')
    require({r[0] for r in db.execute('SELECT name FROM artifacts WHERE snapshot_id=?',(sid,))}==set(identity['artifactPins']),'Missing indexed artifacts')
    tables={}
    for path,file_sha,archive,override in db.execute('SELECT path,file_sha,archive_sha,override_status FROM curves WHERE snapshot_id=? ORDER BY path',(sid,)):
        require(archive==identity['archiveSha256'] and override=='unverified','Curve archive mismatch')
        rows=list(db.execute('SELECT ordinal,x,y,point_json FROM curve_points WHERE snapshot_id=? AND path=? ORDER BY ordinal',(sid,path)))
        points=[]
        for i,(ordinal,x,y,raw) in enumerate(rows):
            point=json.loads(raw);require(ordinal==i and point=={'x':x,'y':y},'Index curve point mismatch');points.append(point)
        require(points,'Empty indexed curve');tables[path]=(points,file_sha)
    snaps={t.lower():full[t] for t in FULL};ix={t:{r['formId']:r for r in s['records']} for t,s in snaps.items()}
    return (snaps,ix,tables,identity['archiveSha256']), full


def verify_index_cache(cache,identity,tables):
    """Pin raw inputs; archive content is independently compared to indexed points.
    The recipe adapter still reads its pinned targeted files locally.
    """
    from normalize_curves import read_curves
    cache=Path(cache).resolve()
    expected=read_json(ROOT/'data/native-evidence-handoff-sha256.json')
    require(identity['artifactPins']=={k.split('/')[1]:v for k,v in expected.items()},'Index not bound to historical source manifest')
    base=read_json(ROOT/'evidence/handoff/acquisition.json')
    require(identity['baselineSha256']==sha_bytes(json_bytes(base)) and identity['gameVersion']==base['clientVersion'] and identity['masterSha256']==base['esmSha256'],'Index baseline mismatch')
    for name,digest in sorted(identity['artifactPins'].items()):
        p=cache/name
        if not p.is_file():raise MissingArtifacts('Missing pinned artifact: '+name)
        require(not p.is_symlink() and file_hash(p)==digest,'Raw artifact mismatch: '+name)
    archive=cache/f"curves-{identity['gameVersion']}.zip"
    actual,_=read_curves(archive)
    require(actual==tables,'Indexed curve content differs from pinned archive')
    require(file_hash(archive)==identity['archiveSha256'],'Archive changed during read')


def reconcile_graph(db,sid,eid,graph):
    f,edid,level=PILOT[eid];r=graph['reference']
    require((r['weapon'],r['editorId'],r['level'])==(f,edid,level) and r['productionEligible'] is False and graph['productionEligible'] is False and graph['populationComplete'] is False,'Invalid pilot graph scope')
    row=db.execute('SELECT form_id,editor_id FROM entity_versions WHERE snapshot_id=? AND entity_id=?',(sid,eid)).fetchone()
    require(row==(f,edid) and db.execute('SELECT 1 FROM entity_levels WHERE snapshot_id=? AND entity_id=? AND level=?',(sid,eid,level)).fetchone(),'Pilot mapping absent')
    require(db.execute('SELECT payload_sha FROM native_records WHERE snapshot_id=? AND record_type=\'WEAP\' AND form_id=?',(sid,f)).fetchone()==(r['weaponSha256'],),'Reference source mismatch')
    for ch in r['channels']:
        point=db.execute('SELECT p.point_json,c.file_sha FROM curve_points p JOIN curves c ON p.snapshot_id=c.snapshot_id AND p.path=c.path WHERE p.snapshot_id=? AND p.path=? AND p.x=?',(sid,ch['curvePath'],level)).fetchall()
        require(len(point)==1 and json.loads(point[0][0])['y']==ch['point'] and point[0][1]==ch['curveSha256'],'Indexed exact curve mismatch')
        require(db.execute('SELECT status FROM curve_bindings WHERE snapshot_id=? AND form_id=? AND candidate_path=?',(sid,ch['curveId'],ch['curvePath'])).fetchone()==('resolved',),'Indexed curve binding mismatch')
        require(db.execute('SELECT 1 FROM native_links WHERE snapshot_id=? AND from_type=\'WEAP\' AND from_id=? AND relation=\'damage_curve\' AND target_type=\'CURV\' AND target_id=? AND status=\'resolved\'',(sid,f,ch['curveId'])).fetchone(),'Indexed weapon curve edge missing')
    for slot,mid in graph['defaults'].items():
        require(db.execute('SELECT 1 FROM native_links WHERE snapshot_id=? AND from_type=\'WEAP\' AND from_id=? AND relation=\'template_include\' AND target_id=? AND status=\'resolved\'',(sid,f,mid)).fetchone(),'Indexed factory edge missing')
        require(db.execute('SELECT 1 FROM native_links WHERE snapshot_id=? AND from_type=\'OMOD\' AND from_id=? AND relation=\'attach_slot\' AND target_id=?',(sid,mid,slot)).fetchone(),'Indexed factory slot missing')
    for item in graph['roots']:
        m=item['mod'];require(db.execute('SELECT payload_sha FROM native_records WHERE snapshot_id=? AND record_type=\'OMOD\' AND form_id=?',(sid,m['formId'])).fetchone()==(m['hash'],),'Indexed candidate root mismatch')
        require(db.execute('SELECT 1 FROM native_links WHERE snapshot_id=? AND from_type=\'OMOD\' AND from_id=? AND relation=\'attach_slot\' AND target_id=?',(sid,m['formId'],m['slot'])).fetchone(),'Indexed candidate slot missing')
    return {'identity':eid,'exactLevel':level,'rootCount':len(graph['roots']),'defaultCount':len(graph['defaults']),'curveCount':len(r['channels']),'graphSha256':sha_bytes(json_bytes(graph)),'fixtureParity':True,'productionEligible':False}


def pack_contents(sid,identity,graphs,checks,summary):
    data={'schemaVersion':1,'snapshotId':sid,'productionEligible':False,'graphs':graphs}
    payload=json_bytes(data)
    manifest={'schemaVersion':1,'compilerRevision':COMPILER,'snapshotId':sid,'sourceIdentity':identity,
        'productionEligible':False,'mode':'historical-native-preview','coverage':summary,'checks':checks,
        'files':{DATASET:sha_bytes(payload)},'limitations':['Historical native snapshot, not live patch verification.','Candidate graphs are incomplete; not certified legal optima.','Archive override precedence unresolved.','No grades or active release changes.']}
    manifest['packId']=sha_bytes(json_bytes(manifest))
    return manifest,payload


def validate_pack(path, *, expected_graphs=None):
    path=Path(path);m=read_json(path/'manifest.json');d=read_json(path/DATASET)
    require(set(m)=={'schemaVersion','compilerRevision','snapshotId','sourceIdentity','productionEligible','mode','coverage','checks','files','limitations','packId'} and set(d)=={'schemaVersion','snapshotId','productionEligible','graphs'},'Unknown pack fields')
    require(m['schemaVersion']==1 and m['compilerRevision']==COMPILER and m['productionEligible'] is False and m['mode']=='historical-native-preview','Unsupported preview pack')
    require(m['packId']==sha_bytes(json_bytes({k:v for k,v in m.items() if k!='packId'})),'Pack manifest digest mismatch')
    require(m['files']=={DATASET:file_hash(path/DATASET)},'Pack dataset digest mismatch')
    require(canonical_hash(m['sourceIdentity'])==m['snapshotId']==d['snapshotId'] and d['schemaVersion']==1 and d['productionEligible'] is False,'Pack snapshot mismatch')
    require(set(d['graphs'])==set(PILOT),'Pack pilot population mismatch')
    checks={x['identity']:x for x in m['checks']};require(set(checks)==set(PILOT) and len(m['checks'])==len(PILOT),'Invalid pack checks')
    if expected_graphs is None:
        expected_graphs={eid:read_json(ROOT/'test-fixtures'/name) for eid,name in FIXTURES.items()}
    require(d['graphs']==expected_graphs,'Pack does not match frozen historical pilot graphs')
    for eid,g in d['graphs'].items():
        f,edid,level=PILOT[eid];r=g['reference'];c=checks[eid]
        require(g['productionEligible'] is False and g['populationComplete'] is False and r['productionEligible'] is False and r['grade'] is None and (r['weapon'],r['editorId'],r['level'])==(f,edid,level),'Unsafe graph scope')
        require(g['version']==m['sourceIdentity']['gameVersion'] and g['masterSha256']==m['sourceIdentity']['masterSha256'] and g['archiveSha256']==m['sourceIdentity']['archiveSha256'],'Mixed graph snapshot')
        require(c['graphSha256']==sha_bytes(json_bytes(g)) and c['rootCount']==len(g['roots']) and c['fixtureParity'] is True and c['productionEligible'] is False,'Pack graph check mismatch')
    return m


def compile_index(cache,db_path,output_root=None):
    from native_optimizer import build
    from weapon_registry import discover
    cache=Path(cache).resolve();db_path=Path(db_path).resolve()
    if not db_path.is_file():raise MissingArtifacts('Build the index before compiling the pack')
    report=read_json(db_path.parent/'index-report.json')
    require(report['productionEligible'] is False and report['databaseSha256']==file_hash(db_path),'Index report digest mismatch; rebuild the derived index')
    with readonly(db_path) as db:
        sid,identity=get_identity(db);require(report['snapshotId']==sid and report['summary']==summary_db(db,sid),'Index report summary mismatch');loaded,full=load_index_inputs(db,sid,identity)
        verify_index_cache(cache,identity,loaded[2]);registry=discover({k:full[k] for k in ('WEAP','OMOD','KYWD')})
        graphs={};checks=[]
        for eid,(f,edid,level) in sorted(PILOT.items()):
            g=build(cache,f,level,loaded=loaded,registry=registry)
            expected=read_json(ROOT/'test-fixtures'/FIXTURES[eid]);require(g==expected,'Historical native graph parity failed: '+eid)
            checks.append(reconcile_graph(db,sid,eid,g));graphs[eid]=g
        manifest,payload=pack_contents(sid,identity,graphs,checks,summary_db(db,sid))
    require(report['databaseSha256']==file_hash(db_path),'Index changed during compilation')
    root=Path(output_root or cache/'packs');dest=root/manifest['packId']
    if dest.exists():require(validate_pack(dest)==manifest,'Existing pack differs');return manifest
    with staged_directory(dest) as stage:
        (stage/DATASET).write_bytes(payload);(stage/'manifest.json').write_bytes(json_bytes(manifest));validate_pack(stage)
    return manifest


def main():
    p=argparse.ArgumentParser(description=__doc__);s=p.add_subparsers(dest='command',required=True)
    a=s.add_parser('pack');a.add_argument('--cache',type=Path,required=True);a.add_argument('--snapshot',required=True);a.add_argument('--preview',action='store_true',required=True)
    a=s.add_parser('validate');a.add_argument('--pack',type=Path,required=True)
    a=p.parse_args()
    if a.command=='pack':
        require(len(a.snapshot)==64 and all(x in '0123456789abcdef' for x in a.snapshot),'Invalid snapshot ID');out=compile_index(a.cache,a.cache/'index'/a.snapshot/'knowledge.sqlite')
    else:out=validate_pack(a.pack)
    print(compact(out))

if __name__=='__main__':
    try:main()
    except MissingArtifacts as e:print(str(e),file=sys.stderr);sys.exit(3)
    except (IntegrityError,sqlite3.Error,OSError) as e:print('Pack failed: '+str(e)[:500],file=sys.stderr);sys.exit(4)
    except (ValueError,KeyError,TypeError) as e:print('Invalid pack input: '+str(e)[:500],file=sys.stderr);sys.exit(2)
