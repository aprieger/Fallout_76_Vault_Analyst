"""Fixed 10mm two-receiver/two-magazine reference comparison.
Native candidate discovery, not legal configuration enumeration or ownership.
"""
import argparse
import json
from pathlib import Path
from reference_10mm import (load_pinned_reference_cache, evaluate_loaded,
                            mod_data, field, fid, u32, need)
from reference_base import f32, id_array

ROOTS = {'receiver': [('001F660E','mod_10mm_receiver_Base'),
                      ('00148333','mod_10mm_Receiver_FastTrigger')],
         'magazine': [('0005EAE6','mod_10mm_magazine_Base'),
                      ('0005EAFA','mod_10mm_Magazine_Reload')]}
# Effects outside this ideal, stationary, unmitigated, noncritical firing model.
ORTHOGONAL = {29,30,31,84,97}

def evaluate(cache):
    loaded=load_pinned_reference_cache(cache)
    _,ix,_,_=loaded
    primary=evaluate_loaded(cache,loaded)
    w=ix['weap']['00004822']
    need('00017E69' in id_array(w,'KWDA') and '00024004' in id_array(w,'APPR'), 'Missing 10mm target/receiver')
    roots=primary['defaultMods']
    need(ROOTS['receiver'][0][0] in roots and ROOTS['magazine'][0][0] in roots,'Wrong default roots')
    choices={}
    for slot,pairs in ROOTS.items():
        slotid={'receiver':'00024004','magazine':'0005D4D7'}[slot]
        result=[]
        baseparent=None
        for mid,editor in pairs:
            r=ix['omod'][mid]
            need(r['editorId']==editor and not r['flags'] & (4|16|256) and fid(field(r,'MNAM',4))=='00017E69','Wrong ordinary root')
            _,_,attach=mod_data(r)
            need(attach==slotid,'Wrong slot')
            b=field(r,'DATA'); parents=[fid(b,i) for i in range(24,24+4*u32(b,20),4)]
            if baseparent is None:baseparent=parents
            need(parents==baseparent,'Changed child slots')
            if slot=='receiver':need('0005D4D7' in parents,'Magazine child slot missing')
            seen=set(); operations=[]; hashes={}
            def walk(mid):
                need(mid not in seen,'Repeated modifier dependency')
                seen.add(mid); m=ix['omod'][mid]; hashes[mid]=m['payloadSha256']
                need(not m['flags'] & (4|16) and not any(f['tag'] in ('ENAM','DNAM','FNAM','XNAM','VMAD') for f in m['fields']),'Conditional modifier')
                raw=field(m,'DATA'); children,ops,_=mod_data(m)
                pos=24+4*u32(raw,20); pos+=4+8*u32(raw,pos)
                need(all(raw[pos+i*7+4:pos+i*7+7]==b'\0\0\1' for i in range(len(children))),'Conditional include')
                for p in ops:
                    prop=p['property']
                    need(p['curve']=='00000000' and prop in ORTHOGONAL|{4,76},'Unsupported sustained modifier')
                    if prop in (4,76):
                        need(p['type']==1 and p['function']==1 and p['value2']==0,'Unsupported timing operation')
                        operations.append({'record':mid,'property':prop,'parameter':f32(raw,p['offset']+12)})
                for c in children:walk(c)
            walk(mid)
            need(len(operations)<=1 and all(o['property']==(4 if slot=='receiver' else 76) for o in operations),'Unresolved timing stacking')
            result.append({'root':mid,'editorId':editor,'slot':slotid,'childrenSlots':parents,'operations':operations,'recordHashes':hashes})
        choices[slot]=result
    return {'reference':primary,'choices':choices}

if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('cache',type=Path);a=p.parse_args()
    print(json.dumps(evaluate(a.cache),allow_nan=False))
