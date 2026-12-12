# Phase 7.3.4 research curve normalization
Use Python 3.10+ from the repository root:

```powershell
py -3 tools/game-data/normalize_curves.py --weap knowledge-cache/weap-1.7.28.16.json --curv knowledge-cache/curv-1.7.28.16.json --archive knowledge-cache/curves-1.7.28.16.zip --output knowledge-cache/curve-links-1.7.28.16.json
```

Reads existing snapshots and ZIP without extracting or modifying source files. Exact x=45/50 point values only; no extrapolation or interpolation. Unverified archive override order, binary field semantics, damage channels and runtime behavior prevent production use. Keep output local. The ZIP is user-supplied and not cryptographically bound to the ESM. All results research-only. Tested with actual supplied snapshots and archive on Linux; Windows not yet tested. Existing TypeScript engine unchanged.
