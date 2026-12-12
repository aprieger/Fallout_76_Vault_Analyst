"""Local research-only curve resolver. Does not extract or publish game assets."""
import argparse
import hashlib
import json
import math
from pathlib import Path
import zipfile
from acquire import load, write_new

PREFIX = 'misc/curvetables/json/'

def path_key(value):
    value = value.replace('\\', '/').lower()
    if value.startswith(PREFIX):
        value = value[len(PREFIX):]
    if any(p in ('', '.', '..') for p in value.split('/')) or ':' in value:
        raise ValueError('Unsafe curve path')
    return value

def read_curves(path):
    tables, other = {}, 0
    seen = set()
    with zipfile.ZipFile(path) as z:
        entries = [i for i in z.infolist() if not i.is_dir() and i.filename.lower().endswith('.json')]
        if len(entries) > 20000 or sum(i.file_size for i in entries) > 100_000_000:
            raise ValueError('Archive limits exceeded')
        for i in entries:
            key = path_key(i.filename)
            if key in seen:
                raise ValueError('Duplicate normalized path')
            seen.add(key)
            raw = z.read(i)
            obj = json.loads(raw)
            if not isinstance(obj, dict) or 'curve' not in obj:
                other += 1
                continue
            points = obj['curve']
            if not isinstance(points, list) or not points or any(not isinstance(p, dict) or set(p) != {'x','y'} or any(type(v) not in (int,float) or not math.isfinite(v) for v in p.values()) for p in points):
                raise ValueError('Invalid curve: '+key)
            tables[key] = (points, hashlib.sha256(raw).hexdigest())
    return tables, other

def exact_point(points, x):
    hits = [p['y'] for p in points if p['x'] == x]
    return hits[0] if len(hits) == 1 else None

def normalize(weap, curv, archive):
    w,c = load(weap),load(curv)
    if any(w[k]!=c[k] for k in ('inputSha256','observedClientVersion','recordCounts')):
        raise ValueError('Snapshot source mismatch')
    for snap,kind in ((w,'WEAP'),(c,'CURV')):
        if snap['source']['kind']!='native-esm-raw-v1' or snap['source']['types']!=[kind] or len(snap['records'])!=snap['recordCounts'][kind]:
            raise ValueError('Expected complete native '+kind+' snapshot')
    tables,other = read_curves(archive)
    links={}; missing=0; no_path=0
    for r in c['records']:
        paths=[path_key(bytes.fromhex(f['hex']).rstrip(b'\0').decode('ascii')) for f in r['fields'] if f['tag'] in ('CRVE','JASF')]
        if not paths: no_path+=1
        matches=sorted(set(p for p in paths if p in tables))
        if len(matches)==1:
            links[r['formId']]=matches[0]
        elif paths: missing+=1
    weapons=[]
    for r in w['records']:
        fields=[f for f in r['fields'] if f['tag']=='CVT0' and f['size']==4]
        if len(fields)!=1: continue
        fid=f'{int.from_bytes(bytes.fromhex(fields[0]["hex"]),"little"):08X}'
        if fid not in links: continue
        p=links[fid]; points,sha=tables[p]
        weapons.append({'formId':r['formId'],'editorId':r['editorId'],'curveFormId':fid,'path':p,'curveSha256':sha,'exactPoints':{str(x):exact_point(points,x) for x in (45,50)}})
    return {'schemaVersion':1,'productionEligible':False,'observedClientVersion':w['observedClientVersion'],'inputSha256':w['inputSha256'],'archiveSha256':hashlib.sha256(Path(archive).read_bytes()).hexdigest(),'archiveOverrideStatus':'unverified','curveTables':len(tables),'otherJson':other,'resolvedCurveRecords':len(links),'unresolvedPathRecords':missing,'noPathRecords':no_path,'nonIncreasingTables':sum(any(a['x']>=b['x'] for a,b in zip(p,p[1:])) for p,_ in tables.values()),'weaponCurveLinks':weapons,'notes':'Exact raw curve points only; no interpolation, damage formula, or production eligibility implied.'}

if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    for arg in ('weap','curv','archive','output'):p.add_argument('--'+arg,required=True,type=Path)
    a=p.parse_args();write_new(a.output,normalize(a.weap,a.curv,a.archive))
