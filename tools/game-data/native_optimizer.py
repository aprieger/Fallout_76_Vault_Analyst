"""Pinned native inputs for the shared ordinary-mod research optimizer.
No inventory required. Candidate graph is deliberately not a legality claim.
"""
import argparse,json,collections
from pathlib import Path
from reference_10mm import VERSION,MASTER,load_pinned_reference_cache,mod_data,need
from reference_base import decode_base_reference
from reference_expanded import choice
from reference_acquired_10mm import integrate,verify_manifest
from weapon_registry import discover,read_population,query,trace_modifier

# Ordinary attachment slots in the current decoded gun layout. Other slots
# remain explicitly outside this projection, not assumed empty or irrelevant.
ORDINARY={'00024004','0002249D','0002249F','0005D4D7','00022499','0002249C','00114364'}

def scope_reflex_projection(ix, root, trace):
    # Exact local proof only: conditional on successful attachment, the two
    # current reflex roots have handling/keyword operations and no direct
    # physical shot, capacity or cycle operand. FNAM is NOT resolved as legality.
    if root not in ('001F6650','00524441'):return trace
    t=trace_modifier(ix,root);a,b=t['records']
    need(a['metadata']=={'FNAM':['7b370200']} and a['fnamLinks']==[{'formId':'0002377B','keywordEditorId':'if_ScopeAny'}] and a['includes']==[{'formId':'005249E6','flags':[0,0,1]}] and b['formId']=='005249E6' and not b['metadata'] and not b['includes'] and not a['enchantments'] and not b['enchantments'],'Unexpected reflex scope graph')
    need([(o['property'],o['type'],o['function']) for o in a['operations']]==[(72,1,0)] and [(o['property'],o['type'],o['function']) for o in b['operations']]==[(49,1,0),(47,1,1),(102,1,1),(83,1,1),(30,1,1),(97,1,1),(29,1,1),(31,4,2)] and all(o['curve']=='00000000' for r in (a,b) for o in r['operations']),'Unexpected reflex scope operation')
    return {**trace,'blocker':None,'operations':[],'recordHashes':{r['formId']:r['hash'] for r in (a,b)},'conditionalProjection':'FNAM unresolved; no direct shot/cycle operand if attached in ideal scenario'}

def build(cache,form,level,*,loaded=None,registry=None):
    verify_manifest(cache)
    loaded=loaded if loaded is not None else load_pinned_reference_cache(cache);_,ix,tables,archive=loaded
    reg=registry if registry is not None else discover(read_population(cache,VERSION,MASTER));q=query(reg,form);w=q['weapon']
    need(level in w['levels'],'Unsupported exact native level')
    ref=decode_base_reference(ix,tables,{'equipmentId':'fo76:weap:'+form,'formId':form,'editorId':w['editorId'],'level':level,'count':0})
    del ref['ownedRecords']
    need(ref['status']=='reference-only' and ref['template'] is not None,'Unresolved native base reference')
    defaults={mod_data(ix['omod'][m['formId']])[2]:m['formId'] for m in ref['template']['includes']}
    need(len(defaults)==len(ref['template']['includes']) and set(defaults)==ORDINARY,'Unsupported ordinary template layout')
    # Do not infer legality from the broad registry. Recipe links are a distinct
    # candidate population; other weapons use a narrow exact target population.
    acquired=integrate(cache,loaded,verify=False) if form=='00004822' else None
    candidates={m['formId']:m for m in q['candidates']}
    roots=[]
    if acquired:
        for r in acquired['roots']:
            m=candidates[r['root']];need(m['hash']==r['localTrace']['rootHash'] and m['slot']==r['slot'],'Registry/acquisition mismatch')
            roots.append({'mod':m,'trace':scope_reflex_projection(ix,r['root'],r['localTrace']),'recipeLinks':r['recipeLinks']})
    else:
        for m in q['candidates']:
            if m['kind']!='WEAP' or m['slot'] not in ORDINARY or m['relationship']=='untargeted-slot':continue
            if m['formId'] not in defaults.values() and (m['flags']&(4|16|256) or m['editorId'].lower().startswith(('zzz','deprecated','testaudio','babylon')) or m['slot']=='00114364'):continue
            c=choice(ix,m['formId'],defaults[m['slot']],m['slot'],ballistic=True,ammo=ref['raw']['ammoFormId'],changed_layout=True)
            roots.append({'mod':m,'trace':c,'recipeLinks':[]})
    included={r['mod']['formId'] for r in roots}
    need(set(defaults.values())<=included,'Missing factory root')
    excluded=[m for m in q['candidates'] if m['formId'] not in included]
    omitted=collections.Counter(m['relationship'] for m in excluded)
    def category(m):
        if m['kind']!='WEAP':return 'collection-header'
        if m['slot'] not in ORDINARY:return 'outside-modeled-ordinary-slots'
        if m['flags']&(4|16|256) or m['editorId'].lower().startswith(('zzz','deprecated','testaudio','babylon')):return 'retired-or-template-marker'
        return 'unreviewed-active-ordinary-header'
    classes=collections.Counter(category(m) for m in excluded)
    active=[m for m in excluded if category(m)=='unreviewed-active-ordinary-header']
    # Exact root co-occurrence evidence from non-inherited, unconditional
    # native templates only. Do not assume omitted slots or player access.
    templates_seen=[]
    for t in w['templates']:
        inc=t['includes'];mids=[m['formId'] for m in inc]
        if t['parent']!=-1 or t['properties'] or not mids or not all(m['flags']==[0,0,1] for m in inc) or not set(mids)<=included:continue
        chosen={candidates[m]['slot']:m for m in mids}
        if len(chosen)!=len(mids):continue
        templates_seen.append({'fieldIndex':t['fieldIndex'],'default':t['default'],'keywords':t['keywords'],'levelMin':t['levelMin'],'levelMax':t['levelMax'],'roots':chosen,'allModeledSlotsPresent':set(chosen)==ORDINARY,'playerObtainable':None,'configurationLegal':None})
    evidence={'omittedHeaderClasses':dict(classes),'unreviewedActiveOrdinaryBySlot':dict(collections.Counter(m['slot'] for m in active)),'unreviewedNonAppearanceRoots':[{'formId':m['formId'],'editorId':m['editorId'],'slot':m['slot']} for m in active if m['slot']!='00114364'],'templateCooccurrence':templates_seen}
    if acquired:
        # Exact script name and object properties are present in MGEF VMAD;
        # no inference of script semantics from their names.
        recon=trace_modifier(ix,'001F662D'); evidence['recon']=recon
        evidence['recipeRowsWithCTDA']=sum(bool(r['conditions']) for r in acquired['recipeReview']['recipes'])
        evidence['recipeRowsWithoutCTDA']=sum(not r['conditions'] for r in acquired['recipeReview']['recipes'])
    # Preserve external population as an explicit completeness blocker.
    return {'schemaVersion':1,'version':VERSION,'masterSha256':MASTER,'archiveSha256':archive,'snapshotHashes':q['snapshotHashes'],'reference':ref,'defaults':defaults,'nativeRootSlots':w['rootSlots'],'roots':roots,'discoveredCandidates':len(q['candidates']),'omittedByRelationship':dict(omitted),'structuralEvidence':evidence,'unresolvedTemplateIds':q['unresolvedTemplateIds'],'populationSource':'recipe-linked-active-or-factory' if acquired else 'target-matched-ordinary-nonappearance-plus-factory','recipeCount':acquired['recipeReview']['recipeCount'] if acquired else 0,'populationComplete':False,'productionEligible':False}

if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('cache',type=Path);p.add_argument('form');p.add_argument('level',type=int);a=p.parse_args()
    print(json.dumps(build(a.cache,a.form.upper(),a.level),sort_keys=True,separators=(',',':'),allow_nan=False))
