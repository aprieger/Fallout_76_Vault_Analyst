"""Copy current pinned native research files from a full local backup to a new cache.
No overwrite, no deletion; does not publish game data. Preserve the original backup.
"""
import argparse
import hashlib
import json
import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
METADATA = ('startup/buildinfo.txt/buildinfo.txt', 'startup/archive-lists.txt/archive-lists.txt', 'startup/hashinfo.txt/hashinfo.txt')

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('source', type=Path)
    parser.add_argument('destination', type=Path)
    args = parser.parse_args()
    source, destination = args.source.resolve(), args.destination.resolve()
    if not source.is_dir() or destination.exists() or source in destination.parents or destination in source.parents:
        parser.error('Use an existing source cache and a new, separate destination directory')
    manifest = json.loads((ROOT/'data/native-evidence-handoff-sha256.json').read_text(encoding='utf-8'))
    files = []
    for name, digest in sorted(manifest.items()):
        rel = Path(name)
        if len(rel.parts) != 2 or rel.parts[0] != 'knowledge-cache' or rel.suffix not in ('.json', '.zip'):
            raise ValueError('Unexpected manifest path')
        rel = Path(rel.name)
        f = source/rel
        if not f.is_file() or hashlib.sha256(f.read_bytes()).hexdigest() != digest:
            raise ValueError('Missing or changed pinned cache file: '+str(rel))
        files.append(rel)
    files.extend(Path(name) for name in METADATA if (source/name).is_file())
    destination.mkdir(parents=True, exist_ok=False)
    for rel in files:
        target = destination/rel
        target.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(source/rel, target)
    print(f'Copied {len(files)} files ({sum((destination/f).stat().st_size for f in files):,} bytes). Original unchanged.')

if __name__ == '__main__':
    main()
