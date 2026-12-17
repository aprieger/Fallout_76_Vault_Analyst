"""Create a source-only project ZIP; no cache, private inventory, Git history or build products."""
import argparse
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED

ROOT = Path(__file__).resolve().parents[1]
DIRS = ('.github', 'src', 'web', 'data', 'docs', 'evidence', 'tests', 'test-fixtures', 'tools')
ROOT_FILES = {'.gitignore', '.gitattributes', 'package.json', 'package-lock.json', 'tsconfig.json'}
SUFFIXES = {'.md', '.mjs', '.js', '.ts', '.py', '.ps1', '.json', '.css', '.html', '.yml', '.yaml', '.sql'}
GENERATED = {'src/catalog.ts', 'src/gear-data.ts'}

def eligible(path):
    rel = path.relative_to(ROOT)
    if path.is_symlink() or not path.is_file() or any(p in {'__pycache__', 'node_modules', 'private', 'knowledge-cache', 'dist', 'reports', '.git'} for p in rel.parts):
        return False
    if any(part.startswith('.env') or '.private.' in part or part.endswith('.local.json') for part in rel.parts):
        return False
    if rel.as_posix() in GENERATED:
        return False
    if len(rel.parts) == 1:
        return path.name in ROOT_FILES or path.suffix in {'.md', '.mjs'}
    return rel.parts[0] in DIRS and path.suffix in SUFFIXES

def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('output', type=Path, help='New .zip path (never overwrite)')
    args = p.parse_args()
    out = args.output.resolve()
    if out.suffix.lower() != '.zip' or out.exists():
        p.error('Use a new .zip output path')
    files = [f for f in ROOT.iterdir() if eligible(f)]
    for d in DIRS:
        files.extend(f for f in (ROOT/d).rglob('*') if eligible(f))
    files = sorted(set(files))
    out.parent.mkdir(parents=True, exist_ok=True)
    with ZipFile(out, 'x', ZIP_DEFLATED, compresslevel=9) as z:
        for f in files:
            z.write(f, 'Fallout_76_Vault_Analyst/' + f.relative_to(ROOT).as_posix())
    print(f'{len(files)} files, {sum(f.stat().st_size for f in files):,} source bytes -> {out.stat().st_size:,} ZIP bytes')

if __name__ == '__main__':
    main()
