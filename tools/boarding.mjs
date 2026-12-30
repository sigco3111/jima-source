import {build} from 'esbuild'
import {fileURLToPath} from 'node:url'

// The render thread already owns the lighting tables. The worker omits them.
export async function castDefine(enabled=false,pages=false){
  const worker=enabled?(await build({
    absWorkingDir:fileURLToPath(new URL('..',import.meta.url)),
    entryPoints:['src/cast-worker.ts'],bundle:true,write:false,minify:true,
    target:'es2022',format:'iife',legalComments:'inline',charset:'utf8',
    define:{__BUFFER_WORKER__:'true',__PAGES__:String(pages),__PUBLIC__:String(pages)}
  })).outputFiles[0].text:''
  return {__PAGES__:String(pages),__CAST_WORKER__:JSON.stringify(worker),__BUFFER_WORKER__:'false'}
}
