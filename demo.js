// =====================================================================
// FOYER — MODE DÉMO : tout reste sur cet appareil (aucune donnée envoyée)
// =====================================================================
(function(){
window.DEMO=true;
const KEY="fm_demo_db",now=()=>new Date().toISOString();
const dk=d=>{d=new Date(d);d.setMinutes(d.getMinutes()-d.getTimezoneOffset());return d.toISOString().slice(0,10)};
const td=()=>dk(new Date()),ago=m=>new Date(Date.now()-m*6e4).toISOString(),plusD=n=>dk(new Date(Date.now()+n*864e5));
const TABLES=["profiles","log","waiting","service_points","service_requests","schedule","outings","goals","settings","products","tasks","todos","ideas","recipes","menu","messages","birthdays","gifts","infos","loans","pending","rewards","redemptions","deadlines","alerts","cancels","assigns","rappels","bud_fixed","bud_paid","bud_tx","bud_caps","bud_goals","bud_pocket","favs","routines","routine_done","vacances","push_subscriptions"];
let T=null,nid=1,BLOB={};
function loadDb(){try{const j=JSON.parse(localStorage.getItem(KEY)||"null");if(j&&j.T){T=j.T;nid=j.nid||1000}}catch(_){T=null}}
function saveDb(){try{localStorage.setItem(KEY,JSON.stringify({T,nid}))}catch(_){}}
loadDb();
window.demoHasFamily=()=>!!(T&&T.profiles&&T.profiles.length);
window.demoMe=()=>T&&T._me||null;

// ---------- Fausse base (même façon de faire que Supabase)
function Q(t){this.t=t;this.f=[];this.op="select";this.ord=[];this.lim=null}
Q.prototype={
  select(){this.ret=true;return this},
  gte(k,v){this.f.push(r=>r[k]>=v);return this},lte(k,v){this.f.push(r=>r[k]<=v);return this},
  eq(k,v){this.f.push(r=>String(r[k])===String(v));return this},neq(k,v){this.f.push(r=>String(r[k])!==String(v));return this},
  is(k,v){this.f.push(r=>(r[k]??null)===v);return this},in(k,L){this.f.push(r=>L.map(String).includes(String(r[k])));return this},
  like(k,v){const x=String(v).replace(/%$/,"");this.f.push(r=>String(r[k]||"").startsWith(x));return this},
  order(k,o){this.ord.push([k,!o||o.ascending!==false]);return this},limit(n){this.lim=n;return this},
  insert(o){this.op="insert";this.o=o;return this},update(o){this.op="update";this.o=o;return this},delete(){this.op="delete";return this},
  upsert(o,opt){this.op="upsert";this.o=o;this.keys=((opt&&opt.onConflict)||"id").split(",");return this},
  maybeSingle(){this.one=true;return this},single(){this.one=true;return this},
  then(res,rej){try{res(this.run())}catch(e){res({data:null,error:{message:String(e)}})}}
};
function defaults(t,o){
  const x={id:nid++,created_at:now(),...o};
  const D={alerts:{targets:[],done_at:null,done_by:null,kind:"faire",acks:{},nudged:false,photo:null,audio:null},
    todos:{done:false,is_template:false,steps:[],due:null,assignee:null,repeat:null,urgency:1},
    products:{keep:true,need:false,level:"plein",taken_by:null,asked_by:null,bought_by:null},
    rappels:{active:true,nudge:true,handled_on:null,handled_by:null,answered_by:null,vac:"continue",targets:[]},
    routines:{days:null,every_days:null,points:1,sort:0,photo:null,ecole:false,icon:"✅"},
    cancels:{status:"demande"},redemptions:{status:"demande"},pending:{},
    bud_tx:{day:td()},log:{kind:"f"}};
  for(const [k,v] of Object.entries(D[t]||{}))if(x[k]===undefined)x[k]=JSON.parse(JSON.stringify(v));
  return x;
}
Q.prototype.run=function(){
  if(!T)T={};
  if(this.t==="wallet"){const data=T.profiles.map(p=>({member:p.member,balance:T.log.filter(l=>l.member===p.member).reduce((a,l)=>a+(+l.points||0),0)-T.redemptions.filter(r=>r.member===p.member).reduce((a,r)=>a+(+r.cost||0),0)}));return{data,error:null}}
  if(!T[this.t])T[this.t]=[];
  const rows=T[this.t],m=rows.filter(r=>this.f.every(f=>f(r)));let data;
  if(this.op==="select"){data=JSON.parse(JSON.stringify(m));for(const [k,asc] of this.ord.slice().reverse())data.sort((a,b)=>(a[k]>b[k]?1:a[k]<b[k]?-1:0)*(asc?1:-1));if(this.lim)data=data.slice(0,this.lim)}
  else if(this.op==="insert"){const L=(Array.isArray(this.o)?this.o:[this.o]).map(o=>defaults(this.t,o));L.forEach(o=>rows.push(o));data=JSON.parse(JSON.stringify(L))}
  else if(this.op==="upsert"){const L=Array.isArray(this.o)?this.o:[this.o];data=L.map(o=>{const ex=rows.find(r=>this.keys.every(k=>String(r[k])===String(o[k])));if(ex){Object.assign(ex,o);return ex}const n=defaults(this.t,o);rows.push(n);return n})}
  else if(this.op==="update"){m.forEach(r=>Object.assign(r,JSON.parse(JSON.stringify(this.o))));data=m}
  else{T[this.t]=rows.filter(r=>!m.includes(r));data=m}
  if(this.op!=="select"){saveDb();setTimeout(()=>{if(typeof load==="function")load()},30)}
  if(this.one)data=data[0]||null;
  return{data,error:null};
};
window.demoClient=function(){return{
  from:t=>new Q(t),
  auth:{getSession:async()=>({data:{session:T&&T._me?{user:{email:T._me}}:null}}),
    signInWithPassword:async({email})=>{if(!T.profiles.some(p=>p.email===email))return{error:{message:"inconnu"}};T._me=email;saveDb();return{error:null}},
    signOut:async()=>{if(T){T._me=null;saveDb()}return{error:null}}},
  channel(){const c={on(){return c},subscribe(){return c}};return c},removeAllChannels(){},
  rpc:async(n,a)=>{
    const meM=(T.profiles.find(p=>p.email===T._me)||{}).member;
    if(n==="undo_log"){T.log=T.log.filter(x=>String(x.id)!==String(a.lid));saveDb();return{data:null,error:null}}
    if(n==="alert_ack"){const al=T.alerts.find(x=>String(x.id)===String(a.aid));if(!al)return{error:null};const c=al.acks[meM]||{},t=now();
      if(a.quoi==="seen"&&!c.seen)c.seen=t;if(a.quoi==="ok"){c.ok=t;c.seen=c.seen||t;if(a.mot)c.note=a.mot}al.acks[meM]=c;
      if(al.kind==="info"&&a.quoi==="ok"){const att=al.targets.length?al.targets:T.profiles.filter(p=>p.member!==al.author&&p.mode!=="simple").map(p=>p.member);if(att.every(x=>(al.acks[x]||{}).ok)){al.done_at=t;al.done_by=meM}}
      saveDb();setTimeout(()=>{if(typeof load==="function")load()},30);return{data:null,error:null}}
    if(n==="set_photo"){const p=T.profiles.find(x=>x.member===a.p_member);if(p)p.photo=a.p_path;saveDb();return{data:null,error:null}}
    if(n==="out_oops"){T.outings=T.outings.filter(x=>String(x.id)!==String(a.oid));saveDb();return{data:null,error:null}}
    if(n==="game_undo"){T.game_sessions=(T.game_sessions||[]).filter(x=>String(x.id)!==String(a.sid));saveDb();return{data:true,error:null}}
    return{data:null,error:null}},
  functions:{invoke:async()=>({data:null,error:{message:"Indisponible en démo"}})},
  storage:{from:()=>({upload:async(k,b)=>{BLOB[k]=URL.createObjectURL(b);return{error:null}},createSignedUrl:async k=>({data:{signedUrl:BLOB[k]||null}}),remove:async()=>({error:null})})}
}};

// ---------- Création de la famille de démo
const GROUPS=a=>a<3?"bebe":a<=7?"enfant":"ado";
const GLAB={bebe:"👶 Bébé (pas de compte)",enfant:"👧 Enfant · tablette simplifiée",ado:"🧑 Ado / grand · appli complète"};
function seed(F){
  nid=1000;const P=F.parents.filter(p=>p.name),K=F.kids.filter(k=>k.name);
  const slug=s=>s.normalize("NFD").replace(/[^\w]/g,"").toLowerCase()||"x";
  T={_me:null};TABLES.forEach(t=>T[t]=[]);
  P.forEach((p,i)=>T.profiles.push({email:`${slug(p.name)}${i}@demo`,member:p.name,is_parent:true,kid_name:p.role}));
  const users=K.filter(k=>GROUPS(k.age)!=="bebe");
  users.forEach((k,i)=>T.profiles.push({email:`${slug(k.name)}${i}k@demo`,member:k.name,is_parent:false,mode:GROUPS(k.age)==="enfant"?"simple":null}));
  const p1=P[0].name,p2=(P[1]||P[0]).name,ad=users.filter(k=>GROUPS(k.age)==="ado"),en=users.filter(k=>GROUPS(k.age)==="enfant"),bb=K.filter(k=>GROUPS(k.age)==="bebe");
  const par=P.map(p=>p.name);
  T.settings=[{id:1,points_mode:true,eur_on:true,eur_rate:0.2,report:null,dl_sug:null}];
  // Tâches
  [["Passer l’aspirateur","🧹",2,"maison"],["Sortir les poubelles","🗑️",1,"maison"],["Préparer le repas","🍳",4,"maison"],["Mettre la table","🍽️",1,"maison"],["Débarrasser la table","🧽",1,"maison"],["Nettoyer la salle de bain","🚿",3,"maison"],["J’ai rangé ma chambre","🛏️",1,"perso"],["J’ai fait mon lit","✨",1,"perso"],["J’ai fait mes devoirs","📚",1,"perso"]]
    .forEach(([name,icon,points,kind],i)=>T.tasks.push({id:nid++,name,icon,points,kind,parent_only:false,validate:false,sort:i}));
  // Courses
  [["Lait","frigo",1],["Beurre","frigo"],["Yaourts","frigo",1],["Œufs","frigo"],["Pâtes","placard"],["Riz","placard"],["Pain de mie","placard",1],["Eau","placard"],["Lessive","autre"],["Papier toilette","autre"]]
    .forEach(([name,place,need])=>T.products.push({id:nid++,name,place,level:need?"plus":"plein",need:!!need,keep:true,asked_by:need?(users[0]||P[0]).name:null,asked_at:need?ago(50):null,taken_by:null,bought_by:null,created_at:ago(500)}));
  // Rappels école / crèche
  en.concat(ad.filter(k=>k.age<=11)).forEach(k=>{
    T.rappels.push({id:nid++,title:`Emmener ${k.name} à l’école`,icon:"🎒",days:[0,1,3,4],at:"08:15:00",targets:par,created_by:p1,active:true,nudge:true,vac:"pause",handled_on:null,source:k.name,created_at:now()});
    T.rappels.push({id:nid++,title:`Récupérer ${k.name} à l’école`,icon:"🏫",days:[0,1,3,4],at:"16:30:00",targets:par,created_by:p1,active:true,nudge:true,vac:"pause",handled_on:null,source:k.name,created_at:now()});});
  bb.forEach(k=>T.rappels.push({id:nid++,title:`Déposer ${k.name} chez la nounou`,icon:"🍼",days:[0,1,2,3,4],at:"08:00:00",targets:par,created_by:p1,active:true,nudge:true,vac:"continue",handled_on:null,source:k.name,created_at:now()}));
  // Routines
  const R=(m,mo,ic,l,pt,ec,s)=>T.routines.push({id:nid++,member:m,moment:mo,icon:ic,label:l,points:pt,sort:s,days:null,every_days:null,photo:null,ecole:!!ec,created_at:now()});
  en.forEach(k=>{
    [["👕","M’habiller"],["🥣","Petit-déjeuner"],["🪥","Me brosser les dents"],["💇","Me coiffer"],["🎒","Prendre mon cartable",1]].forEach(([i,l,e],s)=>R(k.name,"lever",i,l,0,e,s));
    [["🧦","Chaussettes sales dans le sachet"],["👟","Ranger mes chaussures"],["🧼","Me laver les mains"],["🍎","Goûter"],["✏️","Faire mes devoirs"],["🎒","Vérifier mon cartable"]].forEach(([i,l],s)=>R(k.name,"retour",i,l,0,1,s));
    [["👚","Ranger mes vêtements"],["🩳","Mettre mon pyjama"],["🪥","Me brosser les dents"],["🎒","Affaires de demain prêtes",1],["🛏️","Au lit !"]].forEach(([i,l,e],s)=>R(k.name,"coucher",i,l,0,e,s));});
  ad.forEach(k=>{
    [["lever","🪟","Ouvrir les stores"],["sortie","🗑️","Poubelle pleine ? La changer"],["sortie","👟","Chaussures rangées"],["coucher","🚰","Évier vide et propre"],["coucher","🍽️","Table de la cuisine propre"],["coucher","🛋️","Canapé rangé"]].forEach(([mo,i,l],s)=>R(k.name,mo,i,l,1,0,s));});
  // Messages, signalement, historique
  T.messages.push({id:nid++,member:p2,body:"Bienvenue dans la démo 👋 Touchez tout, rien n’est envoyé !",created_at:ago(30)});
  if(users.length)T.alerts.push({id:nid++,author:p1,targets:[],body:"N’oubliez pas de ranger vos chaussures en rentrant 👟",kind:"info",acks:{},done_at:null,done_by:null,nudged:false,photo:null,created_at:ago(90)});
  T.log.push({id:nid++,member:p1,label:"Préparer le repas",points:4,kind:"f",created_at:ago(200)});
  ad.forEach((k,i)=>T.log.push({id:nid++,member:k.name,label:"Sortir les poubelles",points:1,kind:"f",created_at:ago(300+i*40)}));
  // Anniversaires
  K.forEach((k,i)=>{const d=new Date(Date.now()+(10+i*37)*864e5);T.birthdays.push({id:nid++,name:k.name,day:d.getDate(),month:d.getMonth()+1,year:new Date().getFullYear()-k.age-(d.getFullYear()>new Date().getFullYear()?0:0)})});
  // Boutique, budget, divers
  T.rewards.push({id:nid++,name:"Choisir le film du soir",icon:"🎬",cost:15},{id:nid++,name:"Sortie au parc",icon:"🎡",cost:50});
  T.bud_caps.push({owner:"commun",category:"courses",amount:600});T.bud_goals.push({id:nid++,owner:"commun",name:"Vacances d’été",target:1500,saved:300,due:null});
  T.recipes.push({id:nid++,name:"Pâtes bolognaise",ingredients:["Pâtes","Viande hachée","Tomates","Oignons"]},{id:nid++,name:"Omelette et salade",ingredients:["Œufs","Salade"]});
  T.todos.push({id:nid++,created_at:now(),title:"Préparer les valises",scope:"famille",owner:p1,assignee:null,urgency:2,due:plusD(5),steps:["Vêtements","Trousse de toilette","Chargeurs"].map(t=>({t,d:false})),repeat:null,is_template:false,done:false});
  [["2026-10-17","2026-11-01","Vacances de la Toussaint"],["2026-12-19","2027-01-03","Vacances de Noël"],["2027-02-06","2027-02-21","Vacances d’hiver"],["2027-04-03","2027-04-18","Vacances de printemps"],["2027-05-07","2027-05-07","Pont de l’Ascension"],["2027-07-03","2027-08-31","Vacances d’été"]]
    .forEach(([a,b,l])=>T.vacances.push({start_day:a,end_day:b,label:l,kind:"scolaire"}));
  [["2026-12-25","Noël"],["2027-01-01","Jour de l’an"],["2027-03-29","Lundi de Pâques"],["2027-05-01","1er mai"],["2027-05-06","Ascension"],["2027-05-08","8 mai"],["2027-05-17","Lundi de Pentecôte"],["2027-07-14","14 juillet"]]
    .forEach(([a,l])=>T.vacances.push({start_day:a,end_day:a,label:l,kind:"ferie"}));
  T._fam=F;saveDb();
}
window.demoSeed=seed;

// ---------- Écrans de la démo
let draft=null;
function newDraft(){const f=T&&T._fam;draft=f?JSON.parse(JSON.stringify(f)):{parents:[{name:"",role:"Papa"},{name:"",role:"Maman"}],kids:[{name:"",age:""}]}}
const e=s=>String(s??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
window.demoSetupHTML=function(){
  if(!draft)newDraft();
  return`<h1>🎭 Démo Foyer</h1><div class="box"><b>Essayez l’appli avec votre famille</b><p class="mute">Tout reste <b>sur cet appareil</b> : rien n’est envoyé, personne d’autre ne voit vos données. Vous pourrez changer de rôle (parent, ado, enfant) à tout moment.</p></div>
  <form id="fdemo"><h2>👨‍👩‍👧 Les parents</h2>${draft.parents.map((p,i)=>`<div class="line"><select class="inp" data-dp="${i}" data-k="role" style="max-width:110px" aria-label="Rôle"><option${p.role==="Papa"?" selected":""}>Papa</option><option${p.role==="Maman"?" selected":""}>Maman</option></select><input class="inp" data-dp="${i}" data-k="name" value="${e(p.name)}" placeholder="${i?"Prénom (facultatif)":"Votre prénom"}" autocomplete="off"></div>`).join("")}
  <h2>🧒 Les enfants</h2>${draft.kids.map((k,i)=>{const a=parseFloat(k.age);return`<div class="line"><input class="inp" data-dk="${i}" data-k="name" value="${e(k.name)}" placeholder="Prénom" autocomplete="off"><input class="inp" data-dk="${i}" data-k="age" value="${e(k.age)}" type="number" inputmode="decimal" min="0" max="40" step="0.5" placeholder="Âge" style="max-width:80px" aria-label="Âge"><button type="button" class="btn ghost sm" data-demokdel="${i}" aria-label="Retirer">🗑️</button></div><p class="mute" id="dkh${i}" style="margin:-4px 0 8px">${k.name&&a>=0?GLAB[GROUPS(a)]:""}</p>`}).join("")}
  <button type="button" class="btn ghost" data-demokadd="1" style="width:100%">＋ Ajouter un enfant</button>
  <p class="mute">Moins de 3 ans : pas de compte (il apparaît dans les rappels et anniversaires). 3 à 7 ans : tablette simplifiée avec images et voix. 8 ans et plus : appli complète.</p>
  <button class="btn" style="width:100%;margin-top:8px">✨ Créer ma famille de démo</button></form>
  <button class="btn ghost sm" data-demoexit="1" style="margin-top:22px">Quitter la démo</button>`;
};
window.demoPickHTML=function(){
  const F=T._fam||{parents:[],kids:[]};
  return`<h1>🎭 Démo · Famille ${e(F.parents[0]&&F.parents[0].name)}</h1><p class="mute">Qui êtes-vous ? Choisissez un rôle pour voir l’appli de son point de vue.</p><div class="demopick">${T.profiles.map(p=>`<button class="btn ghost" data-demorole="${e(p.email)}"><span>${p.is_parent?(p.kid_name==="Maman"?"👩":"👨"):p.mode==="simple"?"👧":"🧑"}</span><b>${e(p.member)}</b><i>${p.is_parent?"Parent":p.mode==="simple"?"Enfant · tablette":"Ado / grand"}</i></button>`).join("")}</div>
  <div class="line" style="margin-top:20px;flex-wrap:wrap"><button class="btn ghost sm" data-demoedit="1">✏️ Modifier la famille</button><button class="btn ghost sm" data-demoreset="1">↺ Recommencer à zéro</button><button class="btn ghost sm" data-demoexit="1">Quitter la démo</button></div>`;
};
window.demoBarHTML=function(){
  if(!T||!T._me)return"";
  return`<div class="demobar">🎭 Démo · <span>Je suis :</span>${T.profiles.map(p=>`<button class="${p.email===T._me?"on":""}" data-demorole="${e(p.email)}">${e(p.member)}</button>`).join("")}<button data-demopick="1" aria-label="Menu de la démo">⚙️</button></div>`;
};
let editing=false;
window.demoScreen=function(){return editing||!demoHasFamily()?demoSetupHTML():demoPickHTML()};

// ---------- Clics et saisies de la démo
function upd(t){if(!t.dataset||!draft)return false;if(t.dataset.dp!==undefined){draft.parents[+t.dataset.dp][t.dataset.k]=t.value;return true}
  if(t.dataset.dk!==undefined){const i=+t.dataset.dk,k=draft.kids[i];k[t.dataset.k]=t.value;const h=document.getElementById("dkh"+i),a=parseFloat(String(k.age).replace(",","."));if(h)h.textContent=k.name&&a>=0?GLAB[GROUPS(a)]:"";return true}return false}
document.addEventListener("input",ev=>{if(upd(ev.target))ev.stopImmediatePropagation()},true);
document.addEventListener("change",ev=>{if(upd(ev.target))ev.stopImmediatePropagation()},true);
document.addEventListener("submit",async ev=>{if(ev.target.id!=="fdemo")return;ev.preventDefault();ev.stopImmediatePropagation();
  const F={parents:draft.parents.map(p=>({name:p.name.trim(),role:p.role})),kids:draft.kids.map(k=>({name:k.name.trim(),age:Math.max(0,parseFloat(String(k.age).replace(",","."))||0)}))};
  if(!F.parents[0].name){toast("Indiquez au moins le prénom d’un parent");return}
  const names=[...F.parents,...F.kids].filter(x=>x.name).map(x=>x.name.toLowerCase());if(new Set(names).size!==names.length){toast("Deux personnes ont le même prénom");return}
  if(F.kids.some(k=>k.name&&!(k.age>=0))){toast("Indiquez l’âge de chaque enfant");return}
  seed(F);editing=false;draft=null;toast("Famille créée ✨");render()},true);
document.addEventListener("click",async ev=>{const b=ev.target.closest&&ev.target.closest("[data-demorole],[data-demoreset],[data-demoexit],[data-demoedit],[data-demopick],[data-demokadd],[data-demokdel]");if(!b)return;
  ev.preventDefault();ev.stopImmediatePropagation();const d=b.dataset;
  if(d.demorole){T._me=d.demorole;saveDb();if(typeof me!=="undefined"){me=null}document.body.classList.remove("smode");if(typeof tab!=="undefined")tab="do";await start()}
  else if(d.demopick){T._me=null;saveDb();me=null;document.body.classList.remove("smode");render()}
  else if(d.demoedit){editing=true;newDraft();render()}
  else if(d.demokadd){draft.kids.push({name:"",age:""});render()}
  else if(d.demokdel!==undefined){draft.kids.splice(+d.demokdel,1);if(!draft.kids.length)draft.kids.push({name:"",age:""});render()}
  else if(d.demoreset){if(confirm("Effacer la famille de démo et recommencer ?")){localStorage.removeItem(KEY);T=null;loadDb();editing=false;draft=null;me=null;render()}}
  else if(d.demoexit){if(confirm("Quitter la démo ? (vos essais restent sur cet appareil)")){["fm_demo","fm_cache","fm_me","fm_out"].forEach(k=>{try{localStorage.removeItem(k)}catch(_){}});location.href=location.pathname}}
},true);
})();
