import test from 'node:test'
import assert from 'node:assert/strict'
import {Group,Mesh,ShaderMaterial} from 'three'
import {POOL,ground,inletTrail} from '../src/map.ts'
import {Boundaries,floor} from '../src/walk.ts'
import {returnEye} from '../src/return-site.ts'
import {returnPool} from '../src/storm-pool.ts'
import type {World} from '../src/world.ts'

test('the original wake sightline meets the storm eye over open water',()=>{
  const {x,z,rx,rz}=returnEye
  const yaw=-.066
  assert.ok(Math.abs((x-POOL.x)*Math.cos(yaw)-(z-POOL.z)*Math.sin(yaw))<.015)
  assert.ok(Math.abs(Math.hypot(x-POOL.x,z-POOL.z)-6.6)<.05)
  for(let j=0;j<=16;j++)for(let i=0;i<72;i++){
    const angle=i*Math.PI/36,r=3.08*j/16
    assert.ok(ground(x+r*rx*Math.cos(angle),z+r*rz*Math.sin(angle))<-.12)
  }
  const bounds=new Boundaries(),[a,b]=inletTrail[0]
  const dx=(POOL.x-a)/50,dz=(POOL.z-b)/50
  for(let i=0;i<50;i++){
    const u=a+dx*i,v=b+dz*i
    const [nx,nz]=bounds.move(u,v,dx,dz,floor(u,v))
    assert.ok(Math.hypot(nx-u-dx,nz-v-dz)<1e-6)
  }
})

for(const small of [false,true]){
  test(`the ${small?'light':'full'} pool sleeps on entry, reuses static meshes and returns to stillness`,()=>{
    const root=new Group()
    let still=false
    const step=returnPool({root} as World,()=>still,small)
    step(15,0,0)
    assert.equal(root.children.length,0)
    step(17,1,0)
    const pool=root.children[0]
    assert.ok(pool.visible)
    assert.deepEqual(pool.position.toArray(),[returnEye.x,0,returnEye.z])
    const layers=pool.children
    assert.equal(layers.length,3)
    let tris=0
    for(const m of layers){
      assert.ok(m instanceof Mesh&&m.material instanceof ShaderMaterial)
      assert.ok(m.renderOrder> -2&&m.material.transparent&&!m.material.depthWrite)
      assert.ok(m.material.forceSinglePass)
      const g=m.geometry,n=g.attributes.position.count
      for(const k of Object.keys(g.attributes)){
        assert.equal(g.attributes[k].count,n)
        assert.ok(g.attributes[k].array.every(Number.isFinite))
      }
      assert.ok(g.index.array.every((i:number)=>i>=0&&i<n))
      tris+=g.index.count/3
    }
    assert.ok(tris<(small?7400:24500))
    const face=layers[0]
    assert.ok(face instanceof Mesh&&face.material instanceof ShaderMaterial)
    const u=face.material.uniforms
    assert.equal(u.clock.value,17)
    assert.equal(u.bloom.value,0)
    let previous=0
    for(let i=0;i<360;i++){
      step(17+i/60,1,i/360)
      assert.ok(u.bloom.value>=previous&&u.bloom.value<=1)
      previous=u.bloom.value
    }
    step(23,1,1)
    assert.equal(pool.visible,false)
    still=true
    step(27,1,0)
    const held=u.clock.value
    step(87,1,0)
    assert.equal(u.clock.value,held)
    assert.equal(u.bloom.value,0)
    assert.equal(root.children.length,1)
    assert.equal(pool.visible,true)
    assert.equal(root.children[0],pool)
    step(99,0,0)
    assert.equal(pool.visible,false)
  })
}
