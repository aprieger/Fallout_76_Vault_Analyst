"""Read pinned native cache once for all three independent candidate adapters."""
import argparse,json
from pathlib import Path
from reference_10mm import load_pinned_reference_cache
from reference_expanded import evaluate as expanded
from reference_ballistic import evaluate as ballistic
from reference_specialized import evaluate as specialized
from reference_acquired_10mm import integrate
from reference_crippling import evaluate as crippling
if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('cache',type=Path);p.add_argument('--continuation',action='store_true');args=p.parse_args();cache=args.cache
    loaded=load_pinned_reference_cache(cache)
    result={'expanded':expanded(cache,loaded),'ballistic':ballistic(cache,loaded),'specialized':specialized(cache,loaded)}
    if args.continuation:
        result['10mm-acquired']=integrate(cache,loaded)
        result['crippling']=crippling(loaded[1],result['ballistic'],result['specialized'])
    print(json.dumps(result,sort_keys=True,separators=(',',':'),allow_nan=False))
