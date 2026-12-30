/** Pose cues measured relative to the actor's upright stance.
 * depth is normalized. flex and lean are radians. back (+posterior)
 * and side (+actor left) are fractions of the target's leg length.
 */
export type GroundedSample = {depth:number,flex:number,back:number,side:number,lean:number}
export type MotionCredit = {author:string,title:string,source:string,license:string,changes:string}
export type GroundedPacket = {
  format:'jima.grounded.v1',duration:number,peak:number,data:string,credit:MotionCredit
}

const clamp=(x:number)=>Math.min(1,Math.max(0,x))
const stride=5
function read(packet:GroundedPacket){
  const {format,duration,peak,data,credit}=packet
  if(format!=='jima.grounded.v1'||!Number.isFinite(duration)||!(duration>.25&&duration<=30)||!Number.isInteger(peak)||
    typeof data!=='string'||!data.length||data.length>36000||
    !/^[A-Za-z0-9+/]+={0,2}$/.test(data)||data.length%4!==0)
    throw Error('Invalid grounded clip header')
  for(const name of ['author','title','source','license','changes'] as const)
    if(typeof credit?.[name]!=='string'||!credit[name].trim())throw Error('Missing motion credit')
  const src=atob(data),n=src.length/7
  if(!Number.isInteger(n)||peak<1||peak>=n-1||n<5||n>1+duration*121)
    throw Error('Invalid grounded clip samples')
  const values=new Float32Array(n*stride)
  for(let i=0,j=0;i<src.length;i+=7,j+=stride){
    values[j]=(src.charCodeAt(i)*256+src.charCodeAt(i+1))/65535
    values[j+1]=(src.charCodeAt(i+2)*256+src.charCodeAt(i+3))/32767
    values[j+2]=src.charCodeAt(i+4)*.28/255
    values[j+3]=(src.charCodeAt(i+5)-127)/1270
    values[j+4]=(src.charCodeAt(i+6)-60)/400
    if(src.charCodeAt(i+5)>254||src.charCodeAt(i+6)>228||values[j+1]>2)
      throw Error('Invalid grounded clip range')
  }
  if(values[peak*stride]!==1||values.slice(0,stride).some(Boolean)||values.slice(-stride).some(Boolean))
    throw Error('Missing crouch peak or upright ends')
  return values
}

/** Decode once per take. Harmonic tangents preserve turning points at
 * subframe times and keep both endpoint velocities at zero. */
export function groundedClip(packet:GroundedPacket){
  const values=read(packet)
  const slopes=new Float32Array(values.length)
  for(let i=stride;i<values.length-stride;i++){
    const a=values[i]-values[i-stride],b=values[i+stride]-values[i]
    if(a*b>0)slopes[i]=2*a*b/(a+b)
  }
  const {duration,credit}=packet,n=values.length/stride
  return {duration,credit,peakTime:packet.peak*duration/(n-1),samples:n,
    sample(seconds:number,out:GroundedSample={depth:0,flex:0,back:0,side:0,lean:0}){
      const p=Number.isFinite(seconds)?clamp(seconds/duration)*(n-1):0
      const i=Math.min(n-2,Math.floor(p)),t=p-i,u=1-t,w=t*t*(3-2*t)
      function get(c:number){
        const a=i*stride+c,b=a+stride
        return values[a]*(1-w)+values[b]*w+t*u*(u*slopes[a]-t*slopes[b])
      }
      out.depth=get(0)
      out.flex=get(1)
      out.back=get(2)
      out.side=get(3)
      out.lean=get(4)
      return out
    }}
}

/** Pass the returned beat straight to PersonPose. Undo the existing
 * smoothstep exactly once so the recorded timing survives the mix.
 * Keep the original depth for the mixer to recover the root offsets. */
export function groundedBeat(grounded:GroundedSample,weight=1){
  const d=Number.isFinite(weight)?clamp(grounded.depth)*clamp(weight):0
  const crouch=d===0||d===1?d:.5-Math.sin(Math.asin(1-2*d)/3)
  return {crouch,grounded}
}
