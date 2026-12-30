// The story and live conversation share one browser mixer and one speaker.
export type VoiceOptions={
  output:()=>AudioNode|undefined
  quiet:()=>boolean
  volume:()=>number
  enabled?:boolean
  onChange?:(enabled:boolean)=>void
  onPlayback?:(active:boolean)=>void
}

export type ResidentVoice={
  say(actor:string,text:string,abort?:AbortSignal):Promise<number>
  stop():void
  tick():void
  setEnabled(value:boolean):void
  readonly enabled:boolean
  readonly muted:boolean
  readonly pending:boolean
  readonly speaking:boolean
  readonly busy:boolean
}
