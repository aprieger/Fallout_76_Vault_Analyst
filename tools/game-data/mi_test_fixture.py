"""Small artificial native envelope fixtures. No extracted game or player data."""
import struct, zipfile
from pathlib import Path
from acquire import envelope, file_hash
from snapshot_context import FULL, json_bytes, sha_bytes

VERSION='9.9.9.9';MASTER='a'*64

def field(tag,data):return {'tag':tag,'size':len(data),'hex':data.hex()}
def ids(*values):return b''.join(struct.pack('<I',x) for x in values)
def record(kind,num,edid,fields=()):
    return {'type':kind,'formId':f'{num:08X}','editorId':edid,'flags':0,'payloadSha256':sha_bytes(json_bytes(list(fields))),'fields':list(fields)}

def fixture(root):
    root=Path(root);cache=root/'cache';cache.mkdir()
    a=record('WEAP',1,'FakeWeapon',[field('EILV',ids(1,45)),field('KWDA',ids(10)),field('APPR',ids(11)),field('CVT0',ids(20)),field('DNAM',ids(99)+bytes(166))])
    b=record('OMOD',2,'FakeMod',[field('MNAM',ids(10)),field('DATA',ids(0,0)+bytes(2)+b'WEAP'+bytes(2)+ids(11,0,0))])
    pop={'WEAP':[a],'OMOD':[b],'KYWD':[record('KYWD',10,'FakeTarget'),record('KYWD',11,'FakeSlot')], 'CURV':[record('CURV',20,'FakeCurve',[field('CRVE',b'fake.json\0')])], 'ENCH':[], 'MGEF':[], 'PERK':[]}
    # Counts describe all master records, not just the current type selection.
    counts={t:len(rs) for t,rs in pop.items()};counts['AMMO']=1
    manifest={};baseline={'clientVersion':VERSION,'esmSha256':MASTER,'productionEligible':False,'snapshots':{},'curves':{}}
    def write(name,obj):
        p=cache/name;p.write_bytes(json_bytes(obj));manifest['knowledge-cache/'+name]=file_hash(p);return p
    for t in FULL:
        s=envelope(pop[t],{'kind':'native-esm-raw-v1','types':[t]},VERSION,MASTER,counts)
        p=write(f'{t.lower()}-{VERSION}.json',s);baseline['snapshots'][t]={'records':len(pop[t]),'fileSha256':file_hash(p),'snapshotSha256':s['snapshotSha256']}
    # Two artifacts contain the exact same targeted record.
    ammo=record('AMMO',98,'FakeAmmo')
    s=envelope([ammo],{'kind':'native-esm-targeted-v1','types':['AMMO'],'requested':['AMMO:00000062'],'missing':[]},VERSION,MASTER,counts)
    write('targeted-a.json',s);write('targeted-b.json',s);write(f'weap-summary-{VERSION}.json',{'count':1})
    p=cache/f'curves-{VERSION}.zip'
    with zipfile.ZipFile(p,'w') as z:z.writestr('fake.json','{"curve":[{"x":1,"y":10},{"x":45,"y":30}]}')
    manifest['knowledge-cache/'+p.name]=file_hash(p);baseline['curves']={'archiveSha256':file_hash(p),'curveTables':1,'points':2,'otherJson':0}
    mp=root/'manifest.json';bp=root/'baseline.json';mp.write_bytes(json_bytes(manifest));bp.write_bytes(json_bytes(baseline))
    return cache,mp,bp
