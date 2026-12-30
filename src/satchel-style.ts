// Scoped by the satchel's shadow root. All three views share one binding.
export const satchelStyle = `
:host{all:initial}
*{box-sizing:border-box}
dialog{
  --ink:#1a4249;--paper:#fdf1d3;--ochre:#98603c;--jade:#216567;--gilt:#ffe398;
  --touch:46px;--small:14px;--name:18px;--heading:36px;--row:64px;
  --item:52px;--qty:54px;--gutter:32px;
  color:var(--ink);background:var(--paper);font:16px/1.35 "Segoe UI",system-ui,sans-serif;
  margin:auto;padding:0;border:4px solid #614534;border-radius:24px 32px 30px 20px;
  width:min(888px,96vw);max-width:none;max-height:94vh;max-height:94dvh;
  box-shadow:0 0 0 2px #ffc770,0 0 0 5px #3f3132,0 9px 0 2px #543629,0 28px 55px #03112470;
  overscroll-behavior:contain;scrollbar-width:thin;touch-action:manipulation
}
dialog::backdrop{background:radial-gradient(ellipse at 50% 25%,#0d28383d,#051d2fcc);backdrop-filter:blur(5px)}
button{font:inherit;color:inherit;background:none;border:0;cursor:pointer;display:flex;align-items:center;
 justify-content:center;transition:background .18s ease,color .18s ease,box-shadow .18s ease,transform .18s ease}
button:focus-visible{outline:3px solid #ca5324;outline-offset:2px;z-index:2}
button:disabled,[aria-disabled]{cursor:default}
button:not(:disabled,[aria-disabled]):active{transform:translateY(1px)}
button svg{width:21px;flex:none}
svg{display:block;overflow:visible}
p,h2,h3{margin:0}
h2,h3{font:normal var(--heading)/1.08 Georgia,"Times New Roman",serif;letter-spacing:-.03em}
small{font-size:var(--small);font-weight:550}
.close{position:absolute;top:15px;right:15px;width:44px;height:44px;border-radius:50%;color:#805038;border:1px solid #9d734672}
.close:hover{background:#efd8a9}
.close svg{width:24px}
.live{position:absolute;inset:0;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
.leaves{display:grid;grid-template-columns:40% minmax(0,1fr);min-height:518px}
aside{
  color:#fff6db;position:relative;display:flex;flex-direction:column;align-items:center;
  text-align:center;justify-content:center;padding:24px 0 30px;gap:10px;
  background:radial-gradient(circle at 41% 28%,#2a7975,transparent 61%),
   repeating-linear-gradient(-52deg,#dbffdc03 0px 1px,transparent 1px 5px),#163f4c;
  box-shadow:inset -10px 0 12px #081e2e4d
}
aside:before{content:'';position:absolute;inset:10px 12px;border:1px solid #f3d89590;border-radius:13px 4px 4px 11px;
  outline:1px dashed #fae9ad73;outline-offset:4px;pointer-events:none}
.art{width:100%;height:225px;position:relative;display:grid;grid-template:100% / 100%;place-items:center}
.horizon{width:100%;height:100%;position:absolute;pointer-events:none}
.subject{position:relative;width:74%;height:78%;top:5%;min-height:0;filter:drop-shadow(0 4px 0 #0d344344)}
.subject svg{width:100%;height:100%}
[data-mode=pouch] .subject{height:70%;top:0;filter:drop-shadow(0 10px 5px #001c37a8)}
.caption{width:80%}
.eyebrow,.labels,.result small{text-transform:uppercase;letter-spacing:.13em;font-weight:700;font-size:12px}
.eyebrow{color:var(--gilt);display:flex;align-items:center;justify-content:center;gap:8px}
.eyebrow:before,.eyebrow:after{content:'';height:1px;width:22px;background:#e3bd72}
.caption h3{margin:7px 0 10px;color:#fff2ca}
.caption p{font-size:16px;line-height:1.45;text-wrap:pretty}
.craft{width:80%;margin-top:8px}
.craft small{display:block;margin-top:9px;color:var(--gilt)}
.action{min-height:46px;background:var(--jade);color:#fff5d4;font-weight:620;
  border-radius:22px;padding:9px 22px;box-shadow:0 2px 0 #16444b;gap:8px}
.action:hover:not(:disabled){background:#164f55}
.craft .action{background:#ffce71;color:#512d26;box-shadow:0 3px 0 #a85a32;
  width:100%;border:1px solid #ffeca2}
.craft .action:hover:not(:disabled){background:#ffdf90}
.craft .action:disabled{background:#294f58;color:#c4d2bf;box-shadow:none;border:1px solid #a6bd9f7a}
main{
  min-width:0;display:flex;flex-direction:column;padding:var(--gutter);gap:16px;
  background:linear-gradient(90deg,#71483026 0,transparent 6px,#7d533216 9px,transparent 28px),
    radial-gradient(ellipse at 25% 16%,#fff9e5,transparent 72%),
    repeating-linear-gradient(8deg,#84533105 1px 2px,transparent 2px 7px),#f9ebcd
}
h2{display:flex;align-items:center;gap:12px;padding-right:32px;outline:none}
h2 svg{width:34px;stroke-width:1.6;color:#9d552d}
.labels{display:flex;justify-content:space-between;color:var(--ochre);padding:0 8px 9px;
 border-bottom:2px solid #ba8d55;align-items:center;letter-spacing:.1em}
[data-mode=pouch] .labels{padding-right:28px}
[data-mode=chest] .labels{display:grid;padding-right:4px;grid-template-columns:1fr var(--qty) calc(2 * var(--touch) + 4px) var(--qty)}
[data-mode=chest] .labels span:nth-child(2){text-align:center}
[data-mode=chest] .labels span:last-child{grid-column:4;text-align:center}
.list{display:grid;gap:2px;margin-top:-10px;grid-auto-rows:minmax(var(--row),auto)}
.row{min-width:0;position:relative;display:grid;align-items:center;grid-template-columns:var(--item) 1fr var(--qty) 24px;
  justify-content:stretch;width:100%;padding:2px 4px;box-shadow:0 1px #96623b42;text-align:left;line-height:1.2}
.row>svg:first-child{width:var(--item);height:var(--item)}
.row span{padding:0 8px;font-size:var(--name);font-weight:570;letter-spacing:-.02em}
strong{font-weight:650;text-align:center;font-size:var(--name);font-variant-numeric:tabular-nums;overflow-wrap:anywhere}
button.row svg:last-child{width:18px;transform:rotate(180deg);color:#aa562e;visibility:hidden}
button.row:hover{background-color:#f4ddb1}
button.row[aria-pressed=true]{background:#f8dba7;box-shadow:inset 3px 0 #c65f29;border-radius:5px 12px 12px 5px}
button.row[aria-pressed=true] svg:last-child{visibility:visible}
[data-mode=chest] .row{grid-template-columns:var(--item) minmax(0,1fr) var(--qty) var(--touch) 4px var(--touch) var(--qty)}
.transfer{width:var(--touch);height:var(--touch);color:var(--jade);background:#d8e4c7;border:1px solid #99b696;
  border-radius:50%;padding:0;justify-self:center}
.transfer.pouch{grid-column:6}
.transfer.chest svg{transform:rotate(180deg)}
.transfer:hover:not([aria-disabled]){background:var(--jade);color:white}
.transfer[aria-disabled]{background:none;border-color:#98724440;color:#98724470}
.transfer:focus-visible{outline-width:2px;outline-offset:0}
.foot{display:flex;justify-content:space-between;align-items:center;gap:6px;margin-top:auto}
.foot small{color:#75502e}
main>.action{align-self:flex-end;margin-top:auto}
[data-mode=kiln] .list{flex:1;grid-auto-rows:minmax(var(--row),1fr)}
[data-mode=kiln] .row{grid-template-columns:var(--item) 1fr auto 26px}
[data-mode=kiln] .row small{color:#775434}
[data-mode=kiln] .row svg:last-child,[data-mode=kiln] .row b{width:22px;color:var(--jade);justify-self:end;text-align:center}
[data-mode=kiln] .row b{color:#a8482f;font-size:22px}
.result{display:flex;gap:20px;align-items:center;justify-content:center;margin-top:6px}
.result svg{width:88px}
.result small{color:var(--ochre)}
.result h3{font-size:30px}
@media(min-width:701px) and (max-width:860px),(min-width:550px) and (max-height:600px){
  dialog{--qty:43px;--touch:43px;--item:44px;--name:16px;--gutter:21px;--heading:30px;--small:13px}
  .leaves{grid-template-columns:38% minmax(0,1fr)}
  .caption p{font-size:15px}
  .action{padding:8px 14px}
  .labels{font-size:11px}
}
@media(max-width:700px) and (min-height:601px),(max-width:549px){
  dialog{--qty:45px;--row:54px;--gutter:19px;--touch:44px;--item:43px;--heading:28px;--small:13px;
   --name:16px;width:min(94vw,460px);border-radius:21px}
  .leaves{display:flex;flex-direction:column;min-height:0}
  .close{color:#f9e4bf;border-color:#ffdf9966;top:5px;right:6px;background:#153f4b}
  .close:hover{background:#336a63}
  aside{display:grid;grid-template-columns:37% minmax(0,1fr);gap:10px 5px;padding:25px 16px 20px 7px;text-align:left}
  aside:before{inset:8px;border-radius:11px 11px 4px 4px}
  .art{height:132px}
  .subject{width:98%;height:85%}
  [data-mode=pouch] .subject{width:75%;height:77%}
  .caption{width:100%}
  .caption p{font-size:14px;line-height:1.34}
  .caption h3{margin:4px 0 6px}
  .eyebrow{font-size:10px;justify-content:flex-start}
  .eyebrow:before,.eyebrow:after{display:none}
  .craft{grid-column:1/-1;width:auto;display:flex;gap:12px;align-items:center;justify-content:flex-start;margin:0 0 0 13px}
  .craft .action{width:auto;flex:none}
  .craft small{margin:0}
  .action{padding:7px 15px;font-size:15px}
  main{gap:12px}
  main>.action{align-self:stretch}
  h2{padding:0;gap:8px}
  h2 svg{width:26px}
  .labels{font-size:11px;padding-bottom:6px}
  .row{padding-right:0;padding-left:0}
  [data-mode=chest] .labels{padding-right:0}
  .result{gap:12px;margin:0}
  .result svg{width:67px}
  .result h3{font-size:26px}
}
@media(max-width:369px),(min-width:550px) and (max-width:700px) and (max-height:600px){
  dialog{--qty:38px;--item:36px;--name:15px;--gutter:13px;--heading:25px}
  .labels{font-size:10px;letter-spacing:.04em}
  .row span{padding:0 3px}
  .action{font-size:14px;padding:7px 11px}
  .caption p{font-size:13px}
}
@media(min-width:550px) and (max-height:600px){
  dialog{--row:clamp(42px,11.5vh,55px);--touch:42px;--item:36px;--heading:26px;--gutter:14px;--small:12px}
  .leaves{min-height:0}
  aside{padding:14px 0;gap:3px}
  .art{height:clamp(100px,35vh,160px)}
  .subject{height:84%}
  .caption p{font-size:13px;line-height:1.3}
  .caption h3{margin:2px 0 6px}
  .craft{margin-top:4px}
  .craft small{margin-top:6px}
  .action{min-height:40px;font-size:14px;padding:6px 13px}
  .close{top:3px;right:7px;border-color:transparent}
  main{gap:6px}
  .list{margin-top:0;gap:1px}
  .row{padding:0 4px}
  .labels{padding-bottom:3px}
  h2 svg{width:26px}
  .result svg{width:58px}
}
@media(min-width:550px) and (max-height:399px){
  dialog{--gutter:10px;--heading:23px;--touch:40px}
  main{gap:4px}
  h2 svg{width:23px}
  .labels{padding-bottom:1px}
  .close{top:0;right:3px}
  .action{font-size:13px;min-height:36px}
}
@media(min-width:550px) and (max-height:334px){
  dialog{--row:38px;--touch:38px;--gutter:6px;--heading:21px}
  main{gap:2px}
  .labels{font-size:10px}
  .row{padding:0 2px}
  .action{min-height:35px}
  .eyebrow{display:none}
}
@media(max-width:700px) and (min-height:601px) and (max-height:730px),(max-width:549px) and (max-height:730px){
  dialog{--row:46px;--gutter:13px;--item:40px;--heading:25px}
  .art{height:96px}
  aside{gap:4px 6px;padding:17px 16px 16px 7px}
  .eyebrow{display:none}
  .caption p{font-size:13px}
  .caption h3{padding-right:22px;margin-top:0}
  main{gap:7px}
  .list{margin-top:0;gap:1px}
  .row{padding:0}
}
@media(max-width:549px) and (max-height:615px){
  dialog{--touch:42px;--row:42px;--gutter:10px;--item:35px;--heading:23px}
  main{gap:5px}
  .art{height:80px}
  aside{padding-bottom:10px}
  .caption p{line-height:1.23}
  .caption h3{margin-bottom:4px}
  .action{min-height:40px}
  .labels{padding-bottom:2px}
}
@media(prefers-reduced-motion:no-preference){
  dialog[open]{animation:unfold .22s ease-out}
  [data-mode=pouch] .subject{animation:turn .22s ease-out}
  @keyframes unfold{from{opacity:.1;transform:translateY(9px) scale(.99)}}
  @keyframes turn{from{opacity:.55;transform:translateY(3px) rotate(-5deg)}}
}
@media(prefers-reduced-motion:reduce){button{transition:none}}
`
