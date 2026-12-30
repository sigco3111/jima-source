import {createHash} from 'node:crypto'
import {readdir,readFile,writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'

// Storage and workers are optional in private browsing and file copies.
export const registerCache=`if(isSecureContext&&location.protocol!=='file:'&&'serviceWorker' in navigator){
  addEventListener('load',()=>navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'})
    .catch(()=>{}),{once:true})
}`

// This function is emitted as the complete worker. Keep the cache scoped to
// this game even when other projects share its github.io origin.
function pagesWorker(){
  const root=self.registration.scope
  const name='jima-game:'+root
  const manifest=root+'release.json',entry=root+'index.html'
  let pending

  // On-demand engine files only. The model loader owns its own weight cache.
  const runtime='https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1/dist/'
  const engine=new Map([
    ['transformers.min.js','qlACtw54l5jaJj9fmcYr0+j80MEZJYpJPEDBgGSDZfo='],
    ['ort-wasm-simd-threaded.jsep.mjs','CPuG7EM8eL+wMsXYSmi46OWo2BJo+jniQxQXmldnpbk='],
    ['ort-wasm-simd-threaded.jsep.wasm','xGZV6KlK/EUzjUyyuEBHX4jlAS1SRQmRblBQecAL+jk=']
  ].map(([path,hash])=>[runtime+path,'sha256-'+hash]))
  engine.set('https://cdn.jsdelivr.net/npm/kokoro-js@1.2.1/dist/kokoro.web.js',
    'sha256-YGdxL+TEPNs2x2L4YKWrjZbqHZyIgkZkOOufPQ0gvo8=')
  async function loadEngine(url,integrity){
    const cache=await caches.open('jima-runtime:'+root+runtime).catch(()=>null)
    const hit=await cache?.match(url)
    if(hit)return hit
    const file=await fetch(url,{integrity,credentials:'omit',referrerPolicy:'no-referrer'})
    if(cache&&file.ok)await cache.put(url,file.clone()).catch(()=>{})
    return file
  }

  async function update(cache){
    // One small, revalidated request on return. A bad connection should
    // still let the player reach the cached title.
    const response=await fetch(manifest,{cache:'no-cache',signal:AbortSignal.timeout(4000)})
    if(!response.ok)throw Error('Release unavailable')
    const body=await response.text()
    const saved=await (await cache.match(manifest))?.text()
    const present=new Set((await cache.keys()).map(key=>key.url))
    const files=JSON.parse(body)
    if(!files['index.html'])throw Error('Missing entry')
    const previous=saved?JSON.parse(saved):{}
    const changed=[]
    for(const [path,integrity] of Object.entries(files)){
      const url=new URL(path,root).href
      if(!url.startsWith(root)||url!==root+path)throw Error('Outside game')
      const found=present.delete(url)
      if(previous[path]!==integrity||!found)
        changed.push(new Request(url,{integrity,cache:'no-cache'}))
    }
    if(!changed.length&&body===saved)return
    // Include the manifest itself in the same atomic batch. If Pages is
    // between deployments or any file fails integrity, keep the old set.
    const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(body))
    const integrity='sha256-'+btoa(String.fromCharCode(...new Uint8Array(hash)))
    changed.push(new Request(manifest,{integrity,cache:'no-cache'}))
    await cache.addAll(changed)
    present.delete(manifest)
    await Promise.all([...present].map(url=>cache.delete(url)))
  }
  function refresh(cache){
    return pending??=update(cache).finally(()=>{pending=undefined})
  }
  self.addEventListener('install',event=>event.waitUntil(caches.open(name).then(refresh)))
  self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()))
  self.addEventListener('fetch',event=>{
    const request=event.request
    if(request.method!=='GET'||request.headers.has('range'))return
    if(request.mode==='cors'&&engine.has(request.url)){
      event.respondWith(loadEngine(request.url,engine.get(request.url)))
      return
    }
    if(!request.url.startsWith(root))return
    const url=request.url.split('?')[0]
    const opening=request.mode==='navigate'&&(url===root||url===entry)
    event.respondWith((async()=>{
      try{
        const cache=await caches.open(name)
        if(opening)await refresh(cache).catch(()=>{})
        const hit=await cache.match(opening?entry:request.url)
        if(hit)return hit
      }catch{ /* Storage access can change between visits. */ }
      return fetch(request)
    })())
  })
}

/** Call after writing the entire Pages folder. Model downloads are opt-in
 * and managed independently by the inference runtime. */
export async function writeCache(dir){
  const root=dir instanceof URL?fileURLToPath(dir):dir
  const files={}
  async function collect(folder,prefix){
    const items=await readdir(folder,{withFileTypes:true})
    for(const item of items.sort((a,b)=>a.name<b.name?-1:1)){
      if(item.name.startsWith('.'))continue
      const path=join(folder,item.name),url=prefix+encodeURIComponent(item.name)
      if(item.isDirectory()){
        if(!['models','edge'].includes(url))await collect(path,url+'/')
      }else if(item.isFile()&&url!=='sw.js'&&/\.(html|css|m?js|webp|png|ico|svg|flac|ogg|mp3|webmanifest)$/i.test(url)){
        files[url]='sha256-'+createHash('sha256').update(await readFile(path)).digest('base64')
      }
    }
  }
  await collect(root,'')
  if(!files['index.html'])throw Error('Build index.html before generating the game cache.')
  await writeFile(join(root,'release.json'),JSON.stringify(files)+'\n')
  await writeFile(join(root,'sw.js'),'('+pagesWorker.toString().replaceAll('\r\n','\n')+')()\n')
}
