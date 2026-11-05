import {readFile,lstat,realpath} from 'node:fs/promises'
import path from 'node:path'
import {createHash} from 'node:crypto'
import {createIconMirror,classifyIcon,mirrorableUrl} from '../src/itab-icons.mjs'
const sha=bytes=>createHash('sha256').update(bytes).digest('hex')
const fail=code=>{throw Error(code)}
async function readRegular(root,relative){
 const file=path.resolve(root,relative)
 if(!file.startsWith(root+path.sep)||await realpath(file)!==file||!(await lstat(file)).isFile())fail('ICON_SOURCE_INDIRECT')
 return readFile(file)
}
// Only the manifest and its reviewed raster/SVG references are eligible; no directory copy.
export async function readIconDelivery(directory,origin){
 const root=await realpath(directory),manifestBytes=await readRegular(root,'manifest.json')
 const manifest=JSON.parse(manifestBytes.toString('utf8'))
 if(!manifest||typeof manifest!=='object'||Array.isArray(manifest)||Object.getPrototypeOf(manifest)!==Object.prototype)fail('ICON_MANIFEST_INVALID')
 const entries=Object.entries(manifest),files=new Map()
 if(!entries.length)fail('ICON_MANIFEST_EMPTY')
 let totalBytes=0
 for(const [url,name]of entries){
  if(!mirrorableUrl.test(url.replace(/ /g,'%20'))||typeof name!=='string'||!/^[a-f0-9]{32}\.(?:svg|png|jpg|webp|gif|ico)$/.test(name)||
    name.split('.')[0]!==sha(url).slice(0,32)||files.has(name))fail('ICON_MANIFEST_INVALID')
  const bytes=await readRegular(root,'files/'+name)
  if(classifyIcon(bytes)!==name.split('.').pop())fail('ICON_CONTENT_INVALID')
  files.set(name,bytes);totalBytes+=bytes.length
 }
 const mirror=createIconMirror({manifest,directory:root,origin})
 return {manifestBytes,files,mirror,summary:{manifestSHA256:sha(manifestBytes),files:files.size,bytes:totalBytes}}
}
