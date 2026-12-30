export const talkStyle=`
:host{
  all:initial;display:block;position:fixed;inset:0;z-index:15;overflow:hidden;
  font:17px/1.36 Georgia,"Times New Roman",serif;color:#183a3b;cursor:default;
  --ink:#172f39;--gold:#ffc863;--paper:#fff2c7;
  --enamel:linear-gradient(175deg,#387876 0%,#205857 43%,#12323b 100%);
  --edge:0 0 0 1px #a8612f,0 0 0 3px var(--ink),0 4px 0 2px #50312d,0 6px 10px #24253848
}
:host([hidden]),[hidden]{display:none!important}
*{box-sizing:border-box}
svg{display:block;flex:none;width:21px}
button{
  border:none;background:none;padding:0;cursor:pointer;display:flex;align-items:center;justify-content:center;
  color:inherit;font:inherit;white-space:nowrap;touch-action:manipulation;-webkit-tap-highlight-color:transparent
}
button:focus-visible,#reply:focus-visible{outline:3px solid #b03d16;outline-offset:1px}
button:active:not(:disabled){transform:translateY(1px)}
.frame{
  position:absolute;display:flex;align-items:flex-end;justify-content:center;
  padding:8px max(23px,env(safe-area-inset-right)) max(clamp(20px,4vh,45px),calc(env(safe-area-inset-bottom) + 12px)) max(23px,env(safe-area-inset-left));
  background:linear-gradient(transparent 58%,#061e2c0a 68%,#06192850);overscroll-behavior:none
}
section{width:min(860px,100%);position:relative;isolation:isolate;outline:none}
header{
  display:flex;position:relative;align-items:center;gap:13px;z-index:1;
  padding:0 20px 0 17px;margin-bottom:-20px;pointer-events:none
}
h2,header button,.send{
  color:var(--paper);background:var(--enamel);border:2px solid var(--gold);
  box-shadow:inset 0 0 0 2px #143639,var(--edge);pointer-events:auto
}
h2{
  font:bold 22px/1.25 Georgia,"Times New Roman",serif;display:flex;align-items:center;
  height:42px;min-width:0;border-radius:20px 23px 24px 20px;margin:0 auto 0 0;padding:0 15px 0 0;gap:11px
}
h2 span{white-space:nowrap;text-overflow:ellipsis;overflow:hidden}
.shell{margin-left:-6px;width:47px;filter:drop-shadow(0 1px 0 #733824)}
h2 svg:last-child{width:11px;fill:var(--gold);color:var(--gold)}
header button{position:relative;flex:none;width:38px;height:38px;border-radius:50%}
header button:focus-visible{outline:3px solid #fffadc;outline-offset:4px}
header button svg{stroke-width:2.25}
.voice[aria-pressed=true]{background:linear-gradient(#fff0a6,#e5a442);color:var(--ink)}
.voice[aria-pressed=true] svg:last-child,.voice[aria-pressed=false] svg:nth-child(2){display:none}
.voice svg{position:absolute;left:5px;width:23px}
.fold span{display:none}
.folded .fold svg{transform:rotate(180deg)}
.paper{
  position:relative;border:3px solid #fdc870;border-radius:40px 29px 37px 27px/24px 24px 28px 23px;
  box-shadow:inset 0 0 0 1px #995d2e,inset 0 2px 0 2px #fff8d0,var(--edge);
  background:radial-gradient(ellipse at 32% 12%,#fffbea 0%,transparent 57%),
    linear-gradient(174deg,#ffefbd,#fff1cd 59%,#f8d497);
  padding:31px 23px 16px;display:flex;flex-direction:column;min-height:0
}
.paper::after{
  content:"";position:absolute;right:33px;bottom:2px;width:73px;height:12px;pointer-events:none;
  background:radial-gradient(ellipse farthest-side at 50% 110%,transparent 49%,#d59c54 51% 61%,transparent 64% 80%,#d59c54 82% 93%,transparent 95%) left bottom / 18px 10px repeat-x
}
#reply,.status,.answers{overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:#a96731 transparent}
.subtitle{display:flex;align-items:flex-end;gap:6px}
#reply{
  flex:1;min-width:0;overflow:auto;max-height:5.48em;font-size:clamp(19px,1.62vw,23px);line-height:1.36;
  padding:0 4px;white-space:pre-line;text-wrap:pretty;overflow-wrap:anywhere;touch-action:pan-y pinch-zoom
}
.more{background:#f6d18a;flex:none;width:28px;height:26px;border-radius:48%;border:1px solid #ad773d}
.more.last svg{transform:rotate(180deg)}
.status{margin:5px 4px 0;overflow:auto;max-height:2.7em;font:600 13px/1.33 "Segoe UI",system-ui,sans-serif;color:#75421e;overflow-wrap:anywhere}
.status:empty{display:none}
#compose{margin:16px 0 0}
.compass{
  width:43px;height:43px;flex:none;border-radius:50%;border:1px solid #79442d;
  background:linear-gradient(160deg,#fbf4c3,#e99843 57%,#ffe5a3);box-shadow:inset 0 0 0 1px #ffe9a8,0 2px 0 #773c24
}
.compass svg{width:100%;height:100%}
.compass[aria-expanded=true]{box-shadow:0 0 0 2px #fff6d4,0 0 0 4px #246360}
.compass:disabled{opacity:.6;cursor:default}
.compass[aria-expanded=true]:focus-visible{outline-offset:5px}
.answers{
  display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin:-6px -3px 7px;padding:5px 7px 6px;overflow:auto;touch-action:pan-y pinch-zoom;
  max-height:148px;
  scrollbar-width:thin;scrollbar-color:#b58246 transparent
}
.answers:has(button:nth-child(3):last-child){grid-template-columns:repeat(3,minmax(0,1fr))}
.answers button:only-child{grid-column:1/-1}
.answers button{
  min-height:42px;max-width:100%;gap:9px;border-radius:22px;justify-content:flex-start;padding:5px 14px 5px 8px;font:bold 16px/1.17 Georgia,serif;
  white-space:normal;overflow-wrap:anywhere;text-wrap:balance;text-align:left;background:#fff8df;border:1px solid #ae713e;
  box-shadow:inset 0 0 0 2px #ffe9b6,0 2px 0 #ce904c
}
.answers button span{
  flex:none;display:grid;place-items:center;border-radius:50%;background:#f8cf78;
  width:25px;height:25px;color:#412c24;font:600 14px Georgia,serif;box-shadow:inset 0 0 0 1px #ab7138
}
.answers button:disabled{opacity:.62;cursor:default}
.answers button:focus,.answers button:hover:not(:disabled){
  background:var(--enamel);border-color:var(--ink);color:#fff6d1;
  outline:none;box-shadow:inset 0 0 0 1.5px #ffd478,0 0 0 1px var(--ink),0 2px 0 1px #71442a
}
.mic{
  flex:none;width:43px;height:43px;border-radius:50%;color:#154a4e;
  background:#fff5ce;border:1px solid #9f6133;box-shadow:inset 0 0 0 3px #ffdf98,0 2px 0 #975831
}
.mic svg{width:24px}
.mic[aria-pressed=false] svg:last-child,.mic[aria-pressed=true] svg:first-child{display:none}
.mic[aria-pressed=true]{background:#ac4124;box-shadow:inset 0 0 0 2px #ffce67,0 2px 0 #73362a}
.mic[aria-pressed=true] svg{fill:#ffedb4;color:#ffedb4}
.mic:disabled{opacity:.6}
.recall[aria-pressed=true]{background:#e19d47;color:var(--ink)}
.narrow #compose,.short #compose{margin-top:12px}
.narrow .answers,.short .answers{gap:7px;margin:-6px -6px 5px}
.narrow .answers button,.short .answers button{min-height:39px;font-size:14px;padding:4px 10px 4px 5px;gap:6px}
.narrow .answers{
  max-height:133px;
  touch-action:pan-y pinch-zoom;gap:6px
}
.narrow .answers button{padding:4px 6px;gap:5px}
.narrow .answers button span{width:21px;height:21px;font-size:13px}
@media(max-width:510px){
  .narrow .answers:has(button:nth-child(3):last-child){grid-template-columns:repeat(2,minmax(0,1fr))}
  .narrow .answers button:last-child:nth-child(odd){grid-column:1/-1}
}
.narrow.folded .recall,.narrow.performing .recall{display:none}
.narrow .mic,.short .mic,.narrow .compass,.short .compass{height:38px;width:38px}
.short .answers{max-height:100px}
.tight section{max-height:100%;overflow-y:auto;padding:6px}
.entry{display:flex;align-items:center;gap:14px;min-width:0}
input{
  flex:1;min-width:0;height:46px;padding:0 16px;border:1.5px solid #906039;border-radius:17px 15px 17px 14px;
  color:var(--ink);background:#fffbec;box-shadow:0 1px #fff5cb,inset 0 3px 4px #91522916;
  font:18px/1.35 "Segoe UI",system-ui,sans-serif;caret-color:#924623;touch-action:manipulation
}
input::placeholder{color:#786044;opacity:1}
input:focus{outline:2px solid #1c635e;outline-offset:1px}
.send{
  font:bold 18px/1.2 Georgia,serif;gap:12px;min-height:42px;min-width:120px;border-radius:22px 20px 22px 19px;
  box-shadow:inset 0 0 0 2px #143639,0 0 0 2px var(--ink),0 3px 0 2px #673a2c
}
.send svg{width:23px;stroke-width:1.9;color:#ffdd89}
.send:disabled{background:linear-gradient(#49716b,#315050);filter:saturate(.49);cursor:default}
.send:focus-visible{outline-offset:4px}
@media(hover:hover){
  header button:hover,.send:not(:disabled):hover,.compass:not(:disabled):hover,.mic:not(:disabled):hover{filter:brightness(1.15)}
}
.folded .paper{padding-bottom:20px}
.folded #reply{max-height:2.78em}
.narrow{padding-left:max(13px,env(safe-area-inset-left));padding-right:max(13px,env(safe-area-inset-right))}
.narrow header{gap:10px;padding:0 8px 0 11px;margin-bottom:-18px}
.narrow h2{font-size:19px;height:37px;padding-right:12px;gap:7px}
.narrow .shell{width:42px}
.narrow header button{height:35px;width:35px}
.narrow .voice svg{left:4px;width:22px}
.narrow .paper{padding:27px 12px 14px;border-radius:22px 21px 23px 20px}
.narrow .paper::after{display:none}
.narrow #reply{font-size:18px}
.narrow .entry{gap:9px}
.narrow input{height:43px;padding:0 11px;font-size:16px}
.narrow .send{min-width:39px;min-height:39px;border-radius:50%}
.narrow .send span{display:none}
.narrow .send svg{width:21px}
.short{padding-bottom:max(14px,calc(env(safe-area-inset-bottom) + 8px))}
.short .paper{padding:25px 16px 12px}
.short #reply{font-size:17px;max-height:2.76em}
.short .status{font-size:12px;margin-top:2px;max-height:1.34em}
.short .paper::after{display:none}
.short.narrow .paper{padding-inline:12px}
.short input{height:38px;font-size:16px}
.short .send{min-height:36px}
.tight #reply{max-height:1.4em}
.tight .answers{max-height:77px}
@media(max-height:640px){
  .narrow:not(.short) #reply{max-height:2.76em;font-size:17px}
  .narrow .status{max-height:1.34em;font-size:12px}
}
@media(max-width:375px){
  h2 svg:last-child{display:none}
  .narrow header{gap:6px}
  .narrow h2{padding-right:9px;font-size:16px;gap:4px}
}
/* Keep hands and feet in view, with the dialogue controls still close
   to the player. The status remains a live region on smaller displays. */
.performing.folded{
  align-items:flex-start;background:linear-gradient(#10273355,transparent 21%);
  padding-top:max(17px,calc(env(safe-area-inset-top) + 9px))
}
.performing.folded section{width:min(1160px,100%)}
.performing.folded header{margin:0;padding-inline:5px}
.performing.folded .fold{width:auto;border-radius:22px;padding:0 8px 0 13px;gap:5px}
.performing.folded .fold span{display:inline;font-weight:bold}
.performing.folded .fold svg{transform:none;width:18px}
.performing.folded .subtitle,.performing.folded .paper::after{display:none}
.performing.folded .paper:has(.status:empty){display:none}
.performing.folded .paper{
  position:absolute;top:2px;left:50%;transform:translateX(-50%);
  width:max-content;max-width:calc(100% - 460px);border-radius:22px;padding:8px 16px
}
.performing.folded .status{margin:0;font-size:14px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.brief.performing.folded .paper{
  width:1px;height:1px;padding:0;border:none;overflow:hidden;clip-path:inset(50%)
}
.short.performing.folded{padding-top:max(9px,calc(env(safe-area-inset-top) + 6px))}
@media(max-width:360px){
  .performing.folded .fold{padding-inline:10px}
  .performing.folded .fold svg{display:none}
}
`
