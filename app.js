/* Project Cost & Timeline Estimator — CreatorLab Tools (App #25, $19)
   Pure HTML/CSS/JS. Demo mode (EN+BN) + BYOK Gemini/OpenAI. Key in localStorage only.
   Checks: (1) Live AI / Demo badge, (2) Gemini gemini-2.5-flash fallback gemini-1.5-flash
   + OpenAI gpt-4o-mini with friendly error + demo fallback, (3) any language with own key,
   (4) README 3-step setup. Calculated numbers / user facts are never invented by AI. */
const STORAGE_KEY="project-cost-estimator-settings";
const APP_TITLE="Project Cost & Timeline Estimator";
const HONEST_NOTE="Estimates only, calculated locally from your scope, complexity and hourly rate. Actual hours vary; lock the scope in writing before confirming a fixed price. No income or client acceptance is guaranteed.";
const DOWNLOAD_NAME="project-cost-estimate.txt";
const FIELD_IDS=["projectType", "features", "complexity", "hourlyRate", "currency", "revisions", "rush", "language", "tone"];
const NUM_FIELDS=["hourlyRate", "revisions"];

"use strict";
const $=(id)=>(typeof document!=="undefined"?document.getElementById(id):null);
const els={form:$("generatorForm"),generateBtn:$("generateBtn"),status:$("status"),errorBanner:$("errorBanner"),
resultsSection:$("resultsSection"),results:$("results"),resultsMeta:$("resultsMeta"),regenerate:$("regenerate"),
copyAll:$("copyAll"),downloadTxt:$("downloadTxt"),modeBadge:$("modeBadge"),modeBadge2:$("modeBadge2"),
openSettings:$("openSettings"),closeSettings:$("closeSettings"),modal:$("settingsModal"),provider:$("provider"),
apiKey:$("apiKey"),model:$("model"),modelHint:$("modelHint"),toggleKey:$("toggleKey"),clearKey:$("clearKey"),
saveSettings:$("saveSettings"),settingsStatus:$("settingsStatus"),toast:$("toast")};
const DEFAULT_MODELS={gemini:"gemini-2.5-flash",openai:"gpt-4o-mini"};
const GEMINI_FALLBACK_MODEL="gemini-1.5-flash";
let lastPack=null,lastInput=null,variation=0;
function loadSettings(){try{const s=JSON.parse(localStorage.getItem(STORAGE_KEY)||"{}");
 return{provider:s.provider==="openai"?"openai":"gemini",apiKey:s.apiKey||"",model:s.model||""};}
 catch{return{provider:"gemini",apiKey:"",model:""};}}
function settingsFromForm(){const provider=els.provider.value==="openai"?"openai":"gemini";
 return{provider,apiKey:els.apiKey.value.trim(),model:els.model.value.trim()||DEFAULT_MODELS[provider]};}
function modeBadgeText(s){return s&&s.apiKey?`🟢 Live AI Active (${s.provider==="openai"?"OpenAI":"Gemini"})`:"🟡 Free Demo Mode";}
function refreshModeBadge(){const s=loadSettings(),t=modeBadgeText(s);
 for(const b of[els.modeBadge,els.modeBadge2]){if(!b)continue;b.textContent=t;
 b.classList.toggle("badge-live",!!s.apiKey);b.classList.toggle("badge-demo",!s.apiKey);}}
function openSettings(){const s=loadSettings();els.provider.value=s.provider;els.apiKey.value=s.apiKey;
 els.model.value=s.model||DEFAULT_MODELS[s.provider];updateModelHint(false);
 els.modal.classList.remove("hidden");els.apiKey.focus();}
function closeSettings(){els.modal.classList.add("hidden");els.openSettings.focus();}
function updateModelHint(reset=true){const p=els.provider.value==="openai"?"openai":"gemini";
 if(reset&&(!els.model.value.trim()||Object.values(DEFAULT_MODELS).includes(els.model.value.trim())||els.model.value.trim()===GEMINI_FALLBACK_MODEL))els.model.value=DEFAULT_MODELS[p];
 els.modelHint.textContent=p==="gemini"?`Default: ${DEFAULT_MODELS.gemini} (falls back to ${GEMINI_FALLBACK_MODEL} if unavailable). Change only if your provider account uses a different model.`:`Default: ${DEFAULT_MODELS.openai}. Change only if your provider account uses a different model.`;}
function showToast(m){els.toast.textContent=m;els.toast.classList.remove("hidden");setTimeout(()=>els.toast.classList.add("hidden"),2200);}
async function copyText(text,message="Copied to clipboard"){try{await navigator.clipboard.writeText(text);showToast(message);}
 catch{const ta=document.createElement("textarea");ta.value=text;document.body.appendChild(ta);ta.select();document.execCommand("copy");ta.remove();showToast(message);}}
function clean(t){return String(t||"").trim().replace(/\s+/g," ");}
function cleanLines(t){return String(t||"").split(/[\n,;]+/).map(x=>x.replace(/^[-•*\d.)\s]+/,"").trim()).filter(Boolean);}
function escapeHtml(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function parseNumber(v){if(v===null||v===undefined)return 0;
 const s=String(v).trim().toLowerCase().replace(/,/g,"").replace(/[$€£৳₹₱]/g,"");
 const m=s.match(/^([\d.]+)\s*([kmb])?/);if(!m)return 0;
 const mult=m[2]==="k"?1e3:m[2]==="m"?1e6:m[2]==="b"?1e9:1;const n=parseFloat(m[1])*mult;
 return Number.isFinite(n)?n:0;}
const CURRENCIES={USD:"$",EUR:"€",GBP:"£",BDT:"৳",INR:"₹",AUD:"A$",CAD:"C$",AED:"AED ",PKR:"Rs ",PHP:"₱"};
function money(n,currency="USD"){const sym=CURRENCIES[currency]||`${currency} `;
 const r=Math.abs(n)<100&&n%1!==0?Math.round(n*100)/100:Math.round(n);
 return`${sym}${r.toLocaleString("en-US",{maximumFractionDigits:2})}`;}
function roundNice(n){if(n<=0)return 0;if(n<20)return Math.max(1,Math.round(n));if(n<100)return Math.round(n/5)*5;
 if(n<1000)return Math.round(n/10)*10;if(n<10000)return Math.round(n/50)*50;
 if(n<100000)return Math.round(n/100)*100;return Math.round(n/500)*500;}
const clamp=(n,lo,hi)=>Math.min(hi,Math.max(lo,n));
const bnOf=(input)=>input.language==="Bangla";

/* Project Cost & Timeline Estimator — hours/prices ALWAYS calculated locally. */
const BASE_HOURS={"Landing page":18,"Business website":38,"E-commerce store":60,"Brand identity":30,
 "Logo design":14,"Video editing project":16,"Social media design pack":20,"Web app / SaaS MVP":90,
 "Mobile app":110,"Other project":30};
const COMPLEXITY={"Simple":{mult:0.85,perFeature:2},"Standard":{mult:1,perFeature:3},
 "Complex":{mult:1.35,perFeature:4},"Very complex":{mult:1.7,perFeature:7}};
const RUSH={"No rush (normal timeline)":1,"Rush / priority (+25%)":1.25,"Urgent — 48-72 hours (+50%)":1.5};
function calculate(input){
 const features=cleanLines(input.features);
 const cx=COMPLEXITY[input.complexity]||COMPLEXITY.Standard;
 const base=(BASE_HOURS[input.projectType]||30)*cx.mult;
 const featureHours=features.length*cx.perFeature;
 const core=base+featureHours;
 const revisions=clamp(Math.round(input.revisionsNum||2),0,10);
 const revisionHours=core*0.04*revisions;
 const totalHours=Math.max(2,Math.round(core+revisionHours));
 const rate=Math.max(0,input.hourlyRateNum||0);
 const rushMult=RUSH[input.rush]||1;
 const phases=[["Discovery & planning",0.10],["Design / concept",0.28],["Build / production",0.38],
  ["Revisions",totalHours?revisionHours/totalHours:0.12],["Testing, polish & launch",0.12],
  ["Project management & communication",0.08]];
 const phaseSum=phases.reduce((a,p)=>a+p[1],0);
 const phaseRows=phases.map(([name,share])=>({name,hours:Math.max(1,Math.round(totalHours*share/phaseSum))}));
 const tier=(factor,label)=>{const h=Math.max(2,Math.round(totalHours*factor));
  return{label,hours:h,price:roundNice(h*rate*rushMult)};};
 const tiers={basic:tier(0.75,"Basic"),pro:tier(1,"Pro"),enterprise:tier(1.45,"Enterprise")};
 const billablePerWeek=20;
 const normalWeeks=Math.max(1,Math.ceil(totalHours/billablePerWeek));
 const rushWeeks=Math.max(1,Math.ceil(totalHours/32));
 const timeline=input.rush.startsWith("Urgent")?"48-72 hours (urgent, scope must be locked)"
  :input.rush.startsWith("Rush")?`~${rushWeeks} week${rushWeeks>1?"s":""} on priority (rush)`
  :`${normalWeeks} week${normalWeeks>1?"s":""} at ~${billablePerWeek} focused hours/week`;
 const timelineBn=input.rush.startsWith("Urgent")?"৪৮–৭২ ঘণ্টা (জরুরি, স্কোপ লক থাকতে হবে)"
  :input.rush.startsWith("Rush")?`অগ্রাধিকার ভিত্তিতে ~${rushWeeks} সপ্তাহ (রাশ)`
  :`সপ্তাহে ~${billablePerWeek} ফোকাসড ঘণ্টা ধরে ${normalWeeks} সপ্তাহ`;
 return{features,cx,base:Math.round(base),featureHours,revisionHours:Math.round(revisionHours),
  revisions,totalHours,rate,rushMult,phaseRows,tiers,timeline,timelineBn,normalWeeks,currency:input.currency||"USD"};
}
function validateInput(input){
 if(!clean(input.features))return["Please list the features / scope (one per line), e.g. Home page, Booking form, Payments.","features"];
 if(!input.hourlyRateNum)return["Please enter your hourly rate (e.g. 40).","hourlyRate"];
 return null;}
function demoResult(input){
 const c=calculate(input),bn=bnOf(input),M=n=>money(n,c.currency);
 const featList=c.features.map(f=>`• ${f}`).join("\n");
 const phaseText=c.phaseRows.map(p=>`• ${p.name}: ~${p.hours} h`).join("\n")
  +`\n${bn?"মোট আনুমানিক":"Total estimated"}: ~${c.totalHours} h (${bn?"বেস":"base"} ${c.base} h + ${bn?"ফিচার":"features"} ${c.featureHours} h + ${bn?"রিভিশন":"revisions"} ${c.revisionHours} h)`;
 const tierText=[
  `BASIC — ${M(c.tiers.basic.price)} (~${c.tiers.basic.hours} h)`,
  bn?"কোর স্কোপ শুধু, সবচেয়ে জরুরি ফিচার, ১ রাউন্ড রিভিশন, স্ট্যান্ডার্ড সাপোর্ট।":"Core scope only, must-have features, 1 revision round, standard support.",
  ``,`PRO — ${M(c.tiers.pro.price)} (~${c.tiers.pro.hours} h) ★ ${bn?"সুপারিশকৃত":"recommended"}`,
  bn?`সম্পূর্ণ স্কোপ (${c.features.length}টি ফিচার), ${c.revisions} রাউন্ড রিভিশন, টেস্টিং ও লঞ্চ সাপোর্ট।`:`Full scope (${c.features.length} features), ${c.revisions} revision rounds, testing and launch support.`,
  ``,`ENTERPRISE — ${M(c.tiers.enterprise.price)} (~${c.tiers.enterprise.hours} h)`,
  bn?"সম্পূর্ণ স্কোপ + অতিরিক্ত পলিশ, অগ্রাধিকার সাপোর্ট, ডকুমেন্টেশন/হ্যান্ডওভার ও লঞ্চের পরের যত্ন।":"Full scope plus extra polish, priority support, documentation/handover and post-launch care.",
  ``,bn?`সব দামে ${input.rush} ধরা আছে। স্কোপ বদলালে দাম ও সময় বদলাবে।`:`All prices include: ${input.rush}. If scope changes, price and timeline change too.`
 ].join("\n");
 const timelineText=bn
  ?`আনুমানিক সময়: ${c.timelineBn}\nমোট কাজ: ~${c.totalHours} ঘণ্টা\n\nধাপ অনুযায়ী:\n${phaseText}\n\nনোট: ক্লায়েন্টের ফিডব্যাক/কনটেন্ট দেরি হলে ডেলিভারিও পিছিয়ে যাবে। শুরুতে স্কোপ লক করে নিন।`
  :`Estimated timeline: ${c.timeline}\nTotal work: ~${c.totalHours} hours\n\nBy phase:\n${phaseText}\n\nNote: late client feedback or content pushes delivery back day-for-day. Lock the scope before starting.`;
 const quote=bn
  ?`বিষয়: ${input.projectType} — কোট ও সময়সীমা\n\nহ্যালো,\n\nধন্যবাদ বিস্তারিত জানানোর জন্য। আপনার স্কোপ অনুযায়ী (${c.features.length}টি ফিচার, ${input.complexity} জটিলতা) আনুমানিক ~${c.totalHours} ঘণ্টা কাজ লাগবে।\n\n• Basic: ${M(c.tiers.basic.price)} — কোর স্কোপ\n• Pro: ${M(c.tiers.pro.price)} — সম্পূর্ণ স্কোপ (সুপারিশকৃত)\n• Enterprise: ${M(c.tiers.enterprise.price)} — সম্পূর্ণ স্কোপ + অগ্রাধিকার সাপোর্ট\n\nসময়সীমা: ${c.timelineBn}। ${c.revisions} রাউন্ড রিভিশন ধরা আছে; অতিরিক্ত স্কোপ আলাদা কোট হবে।\n\nকোন প্যাকেজটি নিতে চান জানালে আমি শুরু করার ধাপ পাঠিয়ে দেব।\n\nশুভেচ্ছা`
  :`Subject: ${input.projectType} — quote and timeline\n\nHi,\n\nThanks for the details. Based on your scope (${c.features.length} features, ${input.complexity.toLowerCase()} complexity), I estimate ~${c.totalHours} hours of work.\n\n• Basic: ${M(c.tiers.basic.price)} — core scope\n• Pro: ${M(c.tiers.pro.price)} — full scope (recommended)\n• Enterprise: ${M(c.tiers.enterprise.price)} — full scope + priority support\n\nTimeline: ${c.timeline}. ${c.revisions} revision rounds are included; anything outside this scope is quoted separately.\n\nTell me which package fits and I'll send the next steps to get started.\n\nBest regards`;
 const summary=bn
  ?`${input.projectType} (${input.complexity}): ~${c.totalHours} ঘণ্টা, Pro প্যাকেজ ${M(c.tiers.pro.price)}, সময় ${c.timelineBn}। এটি স্কোপ-ভিত্তিক আনুমানিক হিসাব — চূড়ান্ত দাম স্কোপ লক করার পর নিশ্চিত করুন।`
  :`${input.projectType} (${input.complexity.toLowerCase()}): ~${c.totalHours} hours, Pro package ${M(c.tiers.pro.price)}, timeline ${c.timeline}. This is a scope-based estimate — confirm the final price once scope is locked.`;
 return{calc:c,heroValue:M(c.tiers.pro.price),heroLabel:bn?"Pro প্যাকেজ (সুপারিশকৃত কোট)":"Pro package (recommended quote)",
  summary,
  boxes:[
   {label:bn?"Basic":"Basic",value:M(c.tiers.basic.price),small:`~${c.tiers.basic.hours} h`},
   {label:bn?"Pro ★":"Pro ★",value:M(c.tiers.pro.price),small:`~${c.tiers.pro.hours} h`},
   {label:bn?"Enterprise":"Enterprise",value:M(c.tiers.enterprise.price),small:`~${c.tiers.enterprise.hours} h`},
   {label:bn?"মোট ঘণ্টা":"Total hours",value:`~${c.totalHours} h`,small:`${c.features.length} ${bn?"ফিচার":"features"}`},
   {label:bn?"সময়সীমা":"Timeline",value:bn?c.timelineBn:c.timeline,small:input.rush},
   {label:bn?"ঘণ্টার রেট":"Hourly rate",value:`${M(c.rate)}/h`,small:input.complexity}],
  cards:[
   {title:bn?"ধাপ অনুযায়ী ঘণ্টা":"Phase breakdown (hours)",sub:bn?"কোথায় সময় যাবে":"Where the time goes",body:phaseText+"\n\n"+(bn?"স্কোপ:":"Scope:")+"\n"+featList},
   {title:bn?"Basic / Pro / Enterprise প্যাকেজ":"Basic / Pro / Enterprise tiers",sub:bn?"তিনটি অপশন দিন, একটি দাম নয়":"Give three options, not one price",body:tierText},
   {title:bn?"টাইমলাইন":"Timeline",sub:bn?"ডেলিভারির আনুমানিক সময়":"Estimated delivery",body:timelineText},
   {title:bn?"ক্লায়েন্টকে কোট মেসেজ":"Quote message to client",sub:bn?"কপি করে পাঠান":"Copy and send",body:quote}],
  checks:[
   {ok:c.features.length>=3,label:bn?"স্কোপে অন্তত ৩টি ফিচার আছে":"Scope lists at least 3 features"},
   {ok:c.rate>0,label:bn?"ঘণ্টার রেট দেওয়া আছে":"Hourly rate given"},
   {ok:c.revisions>=1&&c.revisions<=4,label:bn?"রিভিশন রাউন্ড সীমিত (১–৪)":"Revision rounds capped (1-4)"},
   {ok:input.complexity!=="Simple"||c.features.length<=5,label:bn?"জটিলতা স্কোপের সাথে মেলে":"Complexity matches scope size"},
   {ok:(!input.rush.startsWith("Urgent")||c.totalHours<=30)&&(!input.rush.startsWith("Rush")||c.totalHours<=140),label:bn?"রাশ টাইমলাইন বাস্তবসম্মত":"Rush timeline is realistic for the hours"},
   {ok:c.tiers.basic.price<c.tiers.pro.price&&c.tiers.pro.price<c.tiers.enterprise.price,label:bn?"তিনটি টিয়ারের দাম আলাদা":"Three tiers clearly separated"}],
  nextStep:bn?`পরের ধাপ: Pro (${M(c.tiers.pro.price)}) সুপারিশ করে কোট পাঠান, স্কোপ লিখিতভাবে লক করুন, আর অতিরিক্ত কাজের জন্য আলাদা কোটের কথা জানিয়ে রাখুন।`
   :`Next step: send the quote recommending Pro (${M(c.tiers.pro.price)}), lock the scope in writing, and state that extra work is quoted separately.`};
}
function buildPrompt(input){
 const c=calculate(input),M=n=>money(n,c.currency),d=demoResult(input);
 return `You are a freelance project estimator. Rewrite the wording below in ${input.language}, ${input.tone} tone. Use these LOCALLY CALCULATED numbers EXACTLY — never invent different hours, prices or timelines.
Project: ${input.projectType} | Complexity: ${input.complexity} | Rate: ${M(c.rate)}/h | Revisions: ${c.revisions} | Rush: ${input.rush}
Features: ${c.features.join("; ")}
Calculated: total ~${c.totalHours}h, Basic ${M(c.tiers.basic.price)} (~${c.tiers.basic.hours}h), Pro ${M(c.tiers.pro.price)} (~${c.tiers.pro.hours}h), Enterprise ${M(c.tiers.enterprise.price)} (~${c.tiers.enterprise.hours}h), timeline ${c.timeline}.
Phases: ${c.phaseRows.map(p=>p.name+" ~"+p.hours+"h").join(", ")}.
Honest limit: this is a scope-based estimate, not a fixed-price guarantee; scope changes change price/timeline.
Return ONLY valid JSON (no fences): {"summary":"2 sentences with Pro price + timeline, labelled estimate","cards":[{"body":"phase breakdown lines"},{"body":"Basic/Pro/Enterprise tier lines"},{"body":"timeline with phase notes"},{"body":"quote message to client with subject"}],"nextStep":"one concrete next step"}
Card order must match: ${d.cards.map(x=>x.title).join(" | ")}. Line breaks as \\n. Write everything in ${input.language}.`;
}

const SAMPLES=[
 {
  "projectType": "Business website",
  "features": "Home page\nAbout + services pages\nBooking form\nBlog\nContact + map\nBasic SEO setup",
  "complexity": "Standard",
  "hourlyRate": "40",
  "currency": "USD",
  "revisions": "2",
  "rush": "No rush (normal timeline)",
  "language": "English",
  "tone": "Friendly & professional"
 },
 {
  "projectType": "E-commerce store",
  "features": "Product catalog\nCart + checkout\nOnline payments\nDiscount codes\nOrder emails\nAdmin dashboard",
  "complexity": "Complex",
  "hourlyRate": "55",
  "currency": "USD",
  "revisions": "3",
  "rush": "Rush / priority (+25%)",
  "language": "English",
  "tone": "Confident & direct"
 },
 {
  "projectType": "Brand identity",
  "features": "Logo suite\nColor palette\nTypography guide\nBusiness card\nSocial media kit",
  "complexity": "Standard",
  "hourlyRate": "2500",
  "currency": "BDT",
  "revisions": "2",
  "rush": "No rush (normal timeline)",
  "language": "Bangla",
  "tone": "Friendly & professional"
 }
];

function parseAIJson(text){const c=String(text||"").replace(/```json|```/g,"").trim();
 const s=c.indexOf("{"),e=c.lastIndexOf("}");if(s<0||e<=s)throw new Error("AI returned no JSON");
 return JSON.parse(c.slice(s,e+1));}
function normalizeAIPack(obj,input){const fb=demoResult(input);
 const cards=fb.cards.map((card,i)=>{const ai=Array.isArray(obj?.cards)?obj.cards[i]:null;
  const body=ai&&typeof ai==="object"?String(ai.body||"").trim():"";
  return{title:card.title,sub:card.sub,body:body||card.body};});
 return{...fb,summary:clean(obj?.summary)||fb.summary,cards,nextStep:clean(obj?.nextStep)||fb.nextStep};}
function friendlyError(err){const msg=String(err?.message||err||"");let d="network or provider error";
 if(/\b(400|401|403)\b|api key|invalid|permission|unauthorized/i.test(msg))d="the API key was rejected";
 else if(/\b429\b|quota|rate limit/i.test(msg))d="provider quota / rate limit reached";
 else if(/\b404\b|not found|model/i.test(msg))d="the selected model was not found for this key";
 else if(/failed to fetch|network/i.test(msg))d="network error — check your connection";
 return`API Key error: Please check your key in Settings or clear it to use Demo Mode. (${d}) Showing the demo result instead.`;}
async function fetchGemini(model,apiKey,prompt){
 const res=await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`,
 {method:"POST",headers:{"Content-Type":"application/json"},
  body:JSON.stringify({contents:[{parts:[{text:prompt}]}],generationConfig:{temperature:0.7}})});
 if(!res.ok)throw new Error(`Gemini ${res.status}: ${(await res.text()).slice(0,200)}`);
 const data=await res.json();
 return data?.candidates?.[0]?.content?.parts?.map(x=>x.text||"").join("")||"";}
async function callAI(input,settings){const prompt=buildPrompt(input);
 const model=settings.model||DEFAULT_MODELS[settings.provider];let text="";
 if(settings.provider==="gemini"){try{text=await fetchGemini(model,settings.apiKey,prompt);}
  catch(err){if(model===DEFAULT_MODELS.gemini&&/\b(400|404)\b|not found|model/i.test(String(err?.message||err)))
   text=await fetchGemini(GEMINI_FALLBACK_MODEL,settings.apiKey,prompt);else throw err;}}
 else{const res=await fetch("https://api.openai.com/v1/chat/completions",{method:"POST",
  headers:{"Content-Type":"application/json",Authorization:`Bearer ${settings.apiKey}`},
  body:JSON.stringify({model,messages:[{role:"user",content:prompt}],temperature:0.7})});
  if(!res.ok)throw new Error(`OpenAI ${res.status}: ${(await res.text()).slice(0,200)}`);
  const data=await res.json();text=data?.choices?.[0]?.message?.content||"";}
 if(!clean(text))throw new Error("AI returned an empty response");
 return normalizeAIPack(parseAIJson(text),input);}
function packToText(pack,input){return[APP_TITLE.toUpperCase(),pack.heroLabel+": "+pack.heroValue,"",
 "SUMMARY",pack.summary,"",...pack.boxes.map(b=>`- ${b.label}: ${b.value}${b.small?" ("+b.small+")":""}`),"",
 ...pack.cards.flatMap(c=>[c.title.toUpperCase(),c.body,""]),
 "CHECK",...pack.checks.map(c=>`${c.ok?"✓":"△"} ${c.label}`),"",pack.nextStep,"",HONEST_NOTE].join("\n");}
function packCard(card){return`<article class="pack-card"><div class="pack-head"><div><h3>${escapeHtml(card.title)}</h3><p>${escapeHtml(card.sub)}</p></div><button class="btn btn-ghost copy-block" type="button" data-copy="${escapeHtml(card.body)}">Copy</button></div><pre class="pack-body">${escapeHtml(card.body)}</pre></article>`;}
function render(pack,input){els.results.innerHTML=[
 `<article class="rate-hero"><div class="range">${escapeHtml(pack.heroValue)}</div><p><strong>${escapeHtml(pack.heroLabel)}</strong></p><p>${escapeHtml(pack.summary)}</p></article>`,
 `<div class="rate-grid">${pack.boxes.map(b=>`<div class="rate-box"><span>${escapeHtml(b.label)}</span><strong>${escapeHtml(b.value)}</strong><small>${escapeHtml(b.small||"")}</small></div>`).join("")}</div>`,
 ...pack.cards.map(packCard),
 `<article class="pack-card"><div class="pack-head"><div><h3>${bnOf(input)?"চেক":"Check"}</h3><p>${pack.checks.filter(c=>c.ok).length}/${pack.checks.length}</p></div></div><ul class="check-list">${pack.checks.map(c=>`<li class="${c.ok?"ok":"warn"}">${c.ok?"✓":"△"} ${escapeHtml(c.label)}</li>`).join("")}</ul><p class="delivery">${escapeHtml(pack.nextStep)}</p></article>`
 ].join("");els.resultsSection.classList.remove("hidden");}
function readInput(){const input={};for(const id of FIELD_IDS){input[id]=$(id)?$(id).value.trim():"";
 if(NUM_FIELDS.includes(id))input[id+"Num"]=parseNumber(input[id]);}return input;}
async function generate(){const input=readInput();
 els.errorBanner.classList.add("hidden");els.errorBanner.textContent="";
 const problem=validateInput(input);
 if(problem){els.status.textContent=problem[0];const f=$(problem[1]);if(f)f.focus();return;}
 lastInput=input;const settings=loadSettings();els.generateBtn.disabled=true;
 try{if(settings.apiKey){
   els.status.textContent=`🟢 Live AI Active (${settings.provider==="openai"?"OpenAI":"Gemini"}) — generating in ${input.language}…`;
   try{lastPack=await callAI(input,settings);
    els.status.textContent="Done — AI result generated. Calculated numbers / your facts stay as entered; AI wrote the wording.";}
   catch(err){lastPack=demoResult(input);const f=friendlyError(err);
    els.errorBanner.textContent=f;els.errorBanner.classList.remove("hidden");els.status.textContent=f;}}
  else{lastPack=demoResult(input);
   els.status.textContent=(input.language==="Bangla"||input.language==="English")
    ?"Done — demo result generated. Add your API key in Settings for Live AI in any language."
    :`Done — demo mode supports English + Bangla, so this result is in English. Add your Gemini/OpenAI key in Settings for ${input.language}.`;}
  render(lastPack,input);els.resultsSection.scrollIntoView({behavior:"smooth",block:"start"});
 }finally{els.generateBtn.disabled=false;}}
function applySample(i){const s=SAMPLES[i];if(!s)return;
 for(const[id,value]of Object.entries(s)){const el=$(id);if(el)el.value=value;}
 variation=0;generate();}
if(typeof document!=="undefined"&&els.form){
 els.form.addEventListener("submit",e=>{e.preventDefault();variation=0;generate();});
 els.regenerate.addEventListener("click",()=>{variation+=1;generate();});
 els.copyAll.addEventListener("click",()=>{if(lastPack)copyText(packToText(lastPack,lastInput),"Full report copied");});
 els.downloadTxt.addEventListener("click",()=>{if(!lastPack)return;
  const blob=new Blob([packToText(lastPack,lastInput)],{type:"text/plain"});
  const a=document.createElement("a");a.href=URL.createObjectURL(blob);
  a.download=DOWNLOAD_NAME;a.click();URL.revokeObjectURL(a.href);});
 els.results.addEventListener("click",e=>{const btn=e.target.closest(".copy-block");
  if(btn)copyText(btn.dataset.copy||"");});
 document.querySelectorAll(".chip").forEach(chip=>chip.addEventListener("click",()=>applySample(Number(chip.dataset.sample))));
 els.openSettings.addEventListener("click",openSettings);
 els.closeSettings.addEventListener("click",closeSettings);
 els.modal.addEventListener("click",e=>{if(e.target===els.modal)closeSettings();});
 els.provider.addEventListener("change",()=>updateModelHint(true));
 els.toggleKey.addEventListener("click",()=>{const show=els.apiKey.type==="password";
  els.apiKey.type=show?"text":"password";els.toggleKey.textContent=show?"Hide":"Show";});
 els.saveSettings.addEventListener("click",()=>{const s=settingsFromForm();
  localStorage.setItem(STORAGE_KEY,JSON.stringify(s));refreshModeBadge();
  els.settingsStatus.textContent=s.apiKey?`Saved. ${modeBadgeText(s)} — your key stays in this browser.`:"Saved. 🟡 Free Demo Mode — no key added.";
  showToast(s.apiKey?"Live AI Active":"Demo Mode");});
 els.clearKey.addEventListener("click",()=>{localStorage.removeItem(STORAGE_KEY);els.apiKey.value="";
  refreshModeBadge();els.settingsStatus.textContent="Key removed. 🟡 Free Demo Mode.";});
 refreshModeBadge();}
if(typeof module!=="undefined"&&module.exports){
 module.exports={demoResult,normalizeAIPack,parseAIJson,buildPrompt,packToText,parseNumber,money,roundNice,escapeHtml,modeBadgeText,friendlyError,DEFAULT_MODELS,GEMINI_FALLBACK_MODEL,SAMPLES,validateInput};}
