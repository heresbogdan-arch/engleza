const TIERS=["Începător","Mediu","Avansat"];
// 4 lecții pe nivel, cuvinte "engleză|română" separate prin ;
const LESSONS=[
["Salut","hello|bună;goodbye|la revedere;please|te rog;thank you|mulțumesc;sorry|scuze;yes|da;good morning|bună dimineața;good night|noapte bună;welcome|bine ai venit;excuse me|mă scuzați"],
["Familia","mother|mamă;father|tată;brother|frate;sister|soră;child|copil;husband|soț;wife|soție;friend|prieten;grandmother|bunică;grandfather|bunic"],
["Mâncare","water|apă;bread|pâine;milk|lapte;apple|măr;cheese|brânză;egg|ou;chicken|pui;soup|supă;breakfast|mic dejun;dinner|cină"],
["Acasă","house|casă;room|cameră;door|ușă;window|fereastră;kitchen|bucătărie;bedroom|dormitor;table|masă;chair|scaun;bed|pat;key|cheie"],
["În oraș","street|stradă;station|gară;pharmacy|farmacie;hospital|spital;shop|magazin;ticket|bilet;left|stânga;straight ahead|drept înainte;bridge|pod;square|piață"],
["La serviciu","job|loc de muncă;salary|salariu;meeting|ședință;boss|șef;colleague|coleg;holiday|concediu;deadline|termen limită;to hire|a angaja;skill|abilitate;schedule|program"],
["Călătorii","luggage|bagaj;flight|zbor;passport|pașaport;delay|întârziere;booking|rezervare;journey|călătorie;abroad|în străinătate;customs|vamă;departure|plecare;arrival|sosire"],
["Sănătate","headache|durere de cap;fever|febră;cough|tuse;doctor|medic;medicine|medicament;healthy|sănătos;tired|obosit;appointment|programare;wound|rană;throat|gât"],
["Expresii","by the way|apropo;never mind|nu contează;I'm looking forward|abia aștept;it depends|depinde;take your time|nu te grăbi;as soon as possible|cât mai curând;on purpose|intenționat;so far|până acum;at least|cel puțin;make up your mind|hotărăște-te"],
["Verbe compuse","give up|a renunța;look after|a avea grijă de;find out|a afla;put off|a amâna;run out of|a rămâne fără;get along|a se înțelege;turn down|a refuza;carry on|a continua;bring up|a crește un copil;figure out|a-și da seama"],
["Opinii","however|totuși;although|deși;therefore|prin urmare;actually|de fapt;eventually|în cele din urmă;advice|sfat;behaviour|comportament;environment|mediu înconjurător;achievement|realizare;improvement|îmbunătățire"],
["Pronunție grea","through|prin;thought|gând;thorough|temeinic;world|lume;squirrel|veveriță;comfortable|confortabil;vegetable|legumă;clothes|haine;schedule a meeting|a programa o ședință;worth|valoare"]
].map(([name,list])=>({name,words:list.split(";").map(x=>{const [en,ro]=x.split("|");return{en,ro}})}));

let prog={done:{},min:[0,0,0],wrong:{},mine:[]};
try{Object.assign(prog,JSON.parse(localStorage.getItem("prog")||"{}"))}catch(e){}
const keep=()=>{try{localStorage.setItem("prog",JSON.stringify(prog))}catch(e){}};
const addWords=list=>list.forEach(w=>{if(!WORDS.some(x=>x.en===w.en))WORDS.push(w)});
LESSONS.forEach(l=>addWords(l.words));addWords(prog.mine);

const passed=n=>prog.done[n+"say"]&&prog.done[n+"write"];
const tierDone=t=>[0,1,2,3].every(k=>passed(t*4+k))&&prog.min[t]>=1800;
const open_=n=>{const t=Math.floor(n/4);return(t===0||tierDone(t-1))&&(n%4===0||passed(n-1))};
const tierNow=()=>tierDone(1)?2:tierDone(0)?1:0;
const mistakes=()=>shuffle(WORDS.filter(w=>prog.wrong[w.en]));

let test=null,retried=new Set();
const basicShow=show,basicAnswer=answer,basicHome=home,basicChat=chat;

start=function(m,lesson){
  mode=m;i=0;score=0;retried=new Set();
  test=lesson===undefined?null:{n:lesson,m,total:0};
  const pool=test?LESSONS[lesson].words:[...LESSONS.filter((l,n)=>open_(n)).flatMap(l=>l.words),...prog.mine];
  const main=shuffle(pool).slice(0,test?10:7);
  const old=mistakes().filter(w=>!main.some(x=>x.en===w.en)).slice(0,3);
  queue=shuffle([...main,...old]);
  if(test)test.total=queue.length;
  show();
};
answer=function(good,w){
  const first=!retried.has(w.en);
  if(!good){prog.wrong[w.en]=2;if(test&&first){retried.add(w.en);queue.push(w);}}
  else if(prog.wrong[w.en]&&--prog.wrong[w.en]<1)delete prog.wrong[w.en];
  keep();
  const before=score;basicAnswer(good,w);
  if(!first)score=before;
};
show=function(){
  if(!test||i<queue.length)return basicShow();
  app.innerHTML="";
  const ok=score/test.total>=.8;
  if(ok){prog.done[test.n+test.m]=true;keep();}
  el("h1",`${score} din ${test.total}`);
  el("p",ok?"Test trecut!":"Ai nevoie de minimum 80%. Mai încearcă.",ok?"ok":"bad");
  const {n,m}=test;
  if(!ok)btn("Reia testul",()=>start(m,n));
  btn("Înapoi la lecție",()=>lesson(n));
};

function lessons(){
  app.innerHTML="";el("h1","Lecții");btn("← Meniu",home);
  TIERS.forEach((name,t)=>{
    el("h2",name);
    el("p",`Cu profesorul: ${Math.floor(prog.min[t]/60)} din 30 minute`);
    [0,1,2,3].forEach(k=>{
      const n=t*4+k,b=btn(`${open_(n)?passed(n)?"✅":"▶":"🔒"} ${n+1}. ${LESSONS[n].name}`,()=>lesson(n));
      b.disabled=!open_(n);
    });
  });
}
function lesson(n){
  app.innerHTML="";el("h1",LESSONS[n].name);
  LESSONS[n].words.forEach(w=>btn(`🔊 ${w.en} = ${w.ro}`,()=>speak(w.en)));
  btn((prog.done[n+"write"]?"✅ ":"")+"Test de scris",()=>start("write",n));
  btn((prog.done[n+"say"]?"✅ ":"")+"Test de pronunție",()=>start("say",n));
  btn("← Lecții",lessons);
}
function dictionary(){
  app.innerHTML="";el("h1","Dicționar EN-RO și RO-EN");btn("← Meniu",home);
  const q=el("input");q.placeholder="Caută în engleză sau română";
  const out=el("div");
  const find=()=>{
    out.innerHTML="";const s=clean(q.value);
    WORDS.filter(w=>clean(w.en).includes(s)||clean(w.ro).includes(s)).slice(0,30).forEach(w=>{
      const b=document.createElement("button");b.textContent=`🔊 ${w.en} = ${w.ro}`;b.onclick=()=>speak(w.en);out.append(b);
    });
    if(!out.children.length)out.textContent="Nu e în dicționar. Întreabă profesorul, apoi adaugă-l mai jos.";
  };
  q.oninput=find;
  el("h2","Adaugă cuvântul tău");
  const en=el("input");en.placeholder="În engleză";
  const ro=el("input");ro.placeholder="În română";
  const msg=el("p");
  btn("⭐ Salvează",()=>{
    const w={en:en.value.trim(),ro:ro.value.trim()};
    if(!w.en||!w.ro){msg.textContent="Completează ambele câmpuri.";return;}
    if(!WORDS.some(x=>x.en===w.en)){prog.mine.push(w);addWords([w]);keep();}
    prog.wrong[w.en]=2;keep();
    msg.textContent="Salvat. Va apărea în teste.";en.value=ro.value="";find();
  });
  find();
}
// Nivelul și greșelile ajung la profesor
window.extraRules=()=>`\nNivelul elevului: ${TIERS[tierNow()]}. Adaptează dificultatea. Folosește în întrebări aceste cuvinte pe care le greșește: ${mistakes().slice(0,8).map(w=>w.en).join(", ")||"niciunul"}.`;

let clock,lastTalk=0,count=0;
chat=function(){
  basicChat();
  btn("⭐ Salvează un cuvânt",()=>{stopMic();dictionary()});
  const info=el("p");clock=info;
};
setInterval(()=>{
  if(talk.length!==count){count=talk.length;lastTalk=Date.now();}
  if(!clock||!clock.isConnected)return;
  const t=tierNow(),active=!document.hidden&&Date.now()-lastTalk<120000;
  if(active){prog.min[t]+=5;keep();}
  clock.textContent=`Timp cu profesorul: ${Math.floor(prog.min[t]/60)} din 30 minute${active?"":" (în pauză până trimiți un mesaj)"}`;
},5000);

home=function(){
  test=null;basicHome();
  const first=app.querySelector("button");
  [["📚 Lecții și niveluri",lessons],["📖 Dicționar",dictionary]].forEach(([t,f])=>app.insertBefore(btn(t,f),first));
};
if(prefs.theme)home();
