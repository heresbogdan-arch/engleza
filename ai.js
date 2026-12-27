const MODELS=["gemini-3.5-flash-lite","gemini-3.1-flash-lite","gemini-3.8-flash"];
const RULES=`Ești profesor de engleză pentru un român începător. La fiecare mesaj:
1. Răspunde în engleză simplă, 1-2 propoziții, și pune o întrebare ca să continue dialogul. Începe rândul cu "EN:".
2. Pe rândul următor, traducerea în română.
3. Dacă elevul a greșit, explică în română corectura.
4. Alege 1-2 cuvinte mai grele și arată în română cum se pronunță (ex.: "thank" = "thenc", cu limba între dinți).
Fără markdown.`;
let talk=[],active=null;
const stopMic=()=>active?active():null;

function chat(){
  let key="";try{key=localStorage.getItem("gkey")||""}catch(e){}
  app.innerHTML="";
  el("h1","Vorbește cu profesorul");
  const back=btn("← Înapoi la meniu",()=>{stopMic();speechSynthesis.cancel();home()});
  back.style.cssText="position:sticky;top:0;z-index:1";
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
  if(R)[["en-US","🎤 Vorbesc în engleză"],["ro-RO","🎤 Întreb în română"]].forEach(([lang,label])=>{
    const b=btn(label,()=>{
      if(active&&active.button===b){active(true);return;}
      stopMic();
      let on=true,sendAfter=false;
      const listen=()=>{
        const r=new R();r.lang=lang;
        r.onresult=e=>{inp.value=(inp.value+" "+e.results[0][0].transcript).trim()};
        r.onerror=e=>{if(e.error!=="no-speech")stop()};
        r.onend=()=>{
          if(on&&b.isConnected){listen();return;}
          if(sendAfter&&b.isConnected&&inp.value.trim())send.click();
        };
        stop.rec=r;r.start();
      };
      const stop=finish=>{
        on=false;sendAfter=finish===true;
        if(sendAfter)stop.rec.stop();else stop.rec.abort();
        b.textContent=label;active=null;
      };
      stop.button=b;
      active=stop;b.textContent="⏹ Gata, trimite";listen();
    });
  });
  const send=btn("Trimite",async()=>{
    stopMic();
    const text=inp.value.trim();if(!text)return;
    send.disabled=true;send.textContent="Aștept răspunsul...";
    const msg={role:"user",parts:[{text}]};
    let error="";
    for(const model of MODELS){
      try{
        const res=await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,{
          method:"POST",headers:{"Content-Type":"application/json","x-goog-api-key":key},
          body:JSON.stringify({system_instruction:{parts:[{text:RULES+(window.extraRules?extraRules():"")}]},contents:[...talk.slice(-12),msg]})});
        const data=await res.json();
        if(!res.ok)throw new Error(data.error?.message||res.status);
        const reply=data.candidates[0].content.parts.filter(p=>!p.thought).map(p=>p.text||"").join("");
        talk.push(msg,{role:"model",parts:[{text:reply}]});
        add("Tu",text);add("Profesor",reply);
        const said=reply.match(/^EN:\s*(.+)$/m);if(said&&back.isConnected)speak(said[1]);inp.value="";error="";
        break;
      }catch(e){error=e.message}
    }
    if(error)add("Eroare","Profesorul nu răspunde. Așteaptă un minut și apasă iar Trimite. Detalii: "+error);
    send.disabled=false;send.textContent="Trimite";
  });
}
