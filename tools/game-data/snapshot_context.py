"""MI-0/1: manifest-backed, read-only native snapshot context (research only)."""
from collections import Counter
from dataclasses import dataclass
import hashlib
import json
from pathlib import Path
import re

from acquire import load, file_hash, canonical_hash
from normalize_curves import read_curves

ROOT = Path(__file__).resolve().parents[2]
FULL = ('WEAP', 'OMOD', 'KYWD', 'CURV', 'ENCH', 'MGEF', 'PERK')
REVISION = 'mi-index-v1'
HEX = re.compile(r'[0-9a-f]{64}\Z')
FORM = re.compile(r'[0-9A-F]{8}\Z')
TYPE = re.compile(r'[A-Z0-9_]{4}\Z')

class MissingArtifacts(ValueError): pass
class IntegrityError(ValueError): pass


def require(ok, reason):
    if not ok:
        raise IntegrityError(reason)


def json_bytes(value):
    return (json.dumps(value, sort_keys=True, separators=(',', ':'), ensure_ascii=True,
                       allow_nan=False) + '\n').encode('utf-8')


def sha_bytes(value):
    return hashlib.sha256(value).hexdigest()


def read_json(path):
    def unique(pairs):
        obj = {}
        for k, v in pairs:
            require(k not in obj and k not in ('__proto__', 'constructor', 'prototype'), 'Unsafe/duplicate JSON key')
            obj[k] = v
        return obj
    return json.loads(path.read_text(encoding='utf-8-sig'), object_pairs_hook=unique,
                      parse_constant=lambda _: (_ for _ in ()).throw(IntegrityError('Nonfinite JSON')))


def check_form(value):
    return isinstance(value, str) and FORM.fullmatch(value) is not None and value != '00000000'


def selection(s, master_counts):
    source = s['source']; kind = source['kind']; types = source['types']
    require(isinstance(types, list) and types and len(types) == len(set(types)) and all(TYPE.fullmatch(t) for t in types), 'Invalid selection types')
    require(s['recordCounts'] == master_counts, 'Inconsistent master population counts')
    seen = set(); counts = Counter()
    for r in s['records']:
        t, f = r['type'], r['formId']
        require(t in types and check_form(f) and (t, f) not in seen and 'fields' in r, 'Invalid native record')
        require(type(r['flags']) is int and 0 <= r['flags'] <= 0xffffffff and (r['editorId'] is None or isinstance(r['editorId'], str)), 'Invalid native header')
        require(isinstance(r['fields'], list), 'Invalid fields')
        for field in r['fields']:
            require(isinstance(field['tag'],str) and len(field['tag'])==4 and all(32<=ord(c)<=126 for c in field['tag']) and type(field['size']) is int and field['size'] >= 0 and len(bytes.fromhex(field['hex'])) == field['size'], 'Invalid field layout')
        seen.add((t, f)); counts[t] += 1
    require(all(type(master_counts.get(t)) is int and master_counts[t] >= counts[t] for t in types), 'Selected counts exceed master counts')
    if kind == 'native-esm-raw-v1':
        require(all(counts[t] == master_counts[t] for t in types), 'Incomplete full population')
    elif kind == 'native-esm-targeted-v1':
        req, missing = source['requested'], source['missing']
        require(isinstance(req, list) and isinstance(missing, list) and len(req) == len(set(req)) and len(missing) == len(set(missing)), 'Duplicate requested/missing target')
        require(all(re.fullmatch(r'[A-Z0-9_]{4}:[0-9A-F]{8}', x) and x[:4] in types and check_form(x[5:]) for x in req), 'Invalid target')
        require(set(missing) <= set(req) and {f'{t}:{f}' for t, f in seen} == set(req)-set(missing), 'Target selection mismatch')
    elif kind == 'native-esm-cobj-created-object-v1':
        outputs = source['createdObjects']
        require(types == ['COBJ'] and isinstance(outputs,list) and len(outputs)==len(set(outputs)) and all(check_form(x) for x in outputs), 'Invalid recipe selection')
        for r in s['records']:
            fs = [f for f in r['fields'] if f['tag']=='CNAM']
            require(len(fs)==1 and fs[0]['size']==4 and f"{int.from_bytes(bytes.fromhex(fs[0]['hex']), 'little'):08X}" in outputs, 'Unrequested recipe output')
    else:
        raise IntegrityError('Unsupported native selection kind')
    return dict(sorted(counts.items()))


@dataclass
class SnapshotContext:
    cache: Path
    identity: dict
    snapshot_id: str
    artifacts: list
    snapshots: dict              # artifact name -> original envelope
    full: dict                   # uppercase record type -> complete envelope
    records: dict                # (type, FormID) -> record
    origins: dict                # (type, FormID) -> [(artifact, ordinal)]
    curves: dict                 # path -> (ordered points, file SHA)
    other_curve_json: int
    audit: dict

    def legacy_loaded(self):
        """Exact shape of reference_10mm.load_pinned_reference_cache; full only."""
        snaps = {t.lower(): self.full[t] for t in FULL}
        return snaps, {t: {r['formId']:r for r in s['records']} for t,s in snaps.items()}, self.curves, self.identity['archiveSha256']


def inspect_cache(cache, manifest_path=ROOT/'data/native-evidence-handoff-sha256.json', baseline_path=ROOT/'evidence/handoff/acquisition.json', *, build=False):
    """Audit the exact historical artifact set. Explicit custom manifests for tests only.
    Missing files are reported individually; build requires the whole pinned set.
    """
    cache = Path(cache).resolve(); manifest = read_json(Path(manifest_path)); base = read_json(Path(baseline_path))
    require(isinstance(manifest, dict) and manifest, 'Invalid artifact manifest')
    version, master = base['clientVersion'], base['esmSha256']
    require(re.fullmatch(r'\d+\.\d+\.\d+\.\d+', version) and HEX.fullmatch(master) and base['productionEligible'] is False, 'Invalid baseline identity')
    full_names = {f'{t.lower()}-{version}.json': t for t in FULL}
    archive_name = f'curves-{version}.zip'
    entries=[]; snapshots={}; full={}; curves={}; other=0; records={}; origins={}; counts=None; form_types={}
    for key, pin in sorted(manifest.items()):
        require(re.fullmatch(r'knowledge-cache/[A-Za-z0-9_.-]+', key) and HEX.fullmatch(pin), 'Unsafe manifest entry')
        name=key.split('/')[1]; require(name not in ('.','..'), 'Unsafe artifact name')
        p=cache/name
        kind='archive' if name==archive_name else 'metadata' if name.endswith('-summary.json') or name==f'weap-summary-{version}.json' or name==f'curve-links-{version}.json' else 'snapshot'
        row={'name':name,'rawSha256':pin,'kind':kind,'status':'missing','semanticSha256':None,'selection':None,'selectedCounts':None}
        entries.append(row)
        if not p.is_file(): continue
        if p.is_symlink() or file_hash(p)!=pin:
            row['status']='integrity-error'; continue
        try:
            if kind=='archive':
                require(pin==base['curves']['archiveSha256'], 'Archive baseline mismatch')
                curves, other=read_curves(p)
                for k, actual in [('curveTables',len(curves)),('points',sum(len(v[0]) for v in curves.values())),('otherJson',other)]:
                    require(k not in base['curves'] or actual==base['curves'][k], 'Curve population mismatch: '+k)
            elif kind=='snapshot':
                s=load(p)  # existing acquisition semantic digest and structural validation
                require(s['inputSha256']==master and s['observedClientVersion']==version, 'Mixed master or client version')
                if counts is None: counts=s['recordCounts']
                c=selection(s,counts)
                if name in full_names:
                    t=full_names[name]; b=base['snapshots'][t]
                    require(s['source']=={'kind':'native-esm-raw-v1','types':[t]} and b['records']==len(s['records']) and b['snapshotSha256']==s['snapshotSha256'] and b['fileSha256']==pin, 'Full snapshot baseline mismatch: '+t)
                    full[t]=s
                else:
                    require(s['source']['kind']!='native-esm-raw-v1', 'Unexpected full snapshot')
                snapshots[name]=s
                row.update(semanticSha256=s['snapshotSha256'],selection=s['source'],selectedCounts=c)
                for ordinal,r in enumerate(s['records']):
                    k=(r['type'],r['formId'])
                    require(form_types.get(k[1],k[0])==k[0], 'Cross-type FormID conflict')
                    form_types[k[1]]=k[0]
                    require(k not in records or records[k]==r, 'Conflicting duplicate native record: '+':'.join(k))
                    records[k]=r; origins.setdefault(k,[]).append((name,ordinal))
            else:
                read_json(p)  # pinned metadata, never a source of native records
            require(file_hash(p)==pin, 'Artifact changed during read')
            row['status']='valid'
        except (ValueError,KeyError,TypeError,OSError,OverflowError) as e:
            row.update(status='invalid',reason=str(e)[:250])
    require(set(full_names)|{archive_name} <= {r['name'] for r in entries}, 'Manifest lacks required full population or archive')
    invalid=[r['name'] for r in entries if r['status'] not in ('valid','missing')]
    missing=[r['name'] for r in entries if r['status']=='missing']
    # Semantic identity excludes machine paths and timestamps. Includes all exact artifact pins.
    identity={'schemaVersion':1,'decoderRevision':REVISION,'gameVersion':version,'masterSha256':master,
              'archiveSha256':base['curves']['archiveSha256'],'archiveOverrideStatus':'unverified',
              'artifactPins':{r['name']:r['rawSha256'] for r in entries},'baselineSha256':sha_bytes(json_bytes(base))}
    sid=canonical_hash(identity)
    report={'schemaVersion':1,'snapshotId':sid,'identity':identity,'productionEligible':False,'artifacts':entries,
            'missingArtifacts':missing,'invalidArtifacts':invalid,'ready':not missing and not invalid and set(full)==set(FULL),
            'counts':dict(sorted(Counter(k[0] for k in records).items())), 'curveTables':len(curves),
            'curvePoints':sum(len(v[0]) for v in curves.values()),'countsStatus':'complete-selected-artifacts' if not missing and not invalid else 'partial-audit-not-indexable',
            'limitations':['Native snapshot is historical, not current-live confirmation.','Archive override precedence unresolved.','Source digest does not prove legality or mechanical truth.']}
    if not build: return report
    if invalid: raise IntegrityError('Invalid pinned artifacts: '+', '.join(invalid))
    if missing: raise MissingArtifacts('Missing pinned artifacts: '+', '.join(missing))
    require(report['ready'], 'Incomplete source population')
    return SnapshotContext(cache,identity,sid,entries,snapshots,full,records,origins,curves,other,report)
