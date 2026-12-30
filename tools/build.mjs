/** Build only the shareable player and approved browser media. */
import {build} from 'esbuild'
import {readFile,writeFile,copyFile,mkdir,stat,readdir} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {escapeScript,gamePage} from './page.mjs'
import {castDefine} from './boarding.mjs'
import {writeCache,registerCache} from './pages-cache.mjs'

process.chdir(fileURLToPath(new URL('..',import.meta.url)))
const dir='dist'
await mkdir(dir,{recursive:true})
const names=['first-light.flac','ocean.flac','village.flac','houses.flac','key.flac','ray.flac','storm.flac','opening.mp4','opening.vtt']
const files=Object.fromEntries(names.map(n=>[n,'media/'+n]))
const expected=new Set([...Object.keys(files),'index.html','.nojekyll','sw.js','release.json'])
for(const name of await readdir(dir))if(!expected.has(name))throw Error('Unexpected deployment file '+name)
const {outputFiles:[js]}=await build({
  entryPoints:['src/main.ts'],bundle:true,minify:true,write:false,
  target:'es2022',format:'iife',legalComments:'inline',charset:'utf8',
  loader:{'.webp':'dataurl','.mp3':'dataurl'},
  define:{__DEV__:'false',__PUBLIC__:'true',
    __HIGH_TIDE__:JSON.stringify(await readFile('media/title.flac','base64')),
    ...await castDefine(true,true),__REEL__:'""',__DUB__:'""'}
})
const splash='data:image/webp;base64,'+await readFile('art/concepts/first-stars.webp','base64')
const license=await readFile('node_modules/three/LICENSE','utf8')
const attribution=await readFile('tools/player-notices.txt','utf8')
if(/-->|studio\/|src\/|work\/|credits\.txt/i.test(attribution))throw Error('Check player notices')
const media='<meta name="jima-crossing" content="4k"><meta name="jima-score" content="first-light">'
const html=gamePage(escapeScript(js.text),license+'\n'+attribution,splash)
  .replace('</head>',media+'<meta name="referrer" content="no-referrer"><meta name="robots" content="noindex"></head>')
  .replace('</body>','<script>'+registerCache+'</script></body>')
for(const [dest,path] of Object.entries(files)){
  const info=await stat(path)
  if(!info.isFile()||!info.size||info.size>100*1024*1024)throw Error('Check '+path)
  await copyFile(path,dir+'/'+dest)
}
await writeFile(dir+'/index.html',html)
await writeFile(dir+'/.nojekyll','')
await writeCache(dir)
console.log('Built',dir,'·',Buffer.byteLength(html),'bytes of HTML')
