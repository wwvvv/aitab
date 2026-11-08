// Local-only Docker Desktop reader preview. Uses the existing database and accounts.
import {readFile} from 'node:fs/promises';
import {createRuntime} from '../webos/ddli-lite/src/runtime.mjs';
import {loadItab2331Defaults} from '../webos/ddli-lite/src/itab-2331-defaults.mjs';
import {loadItab2331} from '../webos/ddli-lite/src/itab-2331.mjs';
import {startLocalServer} from '../webos/ddli-lite/src/local-server.mjs';
import {createLightReadAssets} from '../webos/ddli-lite/src/lightread-assets.mjs';
const config=JSON.parse(await readFile('/run/ddli/config.json','utf8'));
if(config.DDLI_LITE_CONTAINER!=='reader'||config.DDLI_LITE_MODE!=='local'||config.DDLI_LITE_ORIGIN!=='http://127.0.0.1:18139')throw Error('READER_CONTAINER_CONFIG_INVALID');
const directory='/app/vendor/itab-2.3.31';
const inventory=JSON.parse(await readFile('/run/ddli/original-inventory.json','utf8'));
let runtime,server;
try{
 const initialDesktop=await loadItab2331Defaults(directory);
 const itabHandler=await loadItab2331({directory,inventory,origin:config.DDLI_LITE_ORIGIN});
 const lightread=createLightReadAssets('/run/ddli/lightread');
 const nativeHandler=async request=>(await lightread(request))||itabHandler(request);
 runtime=await createRuntime({env:config,initialDesktop,notesV2:true,historyRestore:true});
 server=await startLocalServer({runtime,nativeHandler,host:'0.0.0.0',port:18139});
 console.log(JSON.stringify({ready:true,origin:config.DDLI_LITE_ORIGIN}));
 const stop=async()=>{await server.close();await runtime.close();};
 process.once('SIGINT',()=>{stop().catch(console.error)});
 process.once('SIGTERM',()=>{stop().catch(console.error)});
}catch(error){if(server)await server.close();if(runtime)await runtime.close();console.error('READER_PREVIEW_START_FAILED',error.code||error.message);process.exitCode=1;}
