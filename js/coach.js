// v7: Step-by-step Coach mode + Quick Swipe Flashcards (phone-first practice)
window.__V7boot=function(){
"use strict";
const A=window.__APP;if(!A){document.addEventListener("DOMContentLoaded",()=>{if(window.__V7boot)window.__V7boot()});return}
const {esc,ico,SPEC,SUBNAMES,GUIDES,ALL,shuffle}=A;
const WEAK=["1.B","1.D","2.A","2.B","2.C","2.D","2.E","2.F","2.G","2.H","2.I","5.C","5.E","5.F"];
const isWeak=s=>WEAK.includes(s);
const SUBS=GUIDES.map(g=>g.code);
const gBy={};GUIDES.forEach(g=>gBy[g.code]=g);
const CARDS=window.FLASHCARDS||[],cardBy={};CARDS.forEach(c=>cardBy[c.id]=c);
const S=()=>A.S;
const save=()=>A.save();
const $=s=>document.querySelector(s);
const DAY=864e5;

// ---------------- progress: coach, flashcards, streak ----------------
function norm(){const s=S();s.coach=s.coach||{};s.coach.items=s.coach.items||{};s.cards=s.cards||{};s.days=s.days||{};
 s.coach.prefs=s.coach.prefs||{filter:"weak",kind:"ex"};s.cardPrefs=s.cardPrefs||{filter:"weak"};}
norm();
const dkey=(d=new Date())=>d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
function markDay(){const s=S();s.days[dkey()]=(s.days[dkey()]||0)+1;save()}
function streak(){const s=S(),d=new Date();let n=0;if(!s.days[dkey(d)])d.setDate(d.getDate()-1);while(s.days[dkey(d)]){n++;d.setDate(d.getDate()-1)}return n}
const todayCount=()=>S().days[dkey()]||0;
function coachStats(){const it=S().coach.items,ids=Object.keys(it);return {done:ids.filter(k=>it[k].got>0).length,again:ids.filter(k=>it[k].again>0&&!it[k].got).length,seen:ids.length}}
function cardStats(list){const c=S().cards;list=list||CARDS;const now=Date.now();let mastered=0,learning=0,due=0;
 for(const k of list){const r=c[k.id];if(!r){due++;continue}if(r.box>=3)mastered++;else learning++;if(r.due<=now)due++}
 return {mastered,learning,due,total:list.length}}

// ---------------- speech ----------------
const canSpeak=()=>typeof window.speechSynthesis!=="undefined"&&typeof window.SpeechSynthesisUtterance!=="undefined";
const SUBC={"₀":"0","₁":"1","₂":"2","₃":"3","₄":"4","₅":"5","₆":"6","₇":"7","₈":"8","₉":"9","ₐ":"a","ₑ":"e","ₓ":"x","ₙ":"n","ₘ":"m","ₜ":"t","ᵢ":"i","ᵣ":"r","ₛ":"s","ₖ":"k","₊":" plus ","₋":" minus "};
const SUPC={"⁰":"0","¹":"1","²":"2","³":"3","⁴":"4","⁵":"5","⁶":"6","⁷":"7","⁸":"8","⁹":"9","ⁿ":"n","⁻":" minus ","⁺":" plus "};
const GREEK={"α":"alpha","β":"beta","γ":"gamma","δ":"delta","Δ":"delta","ε":"epsilon","ζ":"zeta","η":"eta","θ":"theta","λ":"lambda","μ":"mu","ν":"nu","ξ":"xi","π":"pi","ρ":"rho","σ":"sigma","Σ":"sum of","τ":"tau","φ":"phi","Φ":"phi","ψ":"psi","ω":"omega","Ω":"ohm"};
const UNITS=[["in-lb","inch pounds"],["in·lb","inch pounds"],["lb-in","pound inches"],["N·m","newton meters"],["N·mm","newton millimeters"],["kN·m","kilonewton meters"],["N·s/m","newton seconds per meter"],["kg·m²","kilogram meter squared"],["lb/in³","pounds per cubic inch"],["lb/in²","pounds per square inch"],
 ["rpm","R P M"],["ksi","K S I"],["psi","P S I"],["MPa","megapascals"],["GPa","gigapascals"],["kPa","kilopascals"],["kN","kilonewtons"],["kJ","kilojoules"],["kW","kilowatts"],["hp","horsepower"],["Hz","hertz"],["mm","millimeters"],["cm","centimeters"],["kg","kilograms"],["lb","pounds"],["lbs","pounds"],["Pa","pascals"],["ft","feet"],["BTU","B T U"],["m/s","meters per second"],["MW","megawatts"]];
function speakText(s){s=String(s??"");
 s=s.replace(/<[^>]+>/g," ");
 s=s.replace(/[₀₁₂₃₄₅₆₇₈₉ₐₑₓₙₘₜᵢᵣₛₖ₊₋]+/g,m=>" sub "+[...m].map(c=>SUBC[c]||c).join(""));
 s=s.replace(/\^\(([^)]*)\)/g," to the power $1 ").replace(/\^(\-?[\w.]+)/g," to the power $1 ");
 s=s.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹ⁿ⁻⁺]+/g,m=>{const t=[...m].map(c=>SUPC[c]||c).join("");if(t==="2")return " squared ";if(t==="3")return " cubed ";return " to the power "+t+" "});
 s=s.replace(/√\s*\(([^()]*)\)/g," square root of ($1) ").replace(/√\s*([\w.]+)/g," square root of $1 ").replace(/√/g," square root of ");
 s=s.replace(/(\d)\s*°\s*C\b/g,"$1 degrees Celsius").replace(/(\d)\s*°\s*F\b/g,"$1 degrees Fahrenheit").replace(/°\s*R\b/g,"degrees Rankine").replace(/°/g," degrees ");
 s=s.replace(/Ø|⌀|∅/g," diameter ").replace(/½/g," one half ").replace(/⅓/g," one third ").replace(/¼/g," one quarter ").replace(/¾/g," three quarters ");
 for(const [u,w] of UNITS)s=s.replace(new RegExp("(\\d)\\s*"+u.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")+"(?![A-Za-z])","g"),"$1 "+w);
 s=s.replace(/\/\s*(yr|year)\b/g," per year").replace(/\/\s*s\b/g," per second").replace(/\/\s*min\b/g," per minute").replace(/\/\s*h\b/g," per hour").replace(/(\d)\s*rad\b/g,"$1 radians").replace(/(\d)\s*cycles\b/g,"$1 cycles");
 s=s.replace(/(\d)\s*N\b/g,"$1 newtons").replace(/(\d)\s*J\b/g,"$1 joules").replace(/(\d)\s*W\b/g,"$1 watts").replace(/(\d)\s*m\b(?!\/)/g,"$1 meters").replace(/(\d)\s*s\b/g,"$1 seconds").replace(/(\d)\s*h\b/g,"$1 hours").replace(/(\d)\s*in\b\.?/g,"$1 inches").replace(/(\d)\s*g\b/g,"$1 grams");
 s=s.replace(/\$\s*(\d[\d,]*(?:\.\d+)?\d|\d)/g,"$1 dollars").replace(/\$/g," dollars ").replace(/%/g," percent ").replace(/≈/g," is approximately ").replace(/≤/g," is less than or equal to ").replace(/≥/g," is greater than or equal to ").replace(/≠/g," is not equal to ");
 s=s.replace(/→/g," gives ").replace(/⇒/g," therefore ").replace(/×/g," times ").replace(/÷/g," divided by ").replace(/±/g," plus or minus ").replace(/·/g," times ").replace(/−/g," minus ");
 s=s.replace(/(\d)\s*-\s*(?=[A-Za-z(])/g,"$1 ").replace(/\s-\s/g," minus ").replace(/=/g," equals ").replace(/\//g," over ").replace(/\*/g," times ");
 s=s.replace(/[αβγδΔεζηθλμνξπρσΣτφΦψωΩ]/g,m=>" "+(GREEK[m]||m)+" ");
 s=s.replace(/µ|μ/g," micro ").replace(/[Ⓜ]/g," at maximum material condition ").replace(/[Ⓛ]/g," at least material condition ");
 s=s.replace(/\bRPN\b/g,"R P N").replace(/\bMMC\b/g,"M M C").replace(/\bLMC\b/g,"L M C").replace(/\bEUAC\b/g,"equivalent uniform annual cost").replace(/\bFS\b/g,"factor of safety").replace(/\bGD&T\b/g,"G D and T");
 s=s.replace(/\+/g," plus ").replace(/&/g," and ").replace(/_/g," sub ").replace(/[|]/g," ").replace(/\s+/g," ").trim();
 return s}
let speaking=false;
function stopSpeak(){if(canSpeak())try{speechSynthesis.cancel()}catch(e){}speaking=false;document.querySelectorAll(".listen.on").forEach(b=>{b.classList.remove("on");b.innerHTML=listenLabel(false)})}
const listenLabel=on=>`${spkIco()} ${on?"Stop":"Listen"}`;
const spkIco=()=>`<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12"/></svg>`;
function speak(parts,btn){if(!canSpeak())return;if(speaking){stopSpeak();return}
 const text=parts.filter(Boolean).map(speakText).join(". ");if(!text)return;
 try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(text);u.rate=0.95;u.lang="en-US";
  const vs=speechSynthesis.getVoices?speechSynthesis.getVoices():[];const v=vs.find(v=>/^en[-_]US/i.test(v.lang))||vs.find(v=>/^en/i.test(v.lang));if(v)u.voice=v;
  u.onend=u.onerror=()=>{speaking=false;if(btn&&btn.isConnected){btn.classList.remove("on");btn.innerHTML=listenLabel(false)}};
  speaking=true;if(btn){btn.classList.add("on");btn.innerHTML=listenLabel(true)}speechSynthesis.speak(u)}catch(e){speaking=false}}
const listenBtn=id=>canSpeak()?`<button class="btn sec listen" id="${id}" type="button" aria-label="Listen">${listenLabel(false)}</button>`:"";

// ---------------- coach items ----------------
function sentences(t){const out=[];let cur="";const s=String(t||"").trim();let depth=0;
 for(let i=0;i<s.length;i++){const c=s[i];cur+=c;if(c==="("||c==="[")depth++;if(c===")"||c==="]")depth=Math.max(0,depth-1);
  if((c==="."||c==="?"||c==="!")&&depth===0&&(i+1===s.length||s[i+1]===" ")){
   const nx=s[i+2]||"";
   if(c==="."&&/\b(No|vs|e\.g|i\.e|approx|Fig|Eq|etc)\.$/i.test(cur.trim()))continue;
   if(nx&&/[a-z(\[]/.test(nx))continue;
   out.push(cur.trim());cur="";i++}}
 if(cur.trim())out.push(cur.trim());
 // merge tiny fragments into the previous sentence
 const res=[];for(const x of out){if(res.length&&x.length<12)res[res.length-1]+=" "+x;else res.push(x)}return res}
function givenFind(problem){const ss=sentences(problem);if(ss.length<=1)return {given:[],find:problem};
 // the question is usually the last sentence (starts with Find/What/Which/Determine/Is/How... or ends with ':' or '?')
 let k=ss.length-1;const find=[ss[k]];
 return {given:ss.slice(0,k),find:find.join(" ")}}
const toks=s=>String(s||"").toLowerCase().replace(/[^a-z0-9 ]/g," ").split(/\s+/).filter(w=>w.length>2&&!["the","and","for","with","find","from"].includes(w));
// Curated key-formula choices (index into the subsection guide's formula list; -1 = concept item, show a key idea instead)
const EXF={"EX-1.A-3":2,"EX-1.B-1":4,"EX-1.B-5":-1,"EX-2.A-1":1,"EX-2.A-3":1,"EX-2.C-5":4,"EX-2.G-5":3,"EX-2.H-1":4,"EX-2.H-4":4,"EX-2.H-5":5,"EX-2.I-2":3,"EX-2.I-4":["Thick-wall cylinder (Lamé)","σ_t = p(r_o² + r_i²)/(r_o² − r_i²) at the bore"],"EX-3.B-1":2,"EX-4.A-1":2,"EX-4.C-3":0,"EX-4.D-3":1,"EX-4.E-3":["Flywheel energy","ΔE = ½·I·(ω₁² − ω₂²) ; I = ½·m·r² (solid disk)"],"EX-5.C-5":2,"EX-6.C-1":-1,"EX-6.C-2":-1,"EX-6.C-3":-1,"EX-6.F-1":-1,"EX-6.F-2":-1,"EX-6.F-3":-1};
const TOPICF={"Statics – beam reactions":["Equilibrium","ΣF_x = 0 ; ΣF_y = 0 ; ΣM = 0"],"Torsional vibration":["Torsional natural frequency","ω_n = √(k_t/I) ; k_t = G·J/L"],"Eccentric bolt group – line":3,"Shaft – combined bending + torsion":["Combined bending and torsion","σ = 32M/(πd³) ; τ = 16T/(πd³) ; σ′ = √(σ² + 3τ²)"],"Power and torque":["Power","T = 63,025·hp/n (in-lb), n in rpm"],"Area moment of inertia":["Parallel axis","I = I_c + A·d²"],"Centripetal force":["Centripetal acceleration","a_n = v²/r = r·ω² ; F = m·a_n"],
"Economics – present worth":1,"Physical properties – expansion":7,"Physical properties – density":-1,"Engineering drawings":-1,"GD&T":3,"Project management":-1,"Design methodology":-1,"Economics":4,"Drawings":-1,
"Damped frequency":3,"Hardness – strength":-1,"Poisson effect":4,"Heat treatment":-1,"Material behavior":-1,"Fe-C diagram":5,"Creep":6,"Polymers":-1,"Material ranking":-1,"Stress-strain":2,
"Tolerance stack-up":2,"Corrosion":-1,"Embrittlement":-1,"FEA":-1,"Manufacturing":-1,"Surface treatment":-1,"Instrumentation":0,"Codes and standards":-1,"Fits":0,"Manufacturing sequence":-1,"Inspection":-1,
"Torsion – twist angle":2,"Beam bending stress":0,"Fatigue – Goodman":4,"Fatigue – Marin factors":0,"Beam diagrams":0,"Stress concentration":3,"Hydraulic cylinder":0,"Gear train":["Train value","speed ratio = product of driven teeth / product of driving teeth (magnitude)"],
"Pins in double shear":["Pin shear","τ = V/(n·A), n = number of shear planes (2 for double shear)"],"Fastener selection":-1,"Statics – beam reactions":0,"Statics – belt/capstan friction":0,
"Dynamics – rotational kinetics":["Rotational dynamics","ΣM = I·α ; T = I·α"],"Free-body diagrams":0,"Equations of motion":0,"Conservation laws":2,"Static deflection method":1,"Springs in parallel":0,
"Fracture mechanics – critical crack":["Fracture toughness","K_I = Y·σ·√(πa) ; failure when K_I ≥ K_Ic"],"Strain hardening":2,"Toughness – area under curve":-1,"Fe-C diagram regions":5,"Ductile-to-brittle transition":-1,"Hardness scales":-1,"Corrosion – galvanic series":-1,"Material selection":-1,
"Axial deformation – stepped bar":1,"Shear & moment diagrams":0,"Mohr's circle reading":0,"Failure theories":0,"Column end conditions":0,"Beam deflection ranking":0,
"Economics – depreciation":["Straight-line depreciation","D = (P − S)/n ; BV_k = P − k·D"],"Units – conversion":-1,"Drawings – section views":-1,"Engineering economics concepts":-1,"Problem-solving process":-1,"Fits – hole basis":0,
"Quality – X̄ control chart":3,"Reliability – series/parallel":["Reliability","series: R = R₁·R₂···Rₙ ; parallel: R = 1 − (1−R₁)(1−R₂)···"],"Machining – surface speed":0,"Weld symbols":-1,"Manufacturing processes":-1,"Measurement":-1,"Safety factors / design":-1,
"Key shear":["Key shear","F = 2T/d ; τ = F/(w·L)"],"Bolted joint – load sharing":3,"Gear terminology":0,"Bolted joint – separation":4,"Member stiffness – frustum":2,"Bolt fatigue – Goodman":3,
"Shear pin through shaft":["Pin shear","τ = F/A per shear plane"],"Bolt joint diagram":2,"Threaded fasteners":-1,"Weld symbols & types":-1,"Non-threaded fasteners":-1,"Bolt tightening sequence":-1,"Preload methods":0,"Adhesives":3,
"Spur gear forces":2,"Bearing selection – required C":3,"Bearing – combined radial/thrust":2,"Bearing reliability":0,"Roller chain – speed & pitch diameter":["Chain speed","v = N·p·n/12 (ft/min), N = sprocket teeth, p = pitch (in), n = rpm"],
"Power screw – efficiency":4,"Band brake":["Band brake","T = (T₁ − T₂)·r ; T₁/T₂ = e^(μθ)"],"Brake energy & torque":["Brake torque","T = F·r (friction force × drum radius)"],
"Flywheel – coefficient of fluctuation":3,"Flange coupling bolts":["Coupling bolts","T = n·F·r = n·τ·A_bolt·r"],"Key length – shear & crushing":["Key shear","F = 2T/d ; τ = F/(w·L)"],"Gear mesh geometry":0,"Gear failure modes":-1,"Bearing types":-1,"Belts vs chains vs gears":-1,"Shaft design procedure":-1,"Couplings":-1,"Brakes":-1,
"Fatigue – full Marin + Kf + Goodman":4,"Fatigue – Gerber":["Gerber","n·σa/Se + (n·σm/Sut)² = 1"],"Fatigue – ASME elliptic":["ASME-elliptic","(n·σa/Se)² + (n·σm/Sy)² = 1"],"Fatigue life – S-N (Basquin)":5,"Fatigue stress concentration K_f":3,"Cumulative damage – Miner":6,
"Thick cylinder – external pressure":2,"Spring fatigue – Zimmerli/Goodman":4,"Spring – free length & energy":0,"Spring surge frequency":["Spring surge frequency","f = (d/(2πD²N))·√(G/(2ρ)) (steel, both ends fixed)"],
"Beam deflection – simply supported":4,"Torsion – twist angle (SI)":2,"Axial deformation":1,"Motor torque":["Motor torque","T = 63,025·hp/n (in-lb) ; T = 9,550·kW/n (N·m)"],"Reliability – series/parallel ":1};
function conceptFor(sub,hint){const g=gBy[sub];if(!g)return null;const h=toks(hint);let best=g.concepts[0],bs=-1;for(const c of g.concepts){const ct=toks(c);let s=0;for(const w of h)if(ct.includes(w))s++;if(s>bs){bs=s;best=c}}return best}
function pickFormula(it,hint,text){const sub=it.sub,g=gBy[sub];if(!g)return null;let sel;
 if(it.kind==="ex"){if(it.id in EXF)sel=EXF[it.id]}
 else {const t=it.q.topic;if(t in TOPICF)sel=TOPICF[t]}
 if(sel===-1){const c=conceptFor(sub,hint+" "+text);return c?{idea:c}:null}
 if(Array.isArray(sel))return {name:sel[0],f:sel[1],note:""};
 if(typeof sel==="number"){const f=g.formulas[sel];return f?{name:f[0],f:f[1],note:f[2]}:null}
 if(!g.formulas.length||/^\(/.test(g.formulas[0][0])){const c=conceptFor(sub,hint+" "+text);return c?{idea:c}:null}
 const h=toks(hint),t=toks(text);let best=null,bs=0;
 for(const f of g.formulas){const ft=toks(f[0]+" "+f[1]);let s=0;for(const w of h)if(ft.includes(w))s+=3;for(const w of t)if(ft.includes(w))s+=1;if(s>bs){bs=s;best=f}}
 const f=best||g.formulas[0];return {name:f[0],f:f[1],note:f[2]}}
function kwOf(hb){const m=/search:\s*(.+)$/i.exec(hb||"");return m?m[1].trim():(hb||"")}
function figSVG(d,ctx){if(!d||!window.DG||!DG[d.fn])return "";let s="";try{s=DG[d.fn](d.args||{})}catch(e){return ""}return ctx&&window.QFIG&&!/columnChart|gdtTable|ortho|galvanic|strainGage/.test(d.fn)?QFIG.scrub(s,ctx):s}
const EX=[];GUIDES.forEach(g=>g.examples.forEach((e,i)=>EX.push({id:`EX-${g.code}-${i+1}`,kind:"ex",sub:g.code,area:g.area,weak:isWeak(g.code),title:e.title,problem:e.problem,steps:e.steps.slice(),answer:e.answer,kw:e.kw||"",check:e.check||"",fig:e.fig||null,try:!!e.try})));
const QS=ALL.filter(q=>q.src!=="tm").map(q=>({id:"Q-"+q.id,kind:"q",sub:q.sub,area:q.spec,weak:isWeak(q.sub),q}));
const itemBy={};EX.concat(QS).forEach(x=>itemBy[x.id]=x);
function answerText(q){return q.type==="mc"||q.type==="pc"?q.options[q.answer]:q.type==="ms"?q.answer.map(i=>q.options[i]).join("; "):q.type==="fib"?(q.display||+q.answer.toPrecision(4))+" "+(q.unit||"")+" (±"+Math.round((q.tol||.02)*100)+"%)":q.answer.map(i=>q.options[i]).join(" → ")}
function buildSteps(it){const st=[];
 if(it.kind==="ex"){const gf=givenFind(it.problem);const f=pickFormula(it,it.kw+" "+it.title,it.problem+" "+it.steps.join(" "));
  st.push({t:"given",label:"Given / Find",given:gf.given,find:gf.find,kw:it.kw});
  if(f&&f.idea)st.push({t:"formula",idea:true,label:"Key idea",name:"",f:f.idea,note:""});else if(f)st.push({t:"formula",label:"Key formula",name:f.name,f:f.f,note:f.note});
  it.steps.forEach((s,i)=>st.push({t:"calc",label:`Calculation ${i+1} of ${it.steps.length}`,text:s}));
  st.push({t:"answer",label:"Answer",answer:it.answer,check:it.check});
 }else{const q=it.q;const sol=q.solution||"";let trap="";let body=sol;
  const m=/(Common errors?:|Common mistakes?:|(?<!Unit )Trap:|Note:|Watch out:)/i.exec(sol);if(m){body=sol.slice(0,m.index).trim();trap=sol.slice(m.index).trim()}
  const parts=sentences(body);const gf=givenFind(q.stem.replace(/\s*Enter your answer in [^.]*\.?\s*$/i,""));
  const f=pickFormula(it,q.topic+" "+q.ptype,q.stem+" "+sol);
  st.push({t:"given",label:"Given / Find",given:gf.given,find:gf.find,kw:kwOf(q.hb)});
  if(f&&f.idea)st.push({t:"formula",idea:true,label:"Key idea",name:"",f:f.idea,note:""});else if(f)st.push({t:"formula",label:"Key formula",name:f.name,f:f.f,note:f.note});
  parts.forEach((s,i)=>st.push({t:"calc",label:parts.length>1?`Solution step ${i+1} of ${parts.length}`:"Solution",text:s}));
  st.push({t:"answer",label:"Answer",answer:answerText(q),check:trap||(gBy[it.sub]&&gBy[it.sub].traps[0]?"Common trap in "+it.sub+": "+gBy[it.sub].traps[0]:""),opts:q});
 }
 return st}
function stepText(s){if(s.t==="given")return "Given. "+s.given.join(" ")+(s.find?" Find. "+s.find:"")+(s.kw?". Handbook search: "+s.kw:"");
 if(s.t==="formula"&&s.idea)return "Key idea. "+s.f;
 if(s.t==="formula")return "Key formula. "+s.name+". "+s.f+(s.note?". "+s.note:"");
 if(s.t==="calc")return s.text;
 return "Answer. "+s.answer+(s.check?". Check. "+s.check:"")}
function stepHTML(s){if(s.t==="given")return `<div class="cs-lbl">${ico("list")} Step 1 · Given / Find</div>${s.given.length?`<div class="cs-sub">Given</div><ul class="cs-given">${s.given.map(x=>`<li>${esc(x)}</li>`).join("")}</ul>`:""}${s.find?`<div class="cs-sub">Find</div><div class="cs-find">${esc(s.find)}</div>`:""}${s.kw?`<div class="cs-sub">Handbook search</div><div class="kwpills">${s.kw.split(/,\s*/).map(k=>`<span class="kwpill">🔎 ${esc(k)}</span>`).join("")}</div>`:""}`;
 if(s.t==="formula"&&s.idea)return `<div class="cs-lbl">${ico("bulb")} Step 2 · Key idea</div><div class="cs-calc">${esc(s.f)}</div>`;
 if(s.t==="formula")return `<div class="cs-lbl">${ico("key")} Step 2 · Key formula</div><div class="cs-fname">${esc(s.name)}</div><div class="cs-formula">${esc(s.f)}</div>${s.note?`<div class="cs-note">${esc(s.note)}</div>`:""}`;
 if(s.t==="calc")return `<div class="cs-lbl">${ico("pencil")} ${esc(s.label)}</div><div class="cs-calc">${esc(s.text)}</div>`;
 return `<div class="cs-lbl">${ico("check")} Final · Answer</div><div class="cs-answer">${esc(s.answer)}</div>${s.check?`<div class="cs-check"><b>Check your answer:</b> ${esc(s.check)}</div>`:""}`}

// ---------------- coach state ----------------
let C=null; // {kind,filter,list,i,steps,shown,rated}
function coachList(kind,filter){let L=kind==="q"?QS:EX;
 if(filter==="weak"){L=L.filter(x=>x.weak).concat(L.filter(x=>!x.weak))}
 else if(/^\d$/.test(filter))L=L.filter(x=>String(x.area)===filter);
 else if(/^\d\.[A-I]$/.test(filter))L=L.filter(x=>x.sub===filter);
 if(filter==="again"){const it=S().coach.items;L=L.filter(x=>it[x.id]&&it[x.id].again>0&&!it[x.id].got)}
 return L}
function filterOptions(sel,extra){const o=[["weak","★ Weak areas first"]];if(extra)o.push(["again","Marked review again"]);
 for(const k of Object.keys(SPEC)){o.push([k,`${k}. ${SPEC[k]}`]);SUBS.filter(s=>s[0]===k).forEach(s=>o.push([s,`    ${s} ${SUBNAMES[s]||""}`]))}
 return o.map(([v,l])=>`<option value="${v}" ${v===sel?"selected":""}>${esc(l)}</option>`).join("")}
function filterLabel(f){return f==="weak"?"Weak areas first":f==="again"?"Marked review again":/^\d$/.test(f)?`${f}. ${SPEC[f]}`:f+" "+(SUBNAMES[f]||"")}

function coachPage(){norm();stopSpeak();const p=S().coach.prefs;C={kind:p.kind||"ex",filter:p.filter||"weak",list:[],i:0,steps:[],shown:0,started:false};renderCoachHome()}
function renderCoachHome(){const cs=coachStats(),L=coachList(C.kind,C.filter),st=streak();
 const doneIn=L.filter(x=>S().coach.items[x.id]&&S().coach.items[x.id].got>0).length;
 const last=S().coach.last&&itemBy[S().coach.last.id]&&S().coach.last.kind===C.kind?S().coach.last:null;
 A.app.innerHTML=A.shell(`<div class="hero coach-hero"><div class="hero-txt"><h1>🧭 Step-by-step Coach</h1><p>One tap, one step. Read the problem, try it yourself, then reveal the solution a little at a time: given and find, the key formula, each calculation, and the answer with a check.</p></div>
  <div class="rings">${A.ring(cs.done/(EX.length+QS.length),`${cs.done}`,"coach done")}${A.ring(Math.min(1,st/7),`${st}`,st===1?"day streak":"day streak","var(--accent2)")}</div></div>
 <div class="card coach-setup"><div class="seg" role="tablist"><button class="segb ${C.kind==="ex"?"on":""}" data-kind="ex">Worked Examples <small>${EX.length}</small></button><button class="segb ${C.kind==="q"?"on":""}" data-kind="q">Practice Questions <small>${QS.length}</small></button></div>
  <label class="fl">Topic<select id="cfilter">${filterOptions(C.filter,true)}</select></label>
  <div class="muted" id="ccount">${L.length} ${C.kind==="q"?"questions":"examples"} · ${doneIn} marked “Got it” · ${esc(filterLabel(C.filter))}</div>
  <div class="bigbtns"><button class="btn big" id="cstart" ${L.length?"":"disabled"}>▶ Start coaching</button>${last?`<button class="btn sec big" id="cresume">Resume: ${esc(last.sub)}</button>`:""}</div></div>
 <div class="card" style="margin-top:14px"><h2>${ico("bulb")} How Coach works</h2><ol class="how"><li><b>Problem</b> and its diagram. Try it on paper first.</li><li><b>Given / Find</b> plus the handbook search words.</li><li><b>Key formula</b> with what each symbol means.</li><li><b>Calculations</b>, one per tap.</li><li><b>Answer</b> and a check or common trap. Then tap <b>Got it</b> or <b>Review again</b>.</li></ol>${canSpeak()?`<p class="muted">Tap <b>Listen</b> to hear the problem and the steps you have revealed.</p>`:""}</div>`);
 A.bindNav();
 A.app.querySelectorAll("[data-kind]").forEach(b=>b.onclick=()=>{C.kind=b.dataset.kind;S().coach.prefs.kind=C.kind;save();renderCoachHome()});
 $("#cfilter").onchange=e=>{C.filter=e.target.value;S().coach.prefs.filter=C.filter;save();renderCoachHome()};
 const s=$("#cstart");if(s)s.onclick=()=>startCoach(0);
 const r=$("#cresume");if(r)r.onclick=()=>{C.filter=last.filter||C.filter;C.list=coachList(C.kind,C.filter);let i=C.list.findIndex(x=>x.id===last.id);startCoach(Math.max(0,i))}}
function startCoach(i){C.list=coachList(C.kind,C.filter);if(!C.list.length)return;C.i=Math.min(i,C.list.length-1);C.started=true;loadItem()}
function loadItem(){const it=C.list[C.i];C.steps=buildSteps(it);C.shown=0;C.rated=false;S().coach.last={id:it.id,kind:C.kind,filter:C.filter,sub:it.sub};save();renderCoach()}
function problemHTML(it){if(it.kind==="ex"){const ctx=it.problem+" "+it.steps.join(" ")+" "+it.answer,fg=figSVG(it.fig,ctx);
  return `<div class="cp-title">${esc(it.title)}${it.try?` <span class="pill">try it yourself</span>`:""}</div><div class="cp-stem">${esc(it.problem)}</div>${fg?`<div class="qfig cpfig">${fg}<div class="qfig-cap">Figure (not to scale).</div></div>`:""}`}
 const q=it.q;let h=`<div class="cp-title">${esc(q.topic)}</div><div class="cp-stem">${esc(q.stem)}</div>`;
 const fg=window.QFIG?QFIG.figFor(q):"";if(fg)h+=`<div class="qfig cpfig">${fg}<div class="qfig-cap">Figure (not to scale). Use the values given in the question.</div></div>`;
 if(q.type==="pc"&&window.FIG)h+=`<div class="qfig cpfig pcfig">${FIG(q,{v:null},false)}</div>`;
 if(q.options&&q.type!=="fib"){const L="ABCDEFG";h+=`<div class="cp-opts">${q.type==="ms"?`<div class="muted">Select all that apply.</div>`:q.type==="dd"?`<div class="muted">Put these in order.</div>`:""}${q.options.map((o,i)=>`<div class="cp-opt"><span class="letter">${L[i]}</span>${esc(o)}</div>`).join("")}</div>`}
 return h}
function renderCoach(){stopSpeak();const it=C.list[C.i],n=C.steps.length,done=C.shown>=n,rec=S().coach.items[it.id];
 const steps=C.steps.slice(0,C.shown).map((s,i)=>`<div class="cstep t-${s.t} ${i===C.shown-1?"new":""}" data-step="${i+1}">${stepHTML(s)}</div>`).join("");
 A.app.innerHTML=A.shell(`<div class="coach">
  <div class="ctop"><button class="btn sec sm" id="cback">‹ Coach</button><div class="cmeta"><span class="pill">${esc(it.sub)} ${esc(SUBNAMES[it.sub]||"")}</span>${it.weak?`<span class="pill wk">★ weak area</span>`:""}${rec&&rec.got?`<span class="pill ok">✔ got it</span>`:""}</div><div class="cnum">${C.i+1} / ${C.list.length}</div></div>
  <div class="cprog"><i style="width:${(100*C.shown/n).toFixed(1)}%"></i></div>
  <div class="card cproblem"><div class="cp-kind">${it.kind==="ex"?"Worked example":"Practice question"} · ${esc(filterLabel(C.filter))}</div>${problemHTML(it)}<div class="crow">${listenBtn("clisten")}</div></div>
  <div class="csteps" id="csteps">${steps}</div>
  ${done?`<div class="card cend"><div class="cend-t">How did that go?</div><div class="bigbtns"><button class="btn big good" id="cgot">✔ Got it</button><button class="btn big again" id="cagain">↻ Review again</button><button class="btn sec big" id="cnext">Next ${it.kind==="ex"?"example":"question"} ›</button></div></div>`
   :`<div class="cnextbar"><button class="btn big next" id="cstep">${C.shown===0?"Show step 1: Given / Find":"Next step"} ›</button>${C.shown>0?`<button class="btn sec" id="cprevstep">‹ Back</button>`:""}<button class="btn sec" id="callsteps">Show all</button></div>`}
  <div class="cfoot"><button class="btn sec sm" id="cprevitem" ${C.i>0?"":"disabled"}>‹ Previous</button><span class="muted">${C.shown} of ${n} steps revealed</span><button class="btn sec sm" id="cskip">Skip ›</button></div></div>`);
 A.bindNav();
 $("#cback").onclick=()=>{stopSpeak();renderCoachHome()};
 const lb=$("#clisten");if(lb)lb.onclick=()=>{const it2=C.list[C.i];const prob=it2.kind==="ex"?it2.title+". "+it2.problem:it2.q.stem+(it2.q.options?". Options: "+it2.q.options.map((o,i)=>"ABCDEFG"[i]+", "+o).join(". "):"");
  speak([prob].concat(C.steps.slice(0,C.shown).map(stepText)),lb)};
 const ns=$("#cstep");if(ns)ns.onclick=()=>reveal(1);
 const ps=$("#cprevstep");if(ps)ps.onclick=()=>{C.shown=Math.max(0,C.shown-1);renderCoach()};
 const as=$("#callsteps");if(as)as.onclick=()=>{C.shown=n;renderCoach()};
 const g=$("#cgot");if(g)g.onclick=()=>rateCoach(true);
 const a=$("#cagain");if(a)a.onclick=()=>rateCoach(false);
 const nx=$("#cnext");if(nx)nx.onclick=()=>nextItem();
 $("#cskip").onclick=()=>nextItem();
 $("#cprevitem").onclick=()=>{if(C.i>0){C.i--;loadItem()}};
 if(C.shown>0){const el=A.app.querySelector(".cstep.new");if(el&&C.scroll){el.scrollIntoView({block:"nearest",behavior:"smooth"})}C.scroll=false}}
function reveal(){if(C.shown<C.steps.length){C.shown++;C.scroll=true;renderCoach()}}
function rateCoach(ok){const it=C.list[C.i],s=S(),r=s.coach.items[it.id]||(s.coach.items[it.id]={got:0,again:0});if(ok)r.got++;else r.again++;r.t=Date.now();r.sub=it.sub;markDay();nextItem()}
function nextItem(){stopSpeak();if(C.i<C.list.length-1){C.i++;loadItem()}else coachDone()}
function coachDone(){const cs=coachStats();A.app.innerHTML=A.shell(`<div class="card" style="text-align:center"><h2 style="justify-content:center">🎉 End of this set</h2><p>You went through all ${C.list.length} ${C.kind==="q"?"questions":"examples"} in “${esc(filterLabel(C.filter))}”.</p><div class="big">${cs.done}</div><div class="muted">coach problems marked “Got it” · streak ${streak()} day(s)</div><div class="bigbtns" style="justify-content:center"><button class="btn big" id="cagainset">Go again</button><button class="btn sec big" data-r="cards">Try flashcards</button><button class="btn sec big" data-r="home">Dashboard</button></div></div>`);
 A.bindNav();$("#cagainset").onclick=()=>startCoach(0)}

// ---------------- flashcards ----------------
const BOX=[0,1,3,7,14,30];
let F=null; // {filter,list,i,flipped,got,again,hist}
function cardList(filter){let L=CARDS.slice();
 if(filter==="weak")L=L.filter(c=>c.weak).concat(L.filter(c=>!c.weak));
 else if(filter==="due"){const now=Date.now(),c=S().cards;L=L.filter(k=>!c[k.id]||c[k.id].due<=now);L=L.filter(c=>c.weak).concat(L.filter(c=>!c.weak))}
 else if(/^\d$/.test(filter))L=L.filter(c=>String(c.area)===filter);
 else if(/^\d\.[A-I]$/.test(filter))L=L.filter(c=>c.sub===filter);
 return L}
function cardsPage(){norm();stopSpeak();F={filter:S().cardPrefs.filter||"weak",list:[],i:0,flipped:false,got:0,again:0,started:false};renderCardsHome()}
function cardFilterOptions(sel){const o=[["weak","★ Weak areas first"],["due","Due for review"]];
 for(const k of Object.keys(SPEC)){o.push([k,`${k}. ${SPEC[k]}`]);SUBS.filter(s=>s[0]===k).forEach(s=>o.push([s,`    ${s} ${SUBNAMES[s]||""}`]))}
 return o.map(([v,l])=>`<option value="${v}" ${v===sel?"selected":""}>${esc(l)}</option>`).join("")}
const cardFilterLabel=f=>f==="weak"?"Weak areas first":f==="due"?"Due for review":/^\d$/.test(f)?`${f}. ${SPEC[f]}`:f+" "+(SUBNAMES[f]||"");
function renderCardsHome(){const st=cardStats(),L=cardList(F.filter),ls=cardStats(L);
 A.app.innerHTML=A.shell(`<div class="hero cards-hero"><div class="hero-txt"><h1>🃏 Quick Swipe Flashcards</h1><p>${CARDS.length} high-yield cards from the 33 study guides: formulas, key ideas, common traps and quick mental checks. Tap to flip. Swipe right if you knew it, left to see it again.</p></div>
  <div class="rings">${A.ring(st.mastered/Math.max(1,st.total),`${st.mastered}`,"mastered","var(--good)")}${A.ring(1-st.due/Math.max(1,st.total),`${st.due}`,"due","var(--accent2)")}</div></div>
 <div class="card"><label class="fl">Deck<select id="ffilter">${cardFilterOptions(F.filter)}</select></label>
  <div class="muted">${L.length} cards · ${ls.mastered} mastered · ${ls.due} due · ${esc(cardFilterLabel(F.filter))}</div>
  <div class="bigbtns"><button class="btn big" id="fstart" ${L.length?"":"disabled"}>▶ Start cards</button></div>${!L.length?`<p class="muted">Nothing due right now. Nice work! Pick another deck.</p>`:""}</div>
 <div class="card" style="margin-top:14px"><h2>${ico("key")} Controls</h2><ul class="how"><li><b>Tap</b> the card (or press <b>Space</b>) to flip it.</li><li><b>Swipe right</b> or tap <b>Got it</b> (→ key).</li><li><b>Swipe left</b> or tap <b>Review again</b> (← key).</li></ul></div>`);
 A.bindNav();
 $("#ffilter").onchange=e=>{F.filter=e.target.value;S().cardPrefs.filter=F.filter;save();renderCardsHome()};
 const s=$("#fstart");if(s)s.onclick=()=>{F.list=cardList(F.filter);F.i=0;F.got=0;F.again=0;F.started=true;F.flipped=false;renderCard()}}
const KIND={formula:"Formula",concept:"Key idea",trap:"Common trap",check:"Quick check"};
function cardFace(c,back){if(!back){return `<div class="fc-kind k-${c.kind}">${KIND[c.kind]}</div><div class="fc-front ${c.kind==="check"?"small":""}">${esc(c.front)}</div>${c.kind==="formula"?`<div class="fc-hint">What is the formula?</div>`:c.kind==="trap"?`<div class="fc-hint">What mistake should you avoid?</div>`:c.kind==="check"?`<div class="fc-hint">${esc(c.title||"")} · try it in your head</div>`:`<div class="fc-hint">Explain it in your own words</div>`}<div class="fc-tap">tap to flip</div>`}
 return `<div class="fc-kind k-${c.kind}">${KIND[c.kind]} · answer</div><div class="fc-back ${c.kind==="formula"?"formula":""}">${esc(c.back)}</div>${c.note?`<div class="fc-note">${esc(c.note)}</div>`:""}${c.kw?`<div class="kwpills"><span class="kwpill">🔎 ${esc(c.kw)}</span></div>`:""}<div class="fc-tap">swipe → got it · ← review again</div>`}
function renderCard(){stopSpeak();const c=F.list[F.i];if(!c)return cardsDone();const r=S().cards[c.id];
 A.app.innerHTML=A.shell(`<div class="fcwrap">
  <div class="ctop"><button class="btn sec sm" id="fback">‹ Decks</button><div class="cmeta"><span class="pill">${esc(c.sub)} ${esc(SUBNAMES[c.sub]||"")}</span>${c.weak?`<span class="pill wk">★ weak area</span>`:""}${r&&r.box>=3?`<span class="pill ok">mastered</span>`:""}</div><div class="cnum">${F.i+1} / ${F.list.length}</div></div>
  <div class="cprog"><i style="width:${(100*F.i/F.list.length).toFixed(1)}%"></i></div>
  <div class="fcstage"><div class="fcstamp left">Review again</div><div class="fcstamp right">Got it</div>
   <div class="fcard ${F.flipped?"flipped":""}" id="fcard" tabindex="0" role="button" aria-label="Flashcard, tap to flip"><div class="fc-face fc-f">${cardFace(c,false)}</div><div class="fc-face fc-b">${cardFace(c,true)}</div></div></div>
  <div class="crow center">${listenBtn("flisten")}<button class="btn sec" id="fflip">↺ Flip</button></div>
  <div class="bigbtns fcbtns"><button class="btn big again" id="fagain">← Review again</button><button class="btn big good" id="fgot">Got it →</button></div>
  <div class="cfoot"><span class="muted">Session: ✔ ${F.got} · ↻ ${F.again}</span><span class="muted hide-sm">Space flip · ← review · → got it</span></div></div>`);
 A.bindNav();
 $("#fback").onclick=()=>{stopSpeak();renderCardsHome()};
 const card=$("#fcard");
 $("#fflip").onclick=()=>flip();
 $("#fgot").onclick=()=>rateCard(true);
 $("#fagain").onclick=()=>rateCard(false);
 const lb=$("#flisten");if(lb)lb.onclick=()=>{const parts=[KIND[c.kind]+". "+c.front];if(F.flipped)parts.push("Answer. "+c.back+(c.note?". "+c.note:""));speak(parts,lb)};
 bindSwipe(card)}
function flip(){F.flipped=!F.flipped;const c=$("#fcard");if(c)c.classList.toggle("flipped",F.flipped);stopSpeak()}
function rateCard(ok){const c=F.list[F.i];if(!c)return;const s=S(),r=s.cards[c.id]||(s.cards[c.id]={box:0,got:0,again:0});
 if(ok){r.got++;r.box=Math.min(BOX.length-1,(r.box||0)+1);F.got++}else{r.again++;r.box=0;F.again++}
 r.due=Date.now()+(ok?BOX[r.box]*DAY:10*60*1000);r.t=Date.now();markDay();
 const el=$("#fcard");if(el){el.classList.add(ok?"fly-r":"fly-l")}
 stopSpeak();setTimeout(()=>{ if(ok)F.i++; else {F.list.push(c);F.i++} F.flipped=false; if(F.i>=F.list.length)cardsDone(); else renderCard(); },el?180:0)}
function bindSwipe(card){let x0=null,y0=null,dx=0,moved=false,pid=null;
 card.addEventListener("pointerdown",e=>{x0=e.clientX;y0=e.clientY;dx=0;moved=false;pid=e.pointerId;card.style.transition="none"});
 card.addEventListener("pointermove",e=>{if(x0===null)return;dx=e.clientX-x0;const dy=e.clientY-y0;if(Math.abs(dx)>8||Math.abs(dy)>8)moved=true;if(Math.abs(dx)>Math.abs(dy)){card.style.transform=`translateX(${dx}px) rotate(${dx/25}deg)`;const st=card.parentElement;st.classList.toggle("show-r",dx>40);st.classList.toggle("show-l",dx<-40)}});
 const end=e=>{if(x0===null)return;const st=card.parentElement;st.classList.remove("show-r","show-l");card.style.transition="";
  if(dx>80){x0=null;return rateCard(true)} if(dx<-80){x0=null;return rateCard(false)}
  card.style.transform="";const wasMoved=moved;x0=null;if(!wasMoved)flip()};
 card.addEventListener("pointerup",end);card.addEventListener("pointercancel",()=>{x0=null;card.style.transform="";card.style.transition=""})}
function cardsDone(){const st=cardStats();A.app.innerHTML=A.shell(`<div class="card" style="text-align:center"><h2 style="justify-content:center">🎉 Deck finished</h2><div class="big">✔ ${F.got} · ↻ ${F.again}</div><div class="muted">${st.mastered} of ${st.total} cards mastered · ${st.due} due for review · streak ${streak()} day(s)</div><div class="bigbtns" style="justify-content:center"><button class="btn big" id="frestart">Same deck again</button><button class="btn sec big" data-r="cards">Choose deck</button><button class="btn sec big" data-r="coach">Coach mode</button></div></div>`);
 A.bindNav();$("#frestart").onclick=()=>{F.list=cardList(F.filter);F.i=0;F.got=0;F.again=0;F.flipped=false;if(!F.list.length)return renderCardsHome();renderCard()}}
document.addEventListener("keydown",e=>{if(!F||!F.started||A.route!=="cards"||!$("#fcard"))return;if(e.target&&/input|select|textarea/i.test(e.target.tagName))return;
 if(e.key===" "||e.key==="Enter"){e.preventDefault();flip()}else if(e.key==="ArrowRight"){e.preventDefault();rateCard(true)}else if(e.key==="ArrowLeft"){e.preventDefault();rateCard(false)}});
document.addEventListener("keydown",e=>{if(!C||!C.started||A.route!=="coach"||!$(".coach"))return;if(e.target&&/input|select|textarea/i.test(e.target.tagName))return;
 if((e.key===" "||e.key==="ArrowRight"||e.key==="Enter")&&C.shown<C.steps.length){e.preventDefault();reveal()}});

// ---------------- dashboard strip + mobile nav ----------------
function dashStrip(){norm();const cs=coachStats(),st=cardStats(),stk=streak();
 return `<div class="quick5" id="quick5"><div class="q5-h"><div><b>⚡ Quick 5-Minute Practice</b><div class="muted">Short, friendly practice. No timer, no pressure.</div></div><div class="q5-streak" title="Days in a row with Coach or Flashcards practice">🔥 ${stk} day${stk===1?"":"s"}${todayCount()?" · practiced today":""}</div></div>
 <div class="q5-grid">
  <button class="q5 coach" data-r="coach"><span class="q5-i">🧭</span><b>Coach Mode</b><small>Step by step · ${cs.done} done</small></button>
  <button class="q5 cards" data-r="cards"><span class="q5-i">🃏</span><b>Flashcards</b><small>${st.due} due · ${st.mastered} mastered</small></button>
  <button class="q5 guides" data-r="guides"><span class="q5-i">📗</span><b>Study Guides</b><small>33 subsection guides</small></button>
  <button class="q5 exam" data-r="exam"><span class="q5-i">⏱️</span><b>Exam Mode</b><small>CBT simulator</small></button>
 </div></div>`}
function mobileNav(){const r=A.route;const it=[["home","Home","home"],["coach","Coach","compass"],["cards","Cards","cards"],["guides","Guides","book"],["exam","Exam","clock"]];
 return `<nav class="mnav" aria-label="Quick navigation">${it.map(([k,l,i])=>`<a data-r="${k}" class="${r===k?"on":""}">${ico(i)}<span>${l}</span></a>`).join("")}</nav>`}
window.__V7={coachPage,cardsPage,dashStrip,mobileNav,norm,streak,coachStats,cardStats,speakText,EX,QS,CARDS,buildSteps,WEAK,
 counts:{examples:EX.length,questions:QS.length,cards:CARDS.length}};
 if(A.route==="home"&&!document.getElementById("quick5"))A.go("home");
};
window.__V7boot();
