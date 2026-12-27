/* New JEE Advanced mocks (Dropper first; Class 12 and Class 11 later).
   Uses the exam screen already in app.html. Only text-based "advx" papers go through
   the code below; every older mock keeps running on the original functions untouched.
   Server: /api/advmock */
(function(){
"use strict";
var L=null, busy=false, NAME={dr:"Dropper",tw:"Class 12",el:"Class 11"};
var MK={single:{full:3,neg:-1},multiple:{full:4,neg:-2},numerical:{full:4,neg:0},matching:{full:4,neg:-1}};
function $(i){ return document.getElementById(i); }
function esc(s){ return String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;"); }
function tex(el,n){ if(window.renderMathInElement){ try{ renderMathInElement(el,{delimiters:[{left:"$",right:"$",display:false}],throwOnError:false}); }catch(e){} } else if((n||0)<20) setTimeout(function(){ tex(el,(n||0)+1); },250); }
function toast(m,e){ if(window.payToast) payToast(m,e); else alert(m); }
function call(body){
  var u=(typeof fbAuth!=="undefined"&&fbAuth)?fbAuth.currentUser:null; if(!u) return Promise.reject(new Error("Please log in again."));
  return u.getIdToken().then(function(t){ return fetch("/api/advmock",{method:"POST",headers:{"Content-Type":"application/json","Authorization":"Bearer "+t},body:JSON.stringify(body)}); })
    .then(function(r){ return r.json().catch(function(){ return {}; }).then(function(d){ if(!r.ok) throw new Error(d.error||"Server error. Please try again."); return d; }); });
}
var css=document.createElement("style");
css.textContent=".ax-q{background:#fff;color:#0f172a;border-radius:10px;padding:16px 18px;font-size:17px;line-height:1.75;text-align:left;overflow-x:auto}.ax-q ol{margin:12px 0 0;padding:0;list-style:none}.ax-q li{padding:5px 0}.ax-m{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:4px 28px;margin-top:12px}.ax-m b{display:block;margin-bottom:2px}.ax-o{flex:1;text-align:left;font-size:16.5px;line-height:1.7}.ax-s{font-size:15.5px;line-height:1.85;margin-top:8px;overflow-x:auto}.ax-t{margin-top:10px;padding:10px 12px;border-radius:8px;background:rgba(251,146,60,.12);font-size:15px;line-height:1.7}.ax-up{margin-top:14px;padding:14px;border:1px dashed var(--border-2);border-radius:12px;font-size:14px}.ax-up input{display:block;margin:10px 0}";
document.head.appendChild(css);

function stem(q,opts){
  var h='<div class="ax-q">'+esc(q.q);
  if(q.l1) h+='<div class="ax-m"><div><b>List-I</b>'+q.l1.map(function(x,i){ return '<div>('+"PQRS"[i]+') '+esc(x)+'</div>'; }).join("")+'</div><div><b>List-II</b>'+q.l2.map(function(x,i){ return '<div>('+(i+1)+') '+esc(x)+'</div>'; }).join("")+'</div></div>';
  if(opts&&q.o) h+='<ol>'+q.o.map(function(x,i){ return '<li>('+"ABCD"[i]+') '+esc(x)+'</li>'; }).join("")+'</ol>';
  return h+'</div>';
}
function wrapQs(id,qs){ return qs.map(function(q,i){ return { ax:q, subject:q.s, topic:q.ch, qno:q.n, type:q.t, marks:MK[q.t], answer:{}, raw:"", img:"adx:"+id+":"+(i+1) }; }); }
function putKey(key){ advS.qs.forEach(function(q,i){ var k=key[i]; q.key=k;
  if(q.type==="numerical"){ q.answer={ranges:[[k.lo,k.hi]]}; q.raw="Answer: "+k.v; } else if(q.type==="multiple") q.answer={opts:k.a.split("")}; else q.answer={opt:k.a}; }); }
function isAx(){ return !!(advS&&advS.ax); }

/* ---- hooks into the existing exam screen ---- */
var _goto=window.advGoto,_ans=window.advRenderAnswer,_submit=window.advSubmit,_results=window.advRenderResults,_grid=window.renderAdvGrid;
window.advGoto=function(i){ _goto(i); if(!isAx()) return; var w=$("adv_imgwrap"); w.innerHTML=stem(advS.qs[advS.cur].ax,false); tex(w); keep(); };
window.advRenderAnswer=function(q,a){
  _ans(q,a); if(!q.ax){ return; } keep(); if(!q.ax.o) return;
  var b=$("adv_ans").querySelectorAll(".opt"); for(var i=0;i<b.length;i++) b[i].innerHTML='<span class="circle">'+"ABCD"[i]+'</span> <span class="ax-o">'+esc(q.ax.o[i])+'</span>';
  tex($("adv_ans"));
};
window.advSubmit=function(){
  if(!isAx()||advS.keyed) return _submit();
  if(busy) return; busy=true; clearInterval(advS.timerId); toast("Checking your answers…");
  var S=advS;
  call({action:"submit",mock:S.ax,picks:picks()}).then(function(d){ busy=false; if(advS!==S) return; putKey(d.key); S.keyed=true; drop(); L=null; _submit(); })
   .catch(function(e){ busy=false; toast(e.message+" Your answers are safe. Tap Submit again.",true); S.timerId=setInterval(function(){ if(S.endAt>Date.now()) advTick(); },1000); });
};
window.advRenderResults=function(a,b,c,d,e,rows){
  _results(a,b,c,d,e,rows); if(!isAx()) return;
  $("ar_sub").textContent="JEE Advanced pattern and marking. Score out of "+advS.max+".";
  var n=$("ar_review").querySelectorAll(".adv-rq");
  rows.forEach(function(r,i){ var im=n[i].querySelector("img"),t=document.createElement("div"); t.innerHTML=stem(r.q.ax,true); im.replaceWith(t);
    var s=document.createElement("details"); s.className="adv-sol"; s.innerHTML='<summary>Show detailed solution</summary><div class="ax-s">'+esc(r.q.key.sol)+'</div>'+(r.q.key.trap?'<div class="ax-t"><b>Where marks are lost:</b> '+esc(r.q.key.trap)+'</div>':''); n[i].appendChild(s); });
  tex($("ar_review"));
};
/* ---- answers survive a refresh ---- */
function kk(id){ return "advx_"+((typeof currentUser!=="undefined"&&currentUser)||"")+"_"+id; }
function picks(){ return advS.ans.map(function(a){ return Array.isArray(a.val)?a.val.join(""):(a.val||""); }); }
function keep(){ if(!isAx()||advS.keyed) return; try{ localStorage.setItem(kk(advS.ax),JSON.stringify({p:picks(),m:advS.ans.map(function(a){return a.marked?1:0;}),e:advS.endAt})); }catch(e){} }
function drop(){ try{ localStorage.removeItem(kk(advS.ax)); }catch(e){} }
function fill(p,m){ advS.ans.forEach(function(a,i){ var q=advS.qs[i],v=p[i]; if(v){ a.val=q.type==="multiple"?v.split(""):v; a.visited=true; } if(m&&m[i]) a.marked=true; }); }

window.advxStart=function(id){
  if(busy) return; busy=true; toast("Loading paper…");
  call({action:"start",mock:id}).then(function(d){ busy=false; var qs=wrapQs(id,d.qs),sv=null; try{ sv=JSON.parse(localStorage.getItem(kk(id))||"null"); }catch(e){}
    if(sv&&!(sv.e>Date.now()&&sv.p.length===qs.length&&confirm("Continue your unfinished attempt?"))) sv=null;
    pending=id; advBegin(d.title,qs,180); if(sv){ fill(sv.p,sv.m); advS.endAt=sv.e; advGoto(0); } })
   .catch(function(e){ busy=false; toast(e.message,true); });
};
var pending=null,_begin=window.advBegin;
window.advBegin=function(n,q,m){ var id=pending; pending=null; if(!(q[0]&&q[0].ax)) return _begin(n,q,m);
  /* the flag must be on before the first question is drawn */
  var g=window.advGoto; window.advGoto=function(){}; _begin(n,q,m); window.advGoto=g; advS.ax=id; g(0); };
window.advxReview=function(id){
  if(busy) return; busy=true; toast("Opening solutions…");
  call({action:"review",mock:id}).then(function(d){ busy=false; pending=id; advBegin(d.title,wrapQs(id,d.qs),180); clearInterval(advS.timerId); advS.active=false; advS.keyed=true; putKey(d.key); fill(d.picks);
    var tot=0,cor=0,att=0,wr=0,per={},rows=[]; advS.qs.forEach(function(q,i){ var a=advS.ans[i],m=advScoreQ(q,a),h=advHasAns(i),s=per[q.subject]=per[q.subject]||{marks:0,correct:0,total:0}; tot+=m; s.marks+=m; s.total++; if(h) att++; if(m>0){ cor++; s.correct++; } else if(m<0) wr++; rows.push({q:q,a:a,m:m}); });
    advRenderResults(tot,cor,att,wr,per,rows); })
   .catch(function(e){ busy=false; toast(e.message,true); });
};

/* ---- cards under the existing Advanced grid ---- */
function box(){ var b=$("advxBox"); if(!b){ var g=$("advGrid"); if(!g) return null; b=document.createElement("div"); b.id="advxBox"; g.parentNode.insertBefore(b,g.nextSibling); } return b; }
function paint(){
  var b=box(); if(!b) return; if(!L||(!L.ids.length&&!L.owner)){ b.innerHTML=""; return; }
  var h="",by={}; L.ids.forEach(function(id){ (by[id.slice(0,2)]=by[id.slice(0,2)]||[]).push(id); });
  Object.keys(by).forEach(function(p){ h+='<h3 class="sec-h" style="margin-top:22px">New Advanced Mocks · '+NAME[p]+'</h3><div class="sec-sub">Original questions in the JEE Advanced pattern. Every solution also shows where marks are lost.</div><div class="mock-grid">'+by[p].map(function(id){ var a=L.attempts[id];
    return '<div class="mk adv-mockcard"><span class="pat">New · JEE Advanced</span><h4>'+NAME[p]+' Advanced Mock '+parseInt(id.slice(2),10)+'</h4><div class="meta">48 Q · 180 marks · 3 hrs'+(a?' · Last score '+a.marks:'')+'</div><button class="btn btn-block" onclick="advxStart(\''+id+'\')">'+(a?'Take again':'Start Test')+'</button>'+(a?'<button class="btn btn-block btn-outline" style="margin-top:8px" onclick="advxReview(\''+id+'\')">See solutions</button>':'')+'</div>'; }).join("")+'</div>'; });
  if(L.owner) h+='<div class="ax-up"><b>Owner: upload new Advanced mocks</b><div>Choose the dr01.json style files from your private folder. They go to the server, never into the website files.</div><input type="file" id="axUp" accept=".json" multiple><button class="btn" onclick="advxUpload()">Upload</button><div id="axLog" style="margin-top:8px"></div></div>';
  b.innerHTML=h;
}
window.renderAdvGrid=function(){ _grid(); if(!hasPaid()&&!(window.isOwnerUser&&isOwnerUser())) return; paint(); if(L) return; call({action:"list"}).then(function(d){ L=d; paint(); }).catch(function(){}); };
window.advxUpload=function(){
  var f=[].slice.call(($("axUp")||{}).files||[]),log=$("axLog"),i=0; if(!f.length){ toast("Choose files first.",true); return; } log.innerHTML="";
  (function next(){ if(i>=f.length){ log.innerHTML+="<div>Done.</div>"; L=null; call({action:"list"}).then(function(d){ var t=log.innerHTML; L=d; paint(); $("axLog").innerHTML=t; }); return; }
    var x=f[i++]; x.text().then(function(t){ var d=JSON.parse(t); d.action="import"; return call(d); }).then(function(d){ log.innerHTML+="<div>✅ "+esc(d.id)+" ("+d.questions+" questions)</div>"; next(); }).catch(function(e){ log.innerHTML+="<div>❌ "+esc(x.name)+": "+esc(e.message)+"</div>"; next(); }); })();
};
})();
