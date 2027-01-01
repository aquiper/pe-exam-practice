// v8: Puntos Rápidos / Quick Points
(function(){
"use strict";
const A=window.__APP;if(!A)return;
const {esc,SPEC,SUBNAMES,GUIDES,ALL,shuffle,initResp,answered,grade,renderQ,bindQ,correctText,record,toggleCalc}=A;
const $=s=>document.querySelector(s);
const SHORT={1:"Basic Engineering Practice",2:"Mechanics of Materials",3:"Attachments",4:"Power Transmission",5:"Components",6:"Supportive Knowledge"};
const WEAK=new Set(["1.B","1.D","2.A","2.B","2.C","2.D","2.E","2.F","2.G","2.H","2.I","5.C","5.E","5.F"]);
const ITEMS=[];
ALL.filter(q=>q.src==="orig"&&q.quick).forEach(q=>ITEMS.push({id:q.id,kind:"q",area:q.spec,sub:q.sub,data:q}));
GUIDES.forEach(g=>g.examples.forEach((e,i)=>{if(e.quick)ITEMS.push({id:"EX-"+g.code+"-"+(i+1),kind:"ex",area:g.area,sub:g.code,data:e})}));
const FORMS=window.QUICKFORMULAS||[];
let timer=null,session=null,search="",mode="sheet",opened=new Set();
function st(){
 const s=A.S;s.quick=s.quick||{};s.quick.items=s.quick.items||{};s.quick.formulas=s.quick.formulas||{};
 s.quick.prefs=Object.assign({area:0,kind:"q",status:"priority",sub:"all",count:10,sheetArea:0},s.quick.prefs||{});
 return s.quick;
}
const P=()=>st().prefs;
const save=()=>A.save();
function h(tag,attrs,...children){
 // Tiny HTML builder: tag names and attributes are internal constants.
 let a="";if(attrs)for(const k in attrs){if(attrs[k]!==false&&attrs[k]!=null)a+=' '+k+'="'+(k==="class"?attrs[k]:esc(attrs[k]))+'"';}
 if(["input","br"].includes(tag))return "<"+tag+a+">";
 return "<"+tag+a+">"+children.flat(Infinity).filter(x=>x!==false&&x!=null).join("")+"</"+tag+">";
}
const B=(text,attrs={})=>h("button",Object.assign({type:"button"},attrs),text);
const btn=(text,id,cls="")=>B(text,{id,class:"btn "+cls});
const routeBtn=(text,r,cls="")=>B(text,{"data-r":r,class:"btn "+cls});
const div=(cls,...c)=>h("div",{class:cls},...c);
const code=t=>h("code",null,esc(t));
function stats(list){const m=st().items;let seen=0,good=0,again=0;list.forEach(x=>{const r=m[x.id];if(r){seen++;if(r.last)good++;else again++}});return {total:list.length,seen,good,again}}
function mount(body){A.app.innerHTML=A.shell(div("qp",body));A.bindNav()}
function stop(){if(timer){clearInterval(timer);timer=null}}
function elapsed(){return session?session.elapsed+(session.running?(Date.now()-session.start)/1000:0):0}
function freeze(){if(session&&session.running){session.elapsed=elapsed();session.running=false}stop()}
function clock(n){n=Math.max(0,Math.ceil(n));return Math.floor(n/60)+":"+String(n%60).padStart(2,"0")}
function bar(z){return div("bar",h("i",{style:"display:block;width:"+(z.total?100*z.good/z.total:0)+"%"}))}
function tabs(){return div("qp-tabs",routeBtn("⚡ Puntos Rápidos","quick",A.route==="quick"?"sm":"sec sm"),routeBtn("📐 Formula sheet / Fórmulas","quickf",A.route==="quickf"?"sm":"sec sm"),routeBtn("Dashboard","home","sec sm"))}
function dash(){
 const z=stats(ITEMS.filter(x=>x.kind==="q"));
 return h("section",{class:"qp-dash",id:"qpDash"},
 div("qp-dash-main",div("qp-dash-icon","⚡"),div("",h("h2",null,"Puntos Rápidos / Quick Points"),
 h("p",null,z.total+" questions · one or two handbook formulas · 3 minutes each"),
 div("qp-dash-meta",z.good+" correct · "+z.again+" to review · "+(z.total-z.seen)+" not yet tried"))),
 div("qp-actions",routeBtn("Start Quick Points","quick"),routeBtn("Formula sheet","quickf","sec")));
}
function chips(area,sheet){
 const arr=sheet?FORMS:ITEMS.filter(x=>x.kind===P().kind);
 return div("qp-chips",[0,1,2,3,4,5,6].map(a=>B((a?a+". "+esc(SHORT[a]):"All areas / Todas")+" "+h("span",null,arr.filter(x=>!a||x.area===a).length),
 {class:"qp-chip"+(+area===a?" on":""),"aria-pressed":String(+area===a),"data-area":a})));
}
function pool(){
 const p=P(),m=st().items;
 return ITEMS.filter(x=>x.kind===p.kind&&(!+p.area||x.area===+p.area)&&(p.sub==="all"||x.sub===p.sub)&&
 (p.status!=="unseen"||!m[x.id])&&(p.status!=="missed"||(m[x.id]&&!m[x.id].last))&&(p.status!=="new"||x.data.v8new));
}
function select(id,label,opts,value){
 return h("label",null,label,h("select",{id},opts.map(o=>h("option",Object.assign({value:o[0]},String(value)===String(o[0])?{selected:"selected"}:{}),esc(o[1])))));
}
function home(){
 freeze();session=null;
 const p=P(),all=ITEMS.filter(x=>x.kind===p.kind),items=all.filter(x=>!+p.area||x.area===+p.area),z=stats(items);
 const subs=[...new Set(items.map(x=>x.sub))].sort(),available=pool().length;
 const statuses=[["priority","Unseen first, weak areas prioritized"],["unseen","Not yet tried"],["missed","Missed / review again"],["all","All, mixed"]];
 if(p.kind==="q")statuses.push(["new","New in v8"]);
 mount(tabs()+div("qp-title",h("h1",null,"Puntos Rápidos / Quick Points"),
 h("p",null,"On the exam, answer the easy questions first. If one takes more than 3 minutes, flag it and return to it after banking the other quick points."))
 +div("card qp-setup",div("qp-label","Choose an exam area / Elige un área"),chips(+p.area,false),
 div("qp-filters",select("qpKind","Practice type",[["q","Practice questions"],["ex","Worked examples"]],p.kind),
 select("qpSub","Subsection",[["all","All subsections"]].concat(subs.map(s=>[s,s+" "+(SUBNAMES[s]||"")+(WEAK.has(s)?" ★":"")])),p.sub),
 select("qpStatus","Show",statuses,p.status),
 select("qpCount","Session size",[[5,"5 questions"],[10,"10 questions"],[20,"20 questions"],[0,"All available"]],p.count)),
 div("qp-progress",div("",h("b",null,available)," available · ",z.seen,"/",z.total," tried · ",z.good," correct on last attempt · ",z.again," to review"),bar(z)),
 div("qp-actions",B("Start practice / Empezar",Object.assign({id:"qpStart",class:"btn big"},available?{}:{disabled:"disabled"})),h("span",{class:"muted"},"⏱️ Target: 3 minutes per question")))
 +h("h2",{class:"qp-h2"},"Progress by area")+div("qp-areas",[1,2,3,4,5,6].map(a=>{const s=stats(all.filter(x=>x.area===a));
 return B(h("b",null,a+". "+esc(SPEC[a]))+h("span",{class:"muted"},s.total+(p.kind==="q"?" questions":" examples")+" · "+s.good+" correct · "+s.again+" to review")+bar(s),{class:"card qp-area","data-area":a})}))
 );
 A.app.querySelectorAll("[data-area]").forEach(b=>b.onclick=()=>{P().area=+b.dataset.area;P().sub="all";save();home()});
 [["qpSub","sub"],["qpStatus","status"],["qpCount","count"]].forEach(([id,k])=>$("#"+id).onchange=e=>{P()[k]=k==="count"?+e.target.value:e.target.value;save();home()});
 $("#qpKind").onchange=e=>{P().kind=e.target.value;P().sub="all";if(P().kind==="ex"&&P().status==="new")P().status="priority";save();home()};
 $("#qpStart").onclick=start;
}
function start(){
 const p=P(),m=st().items,a=shuffle(pool()),groups=new Map();
 a.forEach(x=>{const k=x.sub+"|"+(x.data.quickRef||x.data.topic);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(x)});
 let spread=[];
 while(spread.length<a.length)for(const g of groups.values())if(g.length)spread.push(g.pop());
 if(p.status==="priority"){
   const cat=x=>{const r=m[x.id];return !r?0:!r.last?1:2};
   const rank=new Map(spread.map((x,i)=>[x.id,i*(WEAK.has(x.sub)?.7:1)]));
   spread.sort((u,v)=>cat(u)-cat(v)||rank.get(u.id)-rank.get(v.id));
 }
 if(+p.count>0)spread=spread.slice(0,+p.count);
 if(!spread.length){home();return}
 session={list:spread,i:0,ok:0,done:0,skipped:0,time:0};begin();
}
function begin(){
 stop();const x=session.list[session.i];
 Object.assign(session,{r:x.kind==="q"?initResp(x.data):null,shown:false,result:false,elapsed:0,start:Date.now(),running:true});
 window.scrollTo(0,0);render();timer=setInterval(tick,250);
}
function tick(){
 if(!session||A.route!=="quick"){stop();return}
 const el=$("#qpTimer");if(!el)return;
 const t=elapsed(),left=180-t;
 el.textContent=left>0?"⏱️ "+clock(left):"⏱️ +"+clock(Math.floor(t-180))+" over";
 el.classList.toggle("over",left<=0);el.classList.toggle("low",left>0&&left<=30);
 const msg=$("#qpTimeMsg");if(msg)msg.classList.toggle("hidden",left>0||session.shown);
}
function question(){
 const x=session.list[session.i];
 if(x.kind==="ex")return div("stem",esc(x.data.problem));
 const tmp=document.createElement("div");tmp.innerHTML=renderQ(x.data,session.r,session.shown);
 tmp.querySelectorAll(".sol").forEach(e=>e.remove());return tmp.innerHTML;
}
function feedback(x){
 const d=x.data;
 return div("qp-feedback "+(x.kind==="ex"?"":session.result?"good":"bad"),
 div("qp-result",x.kind==="ex"?"Answer: "+esc(d.answer):session.result?"✔ Correct / Correcto":"✘ Incorrect / Incorrecto"),
 x.kind==="q"?div("",h("b",null,"Answer: "),esc(correctText(d))):"",
 div("qp-formula",esc(d.quickFormula)),
 div("",h("b",null,"Solution: "),esc(d.quickSolution)),
 div("qp-trap",h("b",null,"⚠️ Trap: "),esc(d.quickTrap)),
 div("qp-search-term","🔎 Handbook search: ",code(d.hbKeyword)));
}
function render(){
 const x=session.list[session.i],d=x.data;
 let controls="";
 if(!session.shown){
   controls=h("details",{class:"qp-hint",id:"qpHint"},h("summary",null,"Show handbook search term"),
    h("p",null,"Search the NCEES handbook for ",code(d.hbKeyword),"."),
    h("details",null,h("summary",null,"Show formula too"),div("qp-formula",esc(d.quickFormula))))
   +div("qp-actions",btn("🖩 Calculator","qpCalc","sec sm"),btn("Skip / Saltar","qpSkip","sec sm"),x.kind==="q"?btn("I don't know","qpDont","sec sm"):"")
   +div("qp-bottom",x.kind==="ex"?btn("Reveal answer","qpReveal","big"):(d.type==="mc"||d.type==="pc")?h("span",{class:"muted"},"Tap an answer to check it instantly."):btn("Check answer","qpSubmit","big"));
 }else{
   controls=div("qp-feedback-wrap",feedback(x))+div("qp-bottom",x.kind==="ex"?
    B("Review again",{class:"btn again big","data-rate":0})+B("Got it ✓",{class:"btn good big","data-rate":1}):
    btn(session.i+1<session.list.length?"Next / Siguiente →":"Finish / Terminar","qpNext","big"));
 }
 mount(div("qp-session",div("qp-session-top",btn("← End session","qpEnd","sec sm"),
 h("span",null,h("b",null,session.i+1)," / ",session.list.length," · ",session.ok," correct"),h("div",{id:"qpTimer",class:"qp-timer","aria-label":"Time remaining"},"⏱️ 3:00")),
 div("card qp-question",div("qp-meta",h("span",{class:"pill"},x.area+". "+esc(SHORT[x.area])),h("span",{class:"pill"},esc(x.sub+" "+(SUBNAMES[x.sub]||""))),h("span",{class:"pill"},"~"+d.estMinutes+" min"),d.v8new?h("span",{class:"pill"},"New"):""),
 h("div",{id:"qpTimeMsg",class:"qp-time-msg hidden"},"3 minutes are up. On the exam, flag this one and move to the next easy point."),
 h("div",{id:"qpBody"},question()),h("div",{id:"qpError",class:"qp-error",role:"alert"}),controls)));
 $("#qpEnd").onclick=finish;
 if(!session.shown){
  $("#qpCalc").onclick=toggleCalc;
  $("#qpSkip").onclick=()=>{freeze();session.skipped++;next()};
  if(x.kind==="q"){
   const q=d,r=session.r,root=$("#qpBody");
   const changed=()=>{
    if(!session||session.shown)return;
    $("#qpError").textContent="";
    if((q.type==="mc"||q.type==="pc")&&answered(q,r)){submit();return}
    if(q.type==="ms"||q.type==="pc"){root.innerHTML=renderQ(q,r,false);bind()}
   };
   const bind=()=>{
    bindQ(root,q,r,false,changed);
    root.querySelectorAll(".opt").forEach(o=>{
      o.setAttribute("role",q.type==="ms"?"checkbox":"radio");
      o.setAttribute("aria-checked",String(q.type==="ms"?r.v.includes(+o.dataset.i):r.v===+o.dataset.i));
      o.tabIndex=0;o.onkeydown=e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();o.click()}};
    });
    const f=root.querySelector("#fibin");
    if(f){f.setAttribute("aria-label","Numerical answer");f.onkeydown=e=>{if(e.key==="Enter"){e.preventDefault();submit()}}}
    if(q.type==="dd")orderButtons(root,q,r);
   };
   bind();
   if($("#qpSubmit"))$("#qpSubmit").onclick=()=>submit();
   $("#qpDont").onclick=()=>submit(true);
  }else $("#qpReveal").onclick=()=>{freeze();session.shown=true;render();showFeedback()};
 }else{
  if($("#qpNext"))$("#qpNext").onclick=next;
  A.app.querySelectorAll("[data-rate]").forEach(b=>b.onclick=()=>{saveResult(x,b.dataset.rate==="1");next()});
 }
 tick();
}
function orderButtons(root,q,r){
 const ul=root.querySelector("#ddl");if(!ul)return;
 if(ul.nextElementSibling)ul.nextElementSibling.textContent="Use ↑ and ↓ to put the items in order.";
 function redraw(){
  [...ul.children].forEach((li,idx)=>{
   li.innerHTML=h("span",null,esc(q.options[+li.dataset.i]))+h("span",{class:"qp-order"},[-1,1].map(dir=>
    B(dir<0?"↑":"↓",Object.assign({class:"btn sec sm","data-dir":dir,"aria-label":(dir<0?"Move up: ":"Move down: ")+q.options[+li.dataset.i]},
    ((dir<0&&idx===0)||(dir>0&&idx===ul.children.length-1))?{disabled:"disabled"}:{}))));
   li.querySelectorAll("[data-dir]").forEach(b=>b.onclick=e=>{
    e.stopPropagation();const dir=+b.dataset.dir,other=dir<0?li.previousElementSibling:li.nextElementSibling;if(!other)return;
    if(dir<0)ul.insertBefore(li,other);else ul.insertBefore(other,li);
    r.order=[...ul.children].map(z=>+z.dataset.i);r.touched=true;redraw();
   });
  });
 }
 redraw();
}
function showFeedback(){const f=$(".qp-feedback");if(f&&innerWidth<700)f.scrollIntoView({behavior:"instant",block:"nearest"})}
function saveResult(x,ok){
 const m=st().items,r=m[x.id]||(m[x.id]={n:0,c:0}),t=Math.round(elapsed());
 r.n++;if(ok)r.c++;r.last=ok?1:0;r.t=Date.now();r.sec=t;
 session.done++;if(ok)session.ok++;session.time+=t;
 if(x.kind==="q")record(x.data,ok,"quick");
 const s=A.S,d=new Date(),k=d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
 s.days=s.days||{};s.days[k]=(s.days[k]||0)+1;save();
}
function submit(dont=false){
 if(!session||session.shown)return;
 const x=session.list[session.i],q=x.data,r=session.r;
 if(!dont){
  if(q.type==="dd")r.touched=true;
  if(!answered(q,r)){$("#qpError").textContent="Choose or enter an answer first.";return}
  if(q.type==="fib"){
   const v=String(r.v).trim().replace(/,/g,"").replace(/−/g,"-");
   if(!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(v)){$("#qpError").textContent="Enter a valid number.";return}
   r.v=v;
  }
 }
 freeze();session.result=dont?false:grade(q,r);session.shown=true;saveResult(x,session.result);render();showFeedback();
}
function next(){stop();$("#calc").classList.add("hidden");if(session.i+1>=session.list.length){finish();return}session.i++;begin()}
function finish(){
 if(!session){home();return}
 freeze();$("#calc").classList.add("hidden");const z=session;session=null;
 mount(tabs()+div("card qp-done",h("h1",null,"Session complete / Sesión terminada"),div("big",z.ok+" / "+z.done),
 h("p",null,"correct answers"+(z.skipped?" · "+z.skipped+" skipped":"")+(z.done?" · average "+clock(z.time/z.done)+" per answered question":"")),
 h("p",{class:"muted"},"Your progress is saved in this browser."),
 div("qp-actions",btn("Start another set","qpAgain"),routeBtn("Choose an area","quick","sec"),routeBtn("Formula sheet","quickf","sec"),routeBtn("Dashboard","home","sec"))));
 $("#qpAgain").onclick=start;window.scrollTo(0,0);
}
function sheet(){
 freeze();
 mount(tabs()+div("qp-title",h("h1",null,"Quick Points Formula Sheet"),h("p",null,"Fórmulas para puntos rápidos · "+FORMS.length+" formulas and key concepts, grouped by exam area."))+
 chips(+P().sheetArea||0,true)+
 div("qp-sheet-tools",h("input",{id:"qpSearch",type:"search",placeholder:"Search formulas or topics / Buscar","aria-label":"Search formulas",value:search}),
 B("Sheet",{class:"btn sm "+(mode==="sheet"?"":"sec"),"data-mode":"sheet"}),
 B("Flashcards",{class:"btn sm "+(mode==="cards"?"":"sec"),"data-mode":"cards"}),
 h("a",{class:"btn sec sm",href:"guides_pdf/MDM_Quick_Points_Formula_Sheet.pdf",download:"MDM_Quick_Points_Formula_Sheet.pdf"},"Download PDF"))+
 h("p",{class:"muted"},"Original study summary. Search terms are suggested keywords; the exact wording in the NCEES handbook may differ.")+
 h("div",{id:"qpFormulaList"}));
 A.app.querySelectorAll("[data-area]").forEach(b=>b.onclick=()=>{P().sheetArea=+b.dataset.area;save();sheet()});
 A.app.querySelectorAll("[data-mode]").forEach(b=>b.onclick=()=>{mode=b.dataset.mode;opened.clear();sheet()});
 $("#qpSearch").oninput=e=>{search=e.target.value;renderSheet()};
 renderSheet();
}
function renderSheet(){
 const area=+P().sheetArea||0,t=search.trim().toLowerCase();
 const list=FORMS.filter(f=>(!area||f.area===area)&&(!t||[f.name,f.formula,f.kw,f.trap,f.sub,SUBNAMES[f.sub]].join(" ").toLowerCase().includes(t)));
 const root=$("#qpFormulaList");
 if(!list.length){root.innerHTML=div("card","No matching formulas.");return}
 root.innerHTML=[1,2,3,4,5,6].map(a=>{
  const fs=list.filter(f=>f.area===a);if(!fs.length)return "";
  if(mode==="cards")return h("section",{class:"qp-group"},h("h2",{class:"qp-h2"},a+". "+esc(SPEC[a])),div("qp-cardgrid",fs.map(f=>{
   const open=opened.has(f.id);
   return div("card qp-fcard",div("tag",esc(f.sub+" · "+(SUBNAMES[f.sub]||""))+(st().formulas[f.id]===1?" · ✓ Known":"")),
    B(h("b",null,esc(f.name))+h("span",null,open?"Hide details":"Tap to reveal formula / Ver fórmula"),{class:"qp-reveal","data-reveal":f.id,"aria-expanded":String(open)}),
    open?div("",div("qp-formula",esc(f.formula)),div("qp-search-term","🔎 Handbook search: ",code(f.kw)),div("qp-trap",h("b",null,"⚠️ Trap: "),esc(f.trap)),
     div("qp-actions",B("Review again",{class:"btn sec sm","data-known":0,"data-fid":f.id}),B("Got it ✓",{class:"btn good sm","data-known":1,"data-fid":f.id}))):"");
  })));
  return h("section",{class:"qp-group card"},h("h2",null,a+". "+esc(SPEC[a])),h("table",{class:"qp-table"},
   h("thead",null,h("tr",null,["Topic and formula","Handbook search","Trap"].map(x=>h("th",null,x)))),
   h("tbody",null,fs.map(f=>h("tr",null,
    h("td",{"data-label":"Formula"},h("b",null,esc(f.sub+" · "+f.name)),div("qp-formula",esc(f.formula))),
    h("td",{"data-label":"Handbook search"},code(f.kw)),h("td",{"data-label":"Trap"},esc(f.trap)))))));
 }).join("");
 root.querySelectorAll("[data-reveal]").forEach(b=>b.onclick=()=>{const id=b.dataset.reveal;if(opened.has(id))opened.delete(id);else opened.add(id);renderSheet()});
 root.querySelectorAll("[data-known]").forEach(b=>b.onclick=()=>{st().formulas[b.dataset.fid]=+b.dataset.known;save();opened.delete(b.dataset.fid);renderSheet()});
}
function leave(){freeze();session=null;$("#calc")&&$("#calc").classList.add("hidden")}
st();
window.__QP={home,sheet,dash,leave,items:ITEMS,get session(){return session},stats};
})();
