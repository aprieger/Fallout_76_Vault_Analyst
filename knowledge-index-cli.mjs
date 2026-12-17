// Optional build/research tool only. No shell, no runtime dependency or auto publication.
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const [command,...args]=process.argv.slice(2);
if(!['sync','index','query','pack','validate'].includes(command)){
  console.error('Usage: node knowledge-index-cli.mjs sync|index|query|pack|validate [arguments]');process.exitCode=2;
}else{
  const windows=process.platform==='win32', script=['pack','validate'].includes(command)?'compile_pack.py':'knowledge_index.py';
  const result=spawnSync(windows?'py':'python3',[...(windows?['-3']:[]),fileURLToPath(new URL(`./tools/game-data/${script}`,import.meta.url)),command,...args],{stdio:'inherit',windowsHide:true,shell:false});
  if(result.error){console.error('Python 3.10+ required for local knowledge compilation.');process.exitCode=1;}else process.exitCode=result.status??1;
}
