"""Capture MI-0 local regression evidence. Never reads game files or writes player state.
Run before and after applying MI-1; aggregate exports are optional. Logs stay local.
"""
import argparse
from datetime import datetime
import hashlib
import json
import os
import re
from pathlib import Path
import shutil
import subprocess
import sys
import time


REQUIRED_OUTPUTS = {'10mm-native', '10mm-native-roll', '10mm-quad-last-shot',
                    'catalog', 'handmade-base', 'handmade-native', 'reviewed-abstention'}
OPTIONAL_OUTPUTS = {f'{kind}-{scenario}' for kind in ('original', 'newer')
                    for scenario in ('standard', 'conditional')}
PASS_RESULTS = {'identical', 'identical-except-asOf'}


def reviewed_payload(raw):
    """Only the known unconfirmed-patch abstention may ignore its clock field."""
    value = json.loads(raw)
    if not isinstance(value, dict):
        raise ValueError('Expected reviewed query object')
    for key in ('certifiedLegalOptimum', 'definitiveGrade', 'installedPerformance',
                'installedGrade', 'reviewedResult'):
        if key not in value or value[key] is not None:
            raise ValueError('Reviewed query did not abstain')
    if (value.get('status') != 'reviewed-optimized-query' or
            value.get('productionEligible') is not False or
            value.get('blocker') != 'Active knowledge patch is not confirmed; no reviewed optimized grade or optimum'):
        raise ValueError('Unexpected reviewed abstention status')
    stamp = value.pop('asOf', None)
    if not isinstance(stamp, str) or not re.fullmatch(r'\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z', stamp):
        raise ValueError('Invalid asOf timestamp')
    datetime.fromisoformat(stamp.replace('Z', '+00:00'))
    return json.dumps(value, sort_keys=True, separators=(',', ':'), allow_nan=False)


def compare_outputs(before, after, previous, current):
    result = {}
    for name in sorted(REQUIRED_OUTPUTS | set(previous) | set(current)):
        if name not in REQUIRED_OUTPUTS | OPTIONAL_OUTPUTS:
            result[name] = 'unexpected-output'
            continue
        try:
            left = (before / (name + '.json')).read_bytes()
            right = (after / (name + '.json')).read_bytes()
            if (hashlib.sha256(left).hexdigest() != previous.get(name) or
                    hashlib.sha256(right).hexdigest() != current.get(name)):
                result[name] = 'missing-or-changed'
                continue
            if name == 'reviewed-abstention':
                # Check actual safety outcomes even when raw bytes match.
                equal = reviewed_payload(left) == reviewed_payload(right)
                result[name] = ('identical' if left == right else 'identical-except-asOf') if equal else 'missing-or-changed'
            else:
                result[name] = 'identical' if left == right else 'missing-or-changed'
        except (OSError, ValueError, TypeError):
            result[name] = 'missing-or-changed'
    return result


def verify_existing(before, after):
    old = json.loads((before / 'baseline.json').read_text(encoding='utf-8'))
    new = json.loads((after / 'baseline.json').read_text(encoding='utf-8'))
    result = compare_outputs(before, after, old['jsonOutputSha256'], new['jsonOutputSha256'])
    required = all(r.get('requiredCommandsPassed') is True and r.get('productionEligible') is False for r in (old, new))
    return {'comparison': result, 'comparisonPassed': all(v in PASS_RESULTS for v in result.values()),
            'requiredCommandsPassed': required, 'productionEligible': False,
            'verificationMode': 'existing-captured-reports', 'inventoryComparisonIncluded': any(n in OPTIONAL_OUTPUTS for n in result)}


def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--repo',type=Path,default=Path(__file__).resolve().parents[2]);p.add_argument('--output',type=Path,required=True)
    p.add_argument('--cache',type=Path);p.add_argument('--inventory',type=Path);p.add_argument('--newer-inventory',type=Path)
    p.add_argument('--install',action='store_true',help='Explicitly run npm ci before the locked build')
    p.add_argument('--compare',type=Path,help='Prior baseline report directory; exact comparison except verified abstention timestamp')
    p.add_argument('--verify-existing',action='store_true',help='Recheck two captured reports without rebuilding or writing files')
    a=p.parse_args();root=a.repo.resolve();out=a.output.resolve()
    if a.verify_existing:
        if not a.compare:p.error('--verify-existing requires --compare')
        result=verify_existing(a.compare.resolve(),out)
        print(json.dumps(result,sort_keys=True,indent=2))
        return 0 if result['requiredCommandsPassed'] and result['comparisonPassed'] else 1
    if not (root/'package.json').is_file():p.error('Repository root required')
    if out.exists():p.error('Use a new report directory')
    for q in (a.inventory,a.newer_inventory):
        if q is not None and not q.is_file():p.error('Inventory input is missing')
    out.mkdir(parents=True);steps={};outputs={}
    def run(name,cmd,*,capture_json=False,required=True):
        start=time.perf_counter();path=out/(name+('.json' if capture_json else '.log'))
        try:
            result=subprocess.run(cmd,cwd=root,stdout=subprocess.PIPE,stderr=subprocess.PIPE,timeout=600,check=False)
            path.write_bytes(result.stdout);(out/(name+'.stderr.log')).write_bytes(result.stderr)
            status='pass' if result.returncode==0 else 'failed'
            if capture_json and status=='pass':
                try:json.loads(result.stdout);outputs[name]=hashlib.sha256(result.stdout).hexdigest()
                except ValueError:status='invalid-json'
            steps[name]={'status':status,'required':required,'exitCode':result.returncode,'seconds':round(time.perf_counter()-start,3)}
        except (OSError,subprocess.TimeoutExpired) as exc:
            steps[name]={'status':'not-completed','required':required,'error':type(exc).__name__}
        print(name+': '+steps[name]['status'],flush=True)
        return steps[name]['status']=='pass'
    npm=shutil.which('npm.cmd' if os.name=='nt' else 'npm');node=shutil.which('node')
    if npm is None or node is None:p.error('Install Node 22 and npm')
    def meta(cmd):
        try:return subprocess.check_output(cmd,cwd=root,stderr=subprocess.DEVNULL,timeout=30).decode().strip()
        except (OSError,subprocess.SubprocessError):return None
    head=meta(['git','rev-parse','HEAD']);dirty=meta(['git','status','--porcelain'])
    install_ok=run('locked-install',[npm,'ci']) if a.install else False
    if not a.install:steps['locked-install']={'status':'not-run','required':True,'reason':'Use --install for locked acceptance'}
    build_ok=run('build',[npm,'run','build'])
    run('node-tests',[npm,'test']);run('python-tests',[sys.executable,'-m','unittest','discover','-s','tools/game-data','-v'])
    if build_ok:
        cli=[node,'weapon-preview-cli.mjs'];run('catalog',cli+['--catalog'],capture_json=True)
        run('10mm-quad-last-shot',cli+['--weapon','weapon:10mm-pistol','45','effect:w:1:quad','effect:w:2:last-shot','standard'],capture_json=True)
        run('handmade-base',cli+['--weapon','weapon:handmade-rifle','45','standard'],capture_json=True)
        for name,path in [('original',a.inventory),('newer',a.newer_inventory)]:
            if path:
                for scenario in ('standard','conditional'):run(name+'-'+scenario,cli+['--inventory',str(path.resolve()),scenario],capture_json=True)
            else:steps[name+'-inventory']={'status':'not-run','required':False,'reason':'No local input supplied'}
        run('reviewed-abstention',[node,'weapon-certification.mjs','--reviewed','weapon:10mm-pistol','45','scenario:exploration','optimization:10mm','effect:w:1:quad','effect:w:2:last-shot'],capture_json=True)
        if a.cache and a.cache.is_dir():
            for name,tail in [('10mm-native',['00004822','45']),('10mm-native-roll',['00004822','45','effect:w:1:quad','effect:w:2:last-shot']),('handmade-native',['00113854','45'])]:
                run(name,[node,'weapon-certification.mjs',str(a.cache.resolve()),'--optimize',*tail],capture_json=True)
        else:steps['native-reference']={'status':'not-run','required':True,'reason':'Pinned native cache not supplied'}
    comparison={}
    if a.compare:
        previous=json.loads((a.compare/'baseline.json').read_text(encoding='utf-8'))['jsonOutputSha256']
        comparison=compare_outputs(a.compare,out,previous,outputs)
    # All output stays local; metadata deliberately omits paths, character names and inventory rows.
    report={'schemaVersion':1,'head':head,'dirtyFileCount':None if dirty is None else len(dirty.splitlines()),'node':meta([node,'--version']),'python':sys.version.split()[0], 'compiler':meta([node,'node_modules/typescript/bin/tsc','--version']),'platform':sys.platform,'steps':steps,'jsonOutputSha256':outputs,'comparison':comparison,'productionEligible':False}
    report['requiredCommandsPassed']=all(s['status']=='pass' for s in steps.values() if s['required']) and install_ok and build_ok
    report['comparisonPassed']=not a.compare or bool(comparison) and all(x in PASS_RESULTS for x in comparison.values())
    (out/'baseline.json').write_text(json.dumps(report,sort_keys=True,indent=2)+'\n',encoding='utf-8')
    print('Required commands passed: '+str(report['requiredCommandsPassed'])+'; comparison passed: '+str(report['comparisonPassed']))
    return 0 if report['requiredCommandsPassed'] and report['comparisonPassed'] else 1

if __name__=='__main__':sys.exit(main())
