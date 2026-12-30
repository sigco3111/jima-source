export const memoryStyle=`
#memories{
  display:flex;flex-direction:column;min-height:0;height:calc(100% - var(--top));
  background:radial-gradient(ellipse at 24% 45%,#fffbebc7,transparent 66%);
}
.spread{
  flex:1;display:grid;grid-template-columns:54% 46%;position:relative;min-height:0;overflow:auto;
  scrollbar-width:thin;overscroll-behavior:contain
}
.watercolour{
  position:relative;
  background:linear-gradient(90deg,#fffbec22 93%,#ad6e2919 99.6%,#a6693663 100%)
}
.watercolour>svg{position:absolute;inset:5%;width:90%;height:90%}
.memo{
  display:flex;align-items:flex-start;justify-content:center;flex-direction:column;
  padding:clamp(18px,3.5vh,28px) clamp(26px,4.5vw,56px);
  background:linear-gradient(90deg,#884b211e,transparent 5%)
}
.byplace{
  display:flex;align-items:center;gap:9px;color:var(--rust);font-size:13px;line-height:1.3;
  font-weight:700;letter-spacing:.15em;text-transform:uppercase;white-space:pre
}
.byplace svg{width:17px;fill:#e7aa4f}
.memo h3{font:normal clamp(34px,3.75vw,48px)/1.07 Georgia,serif;letter-spacing:-.035em;margin-top:.27em;text-wrap:balance}
.memo p,.memo em{font:normal clamp(18px,1.68vw,22px)/1.46 Georgia,serif;text-wrap:pretty;margin-top:.9em}
.memo em{font-style:italic;color:#884425;margin-top:.78em}
.memo button{font-size:15px;font-weight:600;color:var(--paper);background:var(--teal);
  border-radius:40px;min-height:44px;padding:8px 17px;gap:9px;margin-top:clamp(15px,3.9vh,36px)}
.memo button svg{width:18px;color:var(--gold)}
.memo button:hover{background:#236d67}
.contact{
  display:flex;justify-content:safe center;gap:clamp(6px,1.1vw,18px);overflow:auto;scrollbar-width:thin;
  padding:clamp(11px,2.3vh,20px) 15px;flex:none;border-top:1px solid var(--rule);
  box-shadow:inset 0 3px 8px #683f1914;background:#c28f4c21;scroll-padding-inline:12px
}
.contact button{
  position:relative;flex:none;aspect-ratio:1.43;height:clamp(57px,min(7.2vw,10.1dvh),86px);border-radius:4px;
  border:1px solid #c5a576;background:#fff7df;box-shadow:0 2px 2px #72442642;padding:2px 3px
}
.contact img{width:100%;height:100%;object-fit:contain;pointer-events:none}
.contact button:hover{border-color:var(--rust);background:#fffdf2}
.contact button[aria-pressed=true]{background:#fffdf2;border-color:var(--teal);box-shadow:0 0 0 2px var(--teal),0 4px 7px #73471135}
.contact button[aria-pressed=true]:after{content:'';position:absolute;top:-6px;width:10px;height:10px;transform:rotate(45deg);background:var(--teal)}
.contact button:focus-visible,.pad .contact button:focus{outline-offset:3px}
@media(max-width:955px){
  .tabs button{padding-inline:10px;gap:5px;font-size:14px}
  header h2{font-size:24px}
  .memo{padding-inline:24px}
  .memo p,.memo em{font-size:18px}
}
@media(max-width:780px){
  header h2 span{position:absolute;width:1px;height:1px;clip-path:inset(50%);overflow:hidden}
  .tabs{margin-right:auto}
}
@media(max-width:590px){
  .tabs button svg{display:none}
  .tabs{gap:1px;margin-inline:auto}
  .tabs button{padding-inline:clamp(4px,1.6vw,9px)}
}
@media(max-width:408px){
  header{padding-inline:6px}.tabs button{font-size:13px;padding-inline:4px}
  header h2 svg{display:none}.close{width:32px;height:35px}
}
@media(max-height:690px),(max-width:830px){
  .memo h3{font-size:32px}.memo{padding:16px 20px}
  .memo p,.memo em{font-size:17px;line-height:1.36;margin-top:.65em}
  .memo button{min-height:39px;font-size:14px;margin-top:14px}
  .byplace{font-size:11px;letter-spacing:.11em}
}
@media(max-width:670px) and (min-height:491px),(max-width:509px){
  .spread{display:flex;flex-direction:column;align-items:center;padding:14px 20px;gap:10px}
  .watercolour{width:min(100%,39dvh);aspect-ratio:1.5;flex:none;background:none;margin-top:auto}
  .watercolour>svg{inset:0;width:100%;height:100%}
  .memo{padding:0;max-width:420px;background:none;align-items:center;text-align:center;margin-bottom:auto}
  .memo h3{margin-top:4px}.memo p,.memo em{text-wrap:balance}
  .contact{padding:12px 11px}
  .contact button{height:53px}
}
@media(max-height:490px) and (min-width:510px){
  .spread{grid-template-columns:43% 57%}
  .memo{padding:10px 13px}.byplace{font-size:10px;gap:5px}
  .memo h3{font-size:24px;margin-top:4px}.memo p,.memo em{font-size:15px;margin-top:5px;line-height:1.2}
  .memo button{min-height:34px;font-size:13px;margin-top:8px;padding:3px 10px}
  .contact button{height:43px}.contact{padding:9px}
}
@media(max-height:650px) and (max-width:509px){
  .spread{padding:7px 12px;gap:6px}
  .watercolour{width:min(75%,29dvh)}
  .memo h3{font-size:27px}
  .memo p,.memo em{font-size:16px;line-height:1.22;margin-top:7px}
  .memo button{min-height:36px;margin-top:9px}
  .contact button{height:46px}.contact{padding:9px}
}
@media(max-height:359px) and (min-width:510px){
  .spread{grid-template-columns:39% 61%}
  .memo{padding:5px 9px}
  .memo h3{font-size:22px}
  .memo p,.memo em{font-size:14px;line-height:1.14;margin-top:4px}
  .memo button{min-height:30px;margin-top:6px}
  .contact button{height:38px}
}
`
