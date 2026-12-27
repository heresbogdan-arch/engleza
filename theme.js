const svg=body=>`url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 200 200' opacity='.35'>${body}</svg>`)}")`;
const LINE="fill='none' stroke-linecap='round' stroke-linejoin='round'";
const THEMES={
  balerina:{bg:"#ffe3ee",main:"#a8215e",art:svg(`<g fill='#d6457f'><circle cx='100' cy='38' r='13'/><circle cx='110' cy='27' r='7'/><path d='M92 54h16l-3 40H95z'/><path d='M58 108q42-34 84 0q-42 14-84 0z'/></g><g ${LINE} stroke='#d6457f' stroke-width='7'><path d='M94 60Q65 50 62 18M106 60q29-10 32-42M96 108l-3 45 4 35M108 108l30 22-28 18'/></g>`)},
  masina:{bg:"#dcecf7",main:"#17567f",art:svg(`<path fill='#2b7bb0' d='M12 138v-26l30-6 24-30h62l30 30 30 8v24z'/><path fill='#dcecf7' d='M70 84h26v22H52zM104 84h22l22 22h-44z'/><g fill='#163e5c'><circle cx='54' cy='140' r='18'/><circle cx='150' cy='140' r='18'/></g>`)},
  karate:{bg:"#dcecf7",main:"#17567f",art:svg(`<circle cx='76' cy='42' r='14' fill='#17567f'/><g ${LINE} stroke='#17567f' stroke-width='12'><path d='M82 66l14 46M96 112l-12 38 4 36M96 112l38-10 48-30M84 74L52 92l-20-14M86 74l34 8 22-20'/></g><path stroke='#111' stroke-width='7' d='M84 105l26-8'/>`)}
};
const VOICES=[
  ["Femeie 1 (caldă)",1,1.15,/zira|aria|samantha|female/i],
  ["Femeie 2 (veselă)",1,1.35,/jenny|susan|hazel|female/i],
  ["Femeie 3 (calmă)",0,1.05,/sonia|libby|karen|female/i],
  ["Bărbat 1 (calm)",0,.9,/david|guy|daniel|\bmale/i],
  ["Bărbat 2 (grav)",0,.7,/mark|ryan|george|\bmale/i],
  ["Bărbat 3 (tânăr)",1,1,/christopher|eric|james|\bmale/i]
];
let prefs={};
try{prefs=JSON.parse(localStorage.getItem("look")||"{}")}catch(e){}
const save=()=>{try{localStorage.setItem("look",JSON.stringify(prefs))}catch(e){}};
speechSynthesis.getVoices();

speak=function(text,rate=.9){
  speechSynthesis.cancel();
  const [,alt,pitch,name]=VOICES[prefs.voice||0];
  const all=speechSynthesis.getVoices().filter(v=>v.lang.startsWith("en"));
  const u=new SpeechSynthesisUtterance(text);u.lang="en-US";u.rate=rate;u.pitch=pitch;
  const v=all.find(v=>name.test(v.name))||all[alt%(all.length||1)];
  if(v){u.voice=v;u.lang=v.lang;}
  speechSynthesis.speak(u);
};

function apply(){
  const t=THEMES[prefs.theme];if(!t)return;
  const r=document.documentElement.style;
  r.colorScheme="light";
  [["--bg",t.bg],["--card","#ffffff"],["--ink","#14193a"],["--blue",t.main],["--ok","#0f7a4a"],["--bad","#b3261e"]].forEach(([k,v])=>r.setProperty(k,v));
  document.body.style.background=`${t.art} right bottom/min(80vw,420px) no-repeat fixed, ${t.bg}`;
  document.body.style.minHeight="100vh";
}

function pick(theme){prefs.theme=theme;save();apply();home()}
function who(){
  app.innerHTML="";
  el("h1","Ești fată sau băiat?");
  btn("Fată: roz cu balerină",()=>pick("balerina"));
  btn("Băiat",()=>{
    app.innerHTML="";el("h1","Ce vrei pe fundal?");
    btn("Mașină",()=>pick("masina"));btn("Karatist",()=>pick("karate"));btn("← Înapoi",who);
  });
}
function voices(){
  app.innerHTML="";
  el("h1","Alege vocea");
  VOICES.forEach(([label],n)=>btn(((prefs.voice||0)===n?"✓ ":"")+label,()=>{prefs.voice=n;save();voices();speak("Hello! Nice to meet you.")}));
  btn("← Înapoi la meniu",home);
}
const menu=home;
home=function(){
  menu();
  btn("🗣 Alege vocea",voices);
  btn("🎨 Schimbă fundalul",who);
};
apply();
prefs.theme?home():who();
