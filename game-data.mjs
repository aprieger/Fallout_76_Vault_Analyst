// Optional CLI wrapper; no shell, no automatic installs or execution of external tools.
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const windows = process.platform === 'win32';
const result = spawnSync(windows ? 'py' : 'python3', [...(windows ? ['-3'] : []), fileURLToPath(new URL('./tools/game-data/acquire.py', import.meta.url)), ...process.argv.slice(2)], {stdio:'inherit', windowsHide:true, shell:false});
if(result.error){console.error('Game data acquisition requires Python 3.10+ (Windows py launcher). See tools/game-data/README.md.');process.exitCode=1;}else{process.exitCode=result.status??1;}
