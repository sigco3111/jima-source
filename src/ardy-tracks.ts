// Core27 FK in metres. +X is the actor's left, +Y up, +Z forward.
// Rotation and joint order follow the animation pipeline.
export type ArdyVec=[number,number,number]
export type ArdyQuat=[number,number,number,number]
export type ArdySide={
  clavicle:ArdyVec,shoulder:ArdyVec,elbow:ArdyVec,wrist:ArdyVec,
  hand:ArdyQuat,palm:ArdyVec,forward:ArdyVec,
  hip:ArdyVec,knee:ArdyVec,ankle:ArdyVec,toe:ArdyVec,
  heelContact:boolean,toeContact:boolean
}
export type ArdyPose={
  left:ArdySide,right:ArdySide,root:ArdyVec,yaw:number,chest:ArdyQuat,head:ArdyQuat,
  positions:ArdyVec[],rotations:ArdyQuat[]
}
export type ArdyTracks={
  fps:number,frames:number,duration:number,loop:boolean,
  sample:(seconds:number,mirror?:boolean,out?:ArdyPose)=>ArdyPose
}

/** In-place removes travel across the stage. A bow or squat still needs
 * pelvis translation to counter the legs moving underneath it. Classify
 * once, independently of playback order, even for a long recording. */
export function captureSupport(tracks:ArdyTracks){
  const scratch=ardyPose()
  const [x,,z]=tracks.sample(0,false,scratch).root
  const samples=Math.min(128,tracks.frames-1)
  let range=0,travel=0,floor=false,elevated=false
  for(let i=0;i<=samples;i++){
    const {root,left,right,positions}=tracks.sample(i*tracks.duration/samples,false,scratch)
    travel=Math.hypot(root[0]-x,root[2]-z)
    range=Math.max(range,travel)
    // Core27 positions are pelvis-relative metres. Low knees, head or
    // wrists distinguish floor support from deep squats and stool sits.
    const y=root[1]
    floor ||= y<.3||y+positions[6][1]<.6||y+Math.min(left.knee[1],right.knee[1])<.18||
      y+Math.min(left.wrist[1],right.wrist[1])<.12
    // Neither boot is a reliable floor datum on stairs, airborne or
    // climbing. Include the entire approach and landing in the same solve.
    elevated ||= y+Math.min(left.ankle[1],right.ankle[1])>.175
  }
  // Sitting on the floor and lying back move the hips a thigh and shin
  // away from the heels. Retain that displacement in an in-place preview.
  const stance=range<=(floor?.92:.24)&&(!tracks.loop||travel<=.001)
  return {stance,floor,world:floor||elevated}
}

export function keepsStance(tracks:ArdyTracks){return captureSupport(tracks).stance}

const parent=[0,0,1,2,3,4,5,4,7,8,9,10,10,4,13,14,15,16,16,0,19,20,21,0,23,24,25]
const other=[0,1,2,3,4,5,6,13,14,15,16,17,18,7,8,9,10,11,12,23,24,25,26,19,20,21,22]
const vector=():ArdyVec=>[0,0,0]
export function ardyPose():ArdyPose{
  const p=parent.map(vector),q=parent.map(():ArdyQuat=>[0,0,0,1])
  const side=(a:number,b:number):ArdySide=>({
    clavicle:p[a],shoulder:p[a+1],elbow:p[a+2],wrist:p[a+3],
    hand:q[a+3],palm:vector(),forward:vector(),
    hip:p[b],knee:p[b+1],ankle:p[b+2],toe:p[b+3],heelContact:false,toeContact:false
  })
  return {left:side(13,23),right:side(7,19),root:vector(),yaw:0,chest:q[4],head:q[6],positions:p,rotations:q}
}
function rotate(out:ArdyVec,q:ArdyQuat,x:number,y:number,z:number){
  const a=2*(q[1]*z-q[2]*y),b=2*(q[2]*x-q[0]*z),c=2*(q[0]*y-q[1]*x)
  out[0]=x+q[3]*a+q[1]*c-q[2]*b
  out[1]=y+q[3]*b+q[2]*a-q[0]*c
  out[2]=z+q[3]*c+q[0]*b-q[1]*a
}
function handFrame(side:ArdySide,sign:number,contact:number){
  rotate(side.palm,side.hand,0,-1,0)
  rotate(side.forward,side.hand,sign,0,0)
  side.heelContact=!!(contact&1)
  side.toeContact=!!(contact&2)
}
const tuple=(x:unknown,n:number):x is number[]=>Array.isArray(x)&&x.length===n&&x.every(Number.isFinite)
const invalid=():never=>{throw Error('Invalid ARDY Core27 track')}
export function ardyTracks(source:unknown):ArdyTracks{
  if(!source||typeof source!=='object')return invalid()
  const {format,fps,frames,loop,bind,data,travel}=source as Record<string,unknown>
  if(!((format==='ardy/core27-v1'&&fps===20)||(format==='motionbricks/core27-v1'&&fps===30))||
    typeof loop!=='boolean'||typeof frames!=='number'||
    !Number.isInteger(frames)||frames<(loop?4:2)||frames>72000||!tuple(bind,81)||bind.some(v=>Math.abs(v)>1e6)||
    !tuple(travel,4)||typeof data!=='string'||data.length!==Math.ceil(179*frames/3)*4)return invalid()
  const bytes=Uint8Array.from(atob(data),c=>c.charCodeAt(0))
  if(bytes.length!==179*frames)return invalid()
  const view=new DataView(bytes.buffer),offset=bind.map(n=>n/1e6)
  const root=new Float32Array(4*frames),q=new Float32Array(108*frames)
  const contacts=bytes.subarray(178*frames)
  const dot=(a:number,b:number)=>q[a]*q[b]+q[a+1]*q[b+1]+q[a+2]*q[b+2]+q[a+3]*q[b+3]
  for(let i=0;i<root.length;i++){
    root[i]=view.getFloat32(i*4,true)
    if(!Number.isFinite(root[i]))return invalid()
  }
  for(let i=0;i<27*frames;i++){
    const pos=16*frames+i*6
    const omit=(bytes[pos+1]>>7)|((bytes[pos+3]>>7)<<1)
    let j=pos,r=1
    for(let k=0;k<4;k++){
      if(k===omit)continue
      const v=((view.getUint16(j,true)&32767)-16383)/(16383*Math.SQRT2)
      q[4*i+k]=v
      r-=v*v
      j+=2
    }
    if(r<.2498)return invalid()
    q[4*i+omit]=Math.sqrt(r)
    if(i>=27&&dot(4*i,4*i-108)<0)for(let k=0;k<4;k++)q[4*i+k]*=-1
  }
  if(contacts.some(x=>x>=16))return invalid()
  // A complete turn can close in SO(3) with opposite quaternion signs.
  // Track lap parity in that case so raw quaternion consumers also agree.
  const doubleCover=parent.map((_,i)=>loop&&dot(i*4,(frames-1)*108+i*4)<0)
  const duration=(loop?frames:frames-1)/fps
  const sample=(seconds:number,mirror=false,out=ardyPose())=>{
    if(!Number.isFinite(seconds))return invalid()
    const time=loop?seconds*fps:Math.max(0,Math.min(frames-1,seconds*fps))
    // Snap a contact edge back onto the source key after FP time conversion.
    const key=Math.floor(time+1e-9),t=Math.max(0,time-key),t2=t*t,t3=t*t2
    if(!Number.isSafeInteger(key))return invalid()
    const lap=loop?Math.floor(key/frames):0,b=key-lap*frames
    // Mirror the tangent neighbours at held ends for zero incoming speed.
    const a=b?b-1:loop?frames-1:1,c=b<frames-1?b+1:loop?0:b,d=c<frames-1?c+1:loop?0:b
    const x=.5*(-t+2*t2-t3),y=1-2.5*t2+1.5*t3,z=.5*(t+4*t2-3*t3),w=.5*(t3-t2)
    const sign=mirror?-1:1
    for(let i=0;i<4;i++){
      const u=travel[i]
      const v=x*(root[4*a+i]-(a>b?u:0))+y*root[4*b+i]+z*(root[4*c+i]+(c<b?u:0))+
        w*(root[4*d+i]+(d<b?u:0))+lap*u
      if(i===3)out.yaw=sign*v
      else out.root[i]=i===0?sign*v:v
    }
    // Spherical hemisphere alignment before normalized cubic interpolation,
    // including the tangent on each side of the loop. Reflect rotations by
    // S R S with S=diag(-1,1,1), never by negating a single Euler angle.
    for(let i=0;i<27;i++){
      const source=mirror?other[i]:i,index=4*source
      const h=108*a+index,j=108*b+index,k=108*c+index,l=108*d+index
      const ax=dot(h,j)<0?-x:x,can=dot(j,k)<0?-1:1,cz=z*can,dw=dot(k,l)<0?-w*can:w*can
      const rot=out.rotations[i]
      let n=0
      for(let m=0;m<4;m++){
        const v=ax*q[h+m]+y*q[j+m]+cz*q[k+m]+dw*q[l+m]
        rot[m]=(m===1||m===2)?v*sign:v
        n+=v*v
      }
      const norm=(doubleCover[source]&&lap%2!==0?-1:1)/Math.sqrt(n)
      for(let m=0;m<4;m++)rot[m]*=norm
      if(i){
        const p=out.positions[i],par=parent[i],delta=3*source,origin=out.positions[par]
        rotate(p,out.rotations[par],sign*offset[delta],offset[delta+1],offset[delta+2])
        for(let m=0;m<3;m++)p[m]+=origin[m]
      }
    }
    handFrame(out.left,1,contacts[b]>>(mirror?2:0))
    handFrame(out.right,-1,contacts[b]>>(mirror?0:2))
    return out
  }
  return {fps,frames,loop,duration,sample}
}
