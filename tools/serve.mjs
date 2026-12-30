/** Serve just the built player on loopback, including byte ranges for the opening. */
import {createServer} from 'node:http'
import {createReadStream,existsSync,statSync} from 'node:fs'
import {pipeline} from 'node:stream'

const root=new URL('../dist/',import.meta.url)
if(!existsSync(new URL('index.html',root)))throw Error('Run pnpm build first.')
const types={html:'text/html; charset=utf-8',js:'text/javascript',json:'application/json',
  mp4:'video/mp4',vtt:'text/vtt; charset=utf-8',flac:'audio/flac'}
const server=createServer((req,res)=>{
  const stop=(status,headers={})=>res.writeHead(status,headers).end()
  if(!['GET','HEAD'].includes(req.method))return stop(405,{Allow:'GET, HEAD'})
  const path=req.url.split('?')[0]
  const name=path==='/'?'index.html':path.slice(1)
  if(!/^[a-z-]+\.(html|js|json|mp4|vtt|flac)$/.test(name))return stop(404)
  const file=new URL(name,root)
  const stat=statSync(file,{throwIfNoEntry:false})
  if(!stat?.isFile())return stop(404)
  const size=stat.size
  let start=0,end=size-1
  const range=req.headers.range
  if(range){
    const match=/^bytes=(\d*)-(\d*)$/.exec(range)
    if(!match||!(match[1]||match[2]))return stop(416,{'Content-Range':'bytes */'+size})
    start=match[1]?Number(match[1]):Math.max(0,size-Number(match[2]))
    if(match[1]&&match[2])end=Math.min(end,Number(match[2]))
    if(start>end)return stop(416,{'Content-Range':'bytes */'+size})
    res.setHeader('Content-Range','bytes '+start+'-'+end+'/'+size)
  }
  res.writeHead(range?206:200,{'Content-Type':types[name.split('.')[1]],
    'Content-Length':end-start+1,'Accept-Ranges':'bytes','Cache-Control':'no-cache'})
  if(req.method==='HEAD')return res.end()
  pipeline(createReadStream(file,{start,end}),res,()=>{})
})
server.listen(Number(process.env.PORT??4173),'127.0.0.1',()=>{
  console.log('JIMA · http://127.0.0.1:'+server.address().port+'/')
})
