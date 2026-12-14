"""Reuse one verified ESM/curve cache for the three existing reference evaluators."""
import argparse
import json
from pathlib import Path
from reference_10mm import load_pinned_reference_cache, evaluate_loaded as pistols
from reference_base import evaluate_loaded as base
from reference_effects import evaluate_loaded as effects


def evaluate(cache):
    loaded = load_pinned_reference_cache(cache)
    return {'base': base(loaded), 'effects': effects(loaded), 'pistols': pistols(cache, loaded)}


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('cache', type=Path)
    args = parser.parse_args()
    print(json.dumps(evaluate(args.cache), allow_nan=False))
