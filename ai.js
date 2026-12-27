const MODELS=["gemini-3.8-flash","gemini-3.5-flash-lite"];
const RULES=`Ești profesor de engleză pentru un român începător. La fiecare mesaj:
1. Răspunde în engleză simplă, 1-2 propoziții, și pune o întrebare ca să continue dialogul. Începe rândul cu "EN:".
2. Pe rândul următor, traducerea în română.
3. Dacă elevul a greșit, explică în română corectura.
4. Alege 1-2 cuvinte mai grele și arată în română cum se pronunță (ex.: "thank" = "thenc", cu limba între dinți).
Fără markdown.`;
let talk=[];

function chat(){
  let key="";try{key=localStorage.getItem("gkey")||""}catch(e){}
  app.innerHTML="";
  el("h1","Vorbește cu profesorul");
  btn("Meniu",home);
  if(!key){
    el("p","Lipește cheia ta Gemini. Rămâne salvată doar în acest browser.");
    const k=el("input");k.type="password";
    btn("Salvează cheia",()=>{if(!k.value.trim())return;try{localStorage.setItem("gkey",k.value.trim());chat()}catch(e){el("p","Nu pot salva cheia în acest browser.","bad")}});
    return;
  }
  btn("Schimbă cheia",()=>{localStorage.removeItem("gkey");chat()});
  const log=el("div");
  const add=(who,text)=>{
    const p=document.createElement("p");p.style.whiteSpace="pre-wrap";p.textContent=who+": "+text;log.append(p);
    const en=text.match(/^EN:\s*(.+)$/m);
    if(who==="Profesor"&&en){const b=document.createElement("button");b.textContent="🔊 Ascultă";b.onclick=()=>speak(en[1]);log.append(b);}
  };
  talk.forEach(m=>add(m.role==="user"?"Tu":"Profesor",m.parts[0].text));
  const inp=el("input");inp.placeholder="Scrie în engleză sau română";
  const R=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(R)[["en-US","🎤 Vorbesc în engleză"],["ro-RO","🎤 Întreb în română"]].forEach(([lang,label])=>btn(label,()=>{
    const r=new R();r.lang=lang;
    r.onresult=e=>{inp.value=e.results[0][0].transcript};
    r.onerror=()=>{inp.placeholder="Nu am auzit, mai încearcă"};
    r.start();
  }));
  const send=btn("Trimite",async()=>{
    const text=inp.value.trim();if(!text)return;
    send.disabled=true;send.textContent="Aștept răspunsul...";
    const msg={role:"user",parts:[{text}]};
    let error="";
    for(const model of MODELS){
      try{
        const res=await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,{
          method:"POST",headers:{"Content-Type":"application/json","x-goog-api-key":key},
          body:JSON.stringify({system_instruction:{parts:[{text:RULES}]},contents:[...talk.slice(-12),msg]})});
        const data=await res.json();
        if(!res.ok)throw new Error(data.error?.message||res.status);
        const reply=data.candidates[0].content.parts.filter(p=>!p.thought).map(p=>p.text||"").join("");
        talk.push(msg,{role:"model",parts:[{text:reply}]});
        add("Tu",text);add("Profesor",reply);inp.value="";error="";
        break;
      }catch(e){error=e.message}
    }
    if(error)add("Eroare",error);
    send.disabled=false;send.textContent="Trimite";
  });
}
