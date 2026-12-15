"""Read pinned native cache once for all three independent candidate adapters."""
import argparse,json
from pathlib import Path
from reference_10mm import load_pinned_reference_cache
from reference_expanded import evaluate as expanded
from reference_ballistic import evaluate as ballistic
from reference_specialized import evaluate as specialized
if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('cache',type=Path);cache=p.parse_args().cache
    loaded=load_pinned_reference_cache(cache)
    print(json.dumps({'expanded':expanded(cache,loaded),'ballistic':ballistic(cache,loaded),'specialized':specialized(cache,loaded)},sort_keys=True,separators=(',',':'),allow_nan=False))
