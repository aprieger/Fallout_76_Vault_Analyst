"""Local research acquisition only. No game writes, runtime access or production approval."""
import argparse
import csv
import hashlib
import json
import os
from pathlib import Path
import re
import struct
import sys
import zlib

TYPES = {'WEAP', 'OMOD', 'KYWD', 'MGEF', 'PERK', 'CURV', 'PROJ', 'AMMO', 'EXPL', 'ENCH', 'COBJ', 'GLOB', 'SPEL', 'AVIF', 'FLST', 'DMGT'}
MAX_RECORD = 32 * 1024 * 1024
MAX_RECORDS = 1000000
MAX_JSON = 256 * 1024 * 1024


def digest(data):
    return hashlib.sha256(data).hexdigest()


def file_hash(path):
    h = hashlib.sha256()
    with path.open('rb') as f:
        for chunk in iter(lambda: f.read(1024*1024), b''):
            h.update(chunk)
    return h.hexdigest()


def exact(f, n):
    data = f.read(n)
    if len(data) != n:
        raise ValueError('Truncated input')
    return data


def fields(data):
    pos = 0
    extended = None
    result = []
    while pos < len(data):
        if len(data)-pos < 6:
            raise ValueError('Truncated subrecord')
        tag, size = struct.unpack_from('<4sH', data, pos)
        tag = tag.decode('ascii')
        pos += 6
        if tag == 'XXXX':
            if extended is not None or size != 4 or pos+4 > len(data):
                raise ValueError('Invalid extended subrecord')
            extended = struct.unpack_from('<I', data, pos)[0]
            pos += 4
            continue
        if extended is not None:
            size, extended = extended, None
        if pos+size > len(data):
            raise ValueError('Subrecord exceeds record')
        value = data[pos:pos+size]
        pos += size
        result.append({'tag': tag, 'size': size, 'hex': value.hex()})
    if extended is not None:
        raise ValueError('Dangling extended subrecord')
    return result


def unpack_record(raw, flags):
    if not flags & 0x40000:
        return raw
    if len(raw) < 4:
        raise ValueError('Missing compressed length')
    size = struct.unpack_from('<I', raw)[0]
    if size > MAX_RECORD:
        raise ValueError('Oversized decompressed record')
    d = zlib.decompressobj()
    out = d.decompress(raw[4:], size+1)
    if len(out) != size or not d.eof or d.unused_data or d.unconsumed_tail:
        raise ValueError('Invalid compressed record')
    return out


def scan(path, selected=TYPES, exact_records=None, record_filter=None):
    """Optional exact selection or field predicate; retain only matching records."""
    if exact_records is not None:
        if not exact_records or any(t not in selected or not 0 < i <= 0xffffffff for t,i in exact_records):
            raise ValueError("Invalid exact record selection")
    records = []
    seen = set()
    counts = {}
    selected_bytes = 0
    with path.open('rb') as f:
        end = os.fstat(f.fileno()).st_size
        def walk(limit, depth=0):
            nonlocal selected_bytes
            if depth > 32:
                raise ValueError('Excessive group depth')
            while f.tell() < limit:
                start = f.tell()
                if limit-start < 24:
                    raise ValueError('Truncated record header')
                header = exact(f, 24)
                tag, size, flags, form = struct.unpack_from('<4sIII', header)
                tag = tag.decode('ascii')
                if start == 0 and tag != 'TES4':
                    raise ValueError('Expected TES4 header')
                if tag == 'GRUP':
                    if size < 24 or start+size > limit:
                        raise ValueError('Invalid group size')
                    walk(start+size, depth+1)
                    continue
                if f.tell()+size > limit:
                    raise ValueError('Record exceeds group')
                counts[tag] = counts.get(tag, 0)+1
                if tag not in selected or (exact_records is not None and (tag,form) not in exact_records):
                    f.seek(size, 1)
                    continue
                # Unselected records are bounded by the enclosing file/group sizes.
                # Limit retained records independently of the number traversed.
                if size > MAX_RECORD or not form:
                    raise ValueError('Oversized or invalid selected record')
                raw = unpack_record(exact(f, size), flags)
                sub = fields(raw)
                if record_filter is not None and not record_filter(tag, form, sub):
                    continue
                if len(records) >= MAX_RECORDS:
                    raise ValueError('Selected record count limit exceeded; extract fewer record types')
                if form in seen:
                    raise ValueError('Duplicate selected record')
                seen.add(form)
                selected_bytes += len(raw)
                if selected_bytes > 48*1024*1024: raise ValueError('Selected payload budget exceeded; extract fewer record types')
                ids = [bytes.fromhex(x['hex']).rstrip(b'\0').decode('utf-8', errors='replace') for x in sub if x['tag']=='EDID']
                records.append({'type':tag,'formId':f'{form:08X}', 'editorId':ids[0] if len(ids)==1 else None,
                    'flags':flags,'payloadSha256':digest(raw),'fields':sub})
        if end < 24:
            raise ValueError('Empty master')
        walk(end)
    return sorted(records,key=lambda r:(r['type'],r['formId'])), counts


def version(value):
    if not re.fullmatch(r'\d+\.\d+\.\d+\.\d+', value):
        raise ValueError('Expected four-part client version')
    return value


def canonical_hash(value):
    return digest(json.dumps(value,sort_keys=True,separators=(',', ':'),ensure_ascii=True,allow_nan=False).encode())


def envelope(records, source, game_version, sha, counts):
    result = {'schemaVersion':1,'productionEligible':False,'source':source,'observedClientVersion':version(game_version),
            'inputSha256':sha,'recordCounts':counts,'records':records}
    result['snapshotSha256']=canonical_hash(result)
    return result


def write_new(path, data):
    # Never overwrite a file, including game files or symlink targets.
    payload = json.dumps(data, ensure_ascii=True, sort_keys=True, separators=(',', ':'), allow_nan=False)
    if len(payload)>MAX_JSON:
        raise ValueError('Output exceeds size limit; select fewer types')
    with path.open('x', encoding='utf-8') as f:
        f.write(payload+'\n')


def load(path):
    if path.stat().st_size>MAX_JSON:
        raise ValueError('Snapshot exceeds size limit')
    data=json.loads(path.read_text(encoding='utf-8-sig'))
    if data.get('schemaVersion')!=1 or data.get('productionEligible') is not False:
        raise ValueError('Invalid research snapshot')
    stamp=data.get('snapshotSha256')
    if stamp != canonical_hash({k:v for k,v in data.items() if k!='snapshotSha256'}):
        raise ValueError('Snapshot checksum mismatch')
    version(data['observedClientVersion'])
    if not re.fullmatch('[0-9a-f]{64}',data['inputSha256']):
        raise ValueError('Invalid input hash')
    seen=set()
    if not isinstance(data['records'],list) or len(data['records'])>MAX_RECORDS: raise ValueError('Invalid record list')
    for r in data['records']:
        key=(r['type'],r['formId'])
        if key in seen or r['type'] not in TYPES or not re.fullmatch('[0-9A-F]{8}',r['formId']):
            raise ValueError('Invalid record identity')
        seen.add(key)
        if 'fields' in r:
            raw_fields=r['fields']
            for field in raw_fields:
                if len(bytes.fromhex(field['hex']))!=field['size']:
                    raise ValueError('Invalid field size')
        if not re.fullmatch('[0-9a-f]{64}',r['payloadSha256']):
            raise ValueError('Invalid record digest')
    return data


def compare(a,b):
    if a['source']!=b['source']:
        raise ValueError('Different source schemas; cannot compare snapshots')
    x={(r['type'],r['formId']):r for r in a['records']}
    y={(r['type'],r['formId']):r for r in b['records']}
    return {'schemaVersion':1,'productionEligible':False,'fromVersion':a['observedClientVersion'],'toVersion':b['observedClientVersion'],
            'added':[list(k) for k in sorted(y.keys()-x.keys())], 'removed':[list(k) for k in sorted(x.keys()-y.keys())],
            'changed':[list(k) for k in sorted(x.keys()&y.keys()) if x[k]!=y[k]]}


def import_csv(path, kind, id_col, editor_col, name_col):
    # Explicit header mapping: never guess third-party schemas or numeric units.
    if path.stat().st_size>MAX_JSON:
        raise ValueError('CSV exceeds size limit')
    rows=[]; seen=set()
    with path.open(encoding='utf-8-sig', newline='') as f:
        reader=csv.DictReader(f)
        cols=reader.fieldnames or []
        if len(cols)!=len(set(cols)) or not {id_col,editor_col,name_col}<=set(cols):
            raise ValueError('CSV header mapping mismatch')
        for row in reader:
            if None in row or any(v is None for v in row.values()):
                raise ValueError('Malformed CSV row')
            fid=row[id_col].upper().removeprefix('0X')
            if not re.fullmatch('[0-9A-F]{8}',fid) or fid in seen:
                raise ValueError('Invalid or duplicate FormID')
            seen.add(fid)
            rows.append({'type':kind,'formId':fid,'editorId':row[editor_col],'displayName':row[name_col],
                         'observedColumns':row,'payloadSha256':digest(json.dumps(row,sort_keys=True).encode())})
            if len(rows)>MAX_RECORDS:
                raise ValueError('Record count limit exceeded')
    return sorted(rows,key=lambda r:r['formId'])


def map_candidates(snapshot,catalog):
    byname={}
    for entry in catalog:
        if entry.get('category')=='weapon':
            byname.setdefault(entry['name'].casefold(),[]).append(entry['id'])
    matches=[]
    for r in snapshot['records']:
        if r['type']!='WEAP': continue
        name=r.get('displayName')
        ids=byname.get(name.casefold(),[]) if name else []
        if ids:
            matches.append({'formId':r['formId'],'candidateIds':sorted(ids),'status':'pending'})
    return {'schemaVersion':1,'productionEligible':False,'matches':matches,'unmatchedWeaponRecords':sum(r['type']=='WEAP' for r in snapshot['records'])-len(matches)}


def main():
    p=argparse.ArgumentParser(description=__doc__); s=p.add_subparsers(dest='command',required=True)
    a=s.add_parser('extract'); a.add_argument('--esm',type=Path,required=True); a.add_argument('--version',required=True); a.add_argument('--types',nargs='+',choices=sorted(TYPES),default=['WEAP','OMOD']); a.add_argument('--output',type=Path,required=True)
    a=s.add_parser('extract-targeted'); a.add_argument('--esm',type=Path,required=True); a.add_argument('--version',required=True); a.add_argument('--records',nargs='+',required=True); a.add_argument('--expected-sha256'); a.add_argument('--output',type=Path,required=True)
    a=s.add_parser('import-csv'); a.add_argument('--csv',type=Path,required=True); a.add_argument('--type',choices=sorted(TYPES),required=True); a.add_argument('--version',required=True); a.add_argument('--source-id',required=True); a.add_argument('--source-revision',required=True); a.add_argument('--id-column',required=True); a.add_argument('--editor-column',required=True); a.add_argument('--name-column',required=True); a.add_argument('--output',type=Path,required=True)
    a=s.add_parser('index'); a.add_argument('snapshot',type=Path); a.add_argument('--output',type=Path,required=True)
    a=s.add_parser('select'); a.add_argument('snapshot',type=Path); a.add_argument('--form-ids',nargs='+',required=True); a.add_argument('--output',type=Path,required=True)
    a=s.add_parser('summary'); a.add_argument('snapshot',type=Path); a.add_argument('--output',type=Path,required=True)
    a=s.add_parser('diff'); a.add_argument('old',type=Path); a.add_argument('new',type=Path); a.add_argument('--output',type=Path,required=True)
    a=s.add_parser('map'); a.add_argument('snapshot',type=Path); a.add_argument('--catalog',type=Path,default=Path(__file__).resolve().parents[2]/'data/equipment.json'); a.add_argument('--output',type=Path,required=True)
    args=p.parse_args()
    if args.output.suffix.lower() != '.json': raise ValueError('Output must be a new JSON file')
    if args.command=='extract':
        if args.esm.name.lower()!='seventysix.esm': raise ValueError('Expected SeventySix.esm')
        h=file_hash(args.esm); records,counts=scan(args.esm,set(args.types))
        if file_hash(args.esm)!=h: raise ValueError('Master changed during extraction')
        data=envelope(records,{'kind':'native-esm-raw-v1','types':sorted(set(args.types))},args.version,h,counts)
    elif args.command=='extract-targeted':
        if args.esm.name.lower()!='seventysix.esm': raise ValueError('Expected SeventySix.esm')
        targets=set()
        for target in args.records:
            if not re.fullmatch(r'[A-Z0-9_]{4}:[0-9A-Fa-f]{8}',target): raise ValueError('Expected TYPE:8-digit FormID')
            t,i=target.split(':'); key=(t,int(i,16))
            if t not in TYPES or not key[1] or key in targets: raise ValueError('Invalid or duplicate target')
            targets.add(key)
        h=file_hash(args.esm)
        if args.expected_sha256 is not None and h!=args.expected_sha256: raise ValueError('Master hash does not match expected snapshot')
        records,counts=scan(args.esm,{t for t,i in targets},targets)
        if file_hash(args.esm)!=h: raise ValueError('Master changed during extraction')
        found={(r['type'],int(r['formId'],16)) for r in records}
        fmt=lambda pairs: [f'{t}:{i:08X}' for t,i in sorted(pairs)]
        data=envelope(records,{'kind':'native-esm-targeted-v1','types':sorted({t for t,i in targets}),'requested':fmt(targets),'missing':fmt(targets-found)},args.version,h,counts)
    elif args.command=='import-csv':
        h=file_hash(args.csv); records=import_csv(args.csv,args.type,args.id_column,args.editor_column,args.name_column)
        if file_hash(args.csv)!=h: raise ValueError('CSV changed during import')
        data=envelope(records,{'kind':'external-csv-v1','sourceId':args.source_id,'sourceRevision':args.source_revision,'type':args.type,'columns':[args.id_column,args.editor_column,args.name_column]},args.version,h,{args.type:len(records)})
    elif args.command=='index':
        snap=load(args.snapshot)
        data={'schemaVersion':1,'productionEligible':False,'observedClientVersion':snap['observedClientVersion'],'snapshotSha256':snap['snapshotSha256'],'records':[{'type':r['type'],'formId':r['formId'],'editorId':r['editorId'],'displayName':r.get('displayName'),'fieldTags':sorted({f['tag'] for f in r.get('fields',[])})} for r in snap['records']]}
    elif args.command=='select':
        snap=load(args.snapshot); ids={x.upper().removeprefix('0X') for x in args.form_ids}
        records=[r for r in snap['records'] if r['formId'] in ids]
        if {r['formId'] for r in records}!=ids: raise ValueError('Unknown selected FormID')
        data={'schemaVersion':1,'productionEligible':False,'parentSnapshotSha256':snap['snapshotSha256'],'observedClientVersion':snap['observedClientVersion'],'records':records}
    elif args.command=='summary':
        snap=load(args.snapshot); counts={}
        for r in snap['records']:
            counts[r['type']]=counts.get(r['type'],0)+1
        data={k:snap[k] for k in ('schemaVersion','productionEligible','source','observedClientVersion','inputSha256')}
        data['selectedRecordCounts']=counts; data['masterRecordCounts']=snap['recordCounts']
    elif args.command=='diff': data=compare(load(args.old),load(args.new))
    else: data=map_candidates(load(args.snapshot),json.loads(args.catalog.read_text(encoding='utf-8')))
    write_new(args.output,data)
    print('Research output written; production scoring remains disabled.')

if __name__=='__main__':
    try: main()
    except (OSError,ValueError,KeyError,TypeError,struct.error,zlib.error) as e:
        print(f'Acquisition failed: {type(e).__name__}: {e}',file=sys.stderr); sys.exit(1)
