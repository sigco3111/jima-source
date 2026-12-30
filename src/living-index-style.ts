export const journalStyle=`
:host{
  all:initial;display:block;width:100%;height:100%;min-width:0;min-height:0;container-type:size;
  color:#2b3233;font:16px/1.38 "Segoe UI",system-ui,sans-serif;--lake:#174c52;--clay:#8c4528
}
:host([hidden]){display:none}
*{box-sizing:border-box}
.page{
  display:grid;grid-template-rows:auto minmax(0,1fr);height:100%;padding:5px 6px 4px;
  background:radial-gradient(ellipse at 37% 47%,#fff9e7 0%,#fff3d8 58%,#f8e7c4 100%);
  border-radius:9px;isolation:isolate
}
.species{display:flex;justify-content:center;align-items:center;gap:4px;padding:1px 0 3px}
button{
  border:1px solid #b78c545e;background:#fffaf16b;border-radius:3em;cursor:pointer;
  display:flex;align-items:center;justify-content:center;gap:4px;flex:1;
  min-width:0;max-width:140px;height:36px;padding:0 2px;color:var(--lake);
  font:600 12.5px/1 "Segoe UI",system-ui,sans-serif;touch-action:manipulation
}
button:hover{background:#fae4ac;border-color:#b88c54}
button[aria-pressed=true]{background:var(--lake);color:#fff5cf;border-color:var(--lake)}
button:focus-visible{outline:3px solid #b64820;outline-offset:1px}
button svg{width:16px;height:16px;flex:none}
button[aria-pressed=true] svg{color:#ffd681}
article{display:grid;grid-template-rows:minmax(0,1fr) auto;align-items:stretch;min-height:0;overflow:auto;scrollbar-width:thin}
figure{margin:0;min-width:0;min-height:0;position:relative;align-self:stretch}
.subject{position:absolute;inset:2px 0}
.subject svg{display:block;width:100%;height:100%;overflow:visible}
section{align-self:center;min-width:0;text-align:center;padding:0 4px 3px}
p,h3{margin:0}
h3{font:normal clamp(22px,6cqw,32px)/1.07 Georgia,serif;letter-spacing:-.027em;color:var(--lake)}
.plate,.mark,.detail{display:none}
.habitat{color:var(--clay);display:flex;align-items:center;justify-content:center;gap:4px;margin-top:2px;font-size:12.5px;font-weight:600}
.habitat svg{width:14px;flex:none}
.observation{font-size:13px;line-height:1.28;text-wrap:pretty;margin:4px auto 0;max-width:39ch}
@container (min-width:355px) {
  .page{padding:7px 10px}
  .species{gap:6px}
  button{height:39px;font-size:14px;gap:6px}
  button svg{width:19px;height:19px}
  .observation{font-size:14px}
}
@container (min-height:390px){
  .species{padding-bottom:9px}
  button{height:43px}
  .observation{margin-top:9px;font-size:15px;line-height:1.37}
  .habitat{font-size:14px}
  .plate,.mark{font:600 11px/1.2 "Segoe UI",system-ui,sans-serif;text-transform:uppercase;letter-spacing:.16em;color:#865339}
  .mark{display:block;margin:5px auto}
  h3{font-size:clamp(27px,8cqw,35px)}
}
@container (min-width:535px){
  .page{padding:clamp(7px,1.5cqh,16px) 1.8cqw}
  .species{position:relative;gap:1cqw;padding:2px 0 1.9cqh}
  .species::before,.species::after{content:"";flex:1;height:1px;background:#b5844e80;margin:0 4px}
  button{max-width:123px;font-size:clamp(14px,1.83cqw,16px)}
  article{grid-template-rows:minmax(0,1fr);grid-template-columns:56% 44%}
  figure{margin-right:1.6cqw}
  .subject{inset:2% 0}
  section{text-align:left;padding:1.6cqh 1.1cqw 1.6cqh 2.8cqw;border-left:1px solid #ba874e73}
  h3{font-size:clamp(27px,min(5.1cqw,11cqh),52px)}
  .habitat{justify-content:flex-start;gap:5px;margin:6px 0;font-size:clamp(13.5px,1.68cqw,16px)}
  .habitat svg{width:17px}
  .observation{margin:10px 0 0;max-width:35ch;line-height:1.37;font-size:clamp(14px,2cqw,18px);color:var(--lake)}
}
@container (min-width:535px) and (min-height:380px){
  .plate{display:block;position:absolute;left:1%;top:1.8%;font:italic 16px Georgia,serif;color:#865339;letter-spacing:.04em;text-transform:none}
  .mark{display:flex;align-items:center;gap:10px;font:600 11px/1.2 "Segoe UI",system-ui,sans-serif;letter-spacing:.17em;text-transform:uppercase;color:#8f5134;margin:0 0 1.6cqh}
  .mark::before{content:"";display:block;width:7px;height:7px;transform:rotate(45deg);border:1px solid #ae7733;background:#edb760}
  .subject{inset:9% 0 5%}
  .detail{display:block;max-width:32ch;margin:2.6cqh 0 0;color:#534235;font:italic clamp(16px,min(2.55cqw,4.26cqh),23px)/1.33 Georgia,serif;text-wrap:pretty}
  .observation{padding-top:2.6cqh;margin-top:2.6cqh;border-top:1px solid #d8b17a}
}
@container (min-width:765px) and (min-height:435px){
  .species{padding-top:6px;padding-bottom:3.6cqh}
  button{height:46px;max-width:137px;gap:9px}
  button svg{width:22px;height:22px}
  .mark{font-size:12px}
  section{padding-left:3.5cqw;padding-right:2cqw}
}
@container (max-width:534px) and (min-height:540px){
  .detail{display:block;margin:12px auto 0;max-width:37ch;font:italic 16px/1.25 Georgia,serif;color:#534235}
  section{padding:8px}
}
`
