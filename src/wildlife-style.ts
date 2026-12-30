export const wildlifeStyle=`
#wildlife-tab,.sightings button{position:relative}
[data-unread]::after{
  content:"";position:absolute;right:2px;top:2px;width:9px;height:9px;
  border-radius:50%;border:1px solid #fff1b4;background:#e37738;box-shadow:0 0 0 1px #82331e
}
button[data-tool][data-unread]::after{top:0;right:0;width:11px;height:11px}
#wildlife{
  display:grid;grid-template-columns:minmax(0,1fr) clamp(265px,29%,344px);
  grid-template-rows:minmax(0,1fr);height:calc(100% - var(--top));text-align:left
}
.study,.register{min-width:0;min-height:0;overflow:auto;scrollbar-width:thin}
.study{display:grid;grid-template-rows:auto minmax(125px,1fr) auto auto;gap:12px;
  padding:22px clamp(22px,3.5vw,50px) 30px;
  background:radial-gradient(ellipse at 44% 43%,#fffcef86,transparent 73%),
    linear-gradient(90deg,#bf894115,transparent 7%,transparent 92%,#ab74311c)}
.folio,.caption,.hour,.register h4,.sightings button{display:flex;align-items:center}
.folio{font:small-caps 20px Georgia,serif;letter-spacing:.08em;color:var(--rust);gap:14px}
.folio svg{width:14px;fill:currentColor;order:2}
.folio::before{content:"";flex:1;height:1px;background:linear-gradient(90deg,#c69a5a60,#b8843e);order:1}
.folio small{order:3;font-size:17px}
.drawing{width:100%;min-height:0;position:relative}
.drawing svg{position:absolute;inset:0;width:100%;height:100%;overflow:hidden}
.caption{gap:9px 16px;flex-wrap:wrap;justify-content:space-between}
.caption h3{font:normal clamp(32px,3.6vw,48px)/1.08 Georgia,serif;letter-spacing:-.04em}
.hour{gap:6px;color:#7d4928;font-weight:600;font-size:14px}.hour svg{width:18px}
.study p{font:clamp(17px,1.59vw,22px)/1.43 Georgia,serif;color:#473326;max-width:63ch;text-wrap:pretty}
.register{display:flex;flex-direction:column;gap:13px;padding:20px 21px;
  border-left:1px solid var(--rule);background:linear-gradient(93deg,#b2824322,#ffefca33 5%,#fff7dc70)}
.register h4{margin:0;color:var(--rust);gap:8px;letter-spacing:.12em;font-size:13px}
.sightings{display:flex;flex-direction:column;gap:5px;min-height:48px;flex:1 0 60px;overflow:auto;
  scrollbar-width:thin;padding:4px;margin:-4px;font:italic 17px Georgia,serif;color:#795638}
.sightings button{justify-content:space-between;gap:6px;padding:9px 14px;min-height:42px;
  border-radius:7px;font:normal 19px/1.1 Georgia,serif;color:var(--ink);background:#e6c58830;text-align:left}
.sightings button svg{width:17px;color:#a66532}
.sightings button:hover{background:#ebc88680}
.sightings button[aria-pressed=true]{background:linear-gradient(120deg,#164c4e,#246361);color:#fff6dc;
  box-shadow:inset 0 0 0 1px #11464b,inset 0 0 0 3px #dfbb7336}
.sightings button[aria-pressed=true] svg{color:var(--gold)}
.sightings button[data-unread]::after{width:7px;height:7px;top:1px;right:1px}
.register aside{border-top:1px solid var(--rule);padding-top:16px}
.register p{font:17px/1.4 Georgia,serif;margin:8px 0 13px;color:#503a2e}
.register aside button{font-size:14px;color:#175555;font-weight:bold;gap:6px;min-height:36px;
  border:1px solid #a48153;border-radius:20px;padding:5px 12px;background:#fff4d5aa}
.register aside button:hover{background:#fff8df}
@media(max-width:810px){
  .tabs button{padding:4px 10px;font-size:14px;gap:5px}
  header h2{font-size:24px;gap:7px}
}
@media(max-width:715px){
  header h2 span{position:absolute;width:1px;height:1px;clip-path:inset(50%);overflow:hidden}
  header h2 svg{width:34px}
}
@media(max-width:960px),(max-height:645px){
  .register{padding:14px;gap:10px}
  .register p{font-size:16px;margin:6px 0}.register aside{padding-top:10px}
  .study{padding:14px 21px;gap:9px}.caption h3{font-size:33px}.hour{font-size:13px}
}
@media(max-width:690px) and (min-height:500px),(max-width:509px){
  #wildlife{grid-template-columns:100%;grid-template-rows:auto auto;height:auto;min-height:calc(100% - var(--top));align-content:start}
  .study{grid-template-rows:auto clamp(138px,29dvh,55vw) auto auto;gap:8px;padding:14px 17px 17px}
  .study p{font-size:16px;line-height:1.32}
  .folio,.folio small{font-size:15px;gap:8px}.caption{gap:5px 9px}.caption h3{font-size:29px}
  .hour svg{width:14px}.hour{font-size:12px;gap:4px}
  .register{border-left:0;border-top:1px solid var(--rule);padding:13px 16px 17px}
  .sightings{flex:auto;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));max-height:clamp(148px,31dvh,234px);min-height:30px}
  .sightings button{font-size:16px;padding:7px;min-height:40px}
  .sightings button svg{width:14px}.register h4{font-size:11px}
}
@media(max-width:510px){
  .tabs{gap:2px;margin:0 auto}.tabs button{padding:4px clamp(5px,2.55vw,14px);font-size:14px}
  header h2 svg{width:28px}.close{width:36px;height:36px}
}
@media(max-width:365px){
  .tabs button{font-size:13px;padding-inline:6px}
  .sightings button svg{display:none}
}
@media(max-height:499px) and (min-width:510px){
  #wildlife{grid-template-columns:minmax(0,1fr) clamp(180px,29%,245px)}
  .register{padding:10px;gap:8px}.register aside{padding-top:6px}
  .study{padding:10px 18px;gap:5px;grid-template-rows:auto minmax(96px,1fr) auto auto}
  .study p,.register p{font-size:14px;line-height:1.22}.caption h3{font-size:25px}
  .folio,.folio small{font-size:15px}
  .sightings button{font-size:16px;min-height:35px;padding:7px 10px}
  .register aside button{font-size:12px;padding:4px 7px;min-height:31px}
}
@media(max-height:359px) and (min-width:510px){
  .study{padding:8px 12px;grid-template-rows:auto minmax(74px,1fr) auto auto}
  .folio,.caption{gap:5px 8px}.caption h3{font-size:22px}
  .hour{font-size:12px;gap:4px}.hour svg{width:14px}
  .register{gap:6px;padding:8px 10px}.register h4{font-size:11px}
}
`
