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
css.textContent=".ax-q{background:#fff;color:#0f172a;border-radius:10px;padding:16px 18px;font-size:17px;line-height:1.75;text-align:left;overflow-x:auto}.ax-q ol{margin:12px 0 0;padding:0;list-style:none}.ax-q li{padding:5px 0}.ax-m{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:4px 28px;margin-top:12px}.ax-m b{display:block;margin-bottom:2px}.ax-o{flex:1;text-align:left;font-size:16.5px;line-height:1.7}.ax-s{font-size:15.5px;line-height:1.85;margin-top:8px;overflow-x:auto}.ax-t{margin-top:10px;padding:10px 12px;border-radius:8px;background:rgba(251,146,60,.12);font-size:15px;line-height:1.7}.ax-y{margin-top:10px;font-size:15px;line-height:1.6}.ax-why{margin:18px 0;padding:18px;border:1px solid var(--border-2);border-radius:14px;text-align:left}.ax-why h3{margin:0 0 6px;font-size:18px}.ax-sub{font-size:14px;color:var(--muted);line-height:1.6;margin-bottom:10px}.ax-bar{display:grid;grid-template-columns:minmax(130px,220px) 1fr 44px;gap:10px;align-items:center;padding:6px 0;font-size:14.5px}.ax-bar small{color:var(--muted)}.ax-bar i{height:9px;border-radius:6px;background:rgba(148,163,184,.18);overflow:hidden}.ax-bar u{display:block;height:100%;border-radius:6px}.ax-bar>b{text-align:right}@media(max-width:560px){.ax-bar{grid-template-columns:1fr 44px;gap:5px 10px}.ax-bar i{grid-column:1/3;grid-row:2}}.ax-up{margin-top:14px;padding:14px;border:1px dashed var(--border-2);border-radius:12px;font-size:14px}.ax-up input{display:block;margin:10px 0}";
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
  var oldWhy=$("axWhy"); if(oldWhy) oldWhy.remove();
  _results(a,b,c,d,e,rows); if(!isAx()) return;
  $("ar_sub").textContent="JEE Advanced pattern and marking. Score out of "+advS.max+".";
  var n=$("ar_review").querySelectorAll(".adv-rq");
  rows.forEach(function(r,i){ var im=n[i].querySelector("img"),t=document.createElement("div"); t.innerHTML=stem(r.q.ax,true); im.replaceWith(t);
    var y=why(r); if(y){ var w=document.createElement("div"); w.className="ax-y"; w.innerHTML='<b style="color:'+CAT[y.c][1]+'">'+CAT[y.c][0]+'</b>'+(y.t?': '+esc(y.t):''); n[i].appendChild(w); }
    var s=document.createElement("details"); s.className="adv-sol"; s.innerHTML='<summary>Show detailed solution</summary><div class="ax-s">'+esc(r.q.key.sol)+'</div>'+(r.q.key.trap?'<div class="ax-t"><b>Where marks are lost:</b> '+esc(r.q.key.trap)+'</div>':'')+others(r.q.key); n[i].appendChild(s); });
  tex($("ar_review")); report(rows);
};
/* ---- why each mark was lost ----
   Single and multiple correct: every wrong option carries a tag "category|reason" in the key.
   Numerical: the answer given is compared with the right one. Matching: the pairs are compared.
   Papers whose key has no tags yet show nothing new. */
var CAT={concept:["Concept gap","#ef4444"],formula:["Formula slip","#f59e0b"],calculation:["Calculation slip","#38bdf8"],sign:["Sign / convention","#a78bfa"],unit:["Power of 10 / unit","#2dd4bf"],reading:["Misread the question","#94a3b8"],missed:["Missed a correct option","#fb923c"],pair:["Wrong pair in matching","#e879f9"],other:["Reason not clear","#64748b"],blank:["Not attempted","#475569"]};
var TIP={concept:"Read these chapters again before the next mock. More practice alone will not fix them.",formula:"Write the formula first, then put in the numbers.",calculation:"You knew the method. Do the last two lines again before you mark the answer.",sign:"Fix the positive direction at the start and write every sign.",unit:"Change all values to SI units before you begin.",reading:"Underline what is asked before you solve.",missed:"Check all four statements one by one, even after you find a correct one.",pair:"Match the pair you are surest of first, and use it to remove options.",blank:"Go through the whole paper once and take the easy questions first.",other:"Read the solutions of these questions."};
function tagged(){ return advS.qs.some(function(q){ return q.key&&q.key.tags; }); }
function split(t){ var i=t.indexOf("|"),c=t.slice(0,i); return {c:CAT[c]?c:"other",t:t.slice(i+1)}; }
function why(r){
  if(!tagged()) return null; var q=r.q,k=q.key,v=r.a.val,has=Array.isArray(v)?v.length:(v!==null&&v!==undefined&&v!==""),full=q.marks.full;
  if(!has||r.m>=full) return null;
  if(q.type==="multiple"){ var bad=v.filter(function(x){ return k.a.indexOf(x)<0; }).sort();
    if(!bad.length){ var left=k.a.split("").filter(function(x){ return v.indexOf(x)<0; }); return {c:"missed",t:left.join(", ")+(left.length>1?" are":" is")+" also correct"}; }
    var o=bad.map(function(x){ var t=k.tags&&k.tags["ABCD".indexOf(x)]; return t?split(t):null; }); return {c:o[0]?o[0].c:"other",t:bad.map(function(x,i){ return "("+x+") "+(o[i]?o[i].t:"is not correct"); }).join(". ")}; }
  if(q.type==="single"){ var t=k.tags&&k.tags["ABCD".indexOf(v)]; return t?split(t):{c:"other",t:""}; }
  if(q.type==="matching"){ var P=function(l){ return (q.ax.o["ABCD".indexOf(l)]||"").split(", "); },mine=P(v),right=P(k.a),wr=[]; right.forEach(function(x,i){ if(x!==mine[i]) wr.push(x); }); return {c:"pair",t:(4-wr.length)+" of 4 pairs right. Correct: "+wr.join(", ")}; }
  var y=parseFloat(v),z=parseFloat(k.v); if(isNaN(y)) return {c:"other",t:""};
  var near=function(a,b){ return Math.abs(a-b)<=Math.abs(b)*0.006+1e-9; };
  if(z===0||y===0) return {c:"other",t:""};
  if(near(-y,z)) return {c:"sign",t:"The size is right but the sign is not"};
  for(var e=-6;e<=6;e++) if(e&&near(y,z*Math.pow(10,e))) return {c:"unit",t:"The digits are right but the power of 10 is not"};
  if(near(y,2*z)||near(2*y,z)) return {c:"formula",t:"Your answer differs by a factor of 2"};
  if(near(y*y,z)||near(y,z*z)) return {c:"calculation",t:"A square or a square root is missing at the end"};
  if(z%1===0&&Math.abs(y-z)===1&&Math.abs(z)>3) return {c:"calculation",t:"Your answer differs by 1. Check the count"};
  if(Math.abs(y-z)<=Math.abs(z)*0.03) return {c:"calculation",t:"Very close. Check the rounding and the last step"};
  return {c:"other",t:""};
}
function others(k){ if(!k.tags) return ""; var l=k.tags.map(function(t,i){ return t?'<li><b>('+"ABCD"[i]+')</b> '+CAT[split(t).c][0]+": "+esc(split(t).t)+'</li>':''; }).join(""); return l?'<div class="ax-t"><b>Why the other options are wrong</b><ul style="margin:6px 0 0;padding-left:18px">'+l+'</ul></div>':''; }
function report(rows){
  if(!tagged()) return; var L2={},N={},ch={},tot=0;
  rows.forEach(function(r,i){ var full=r.q.marks.full,lost=full-r.m; if(lost<=0) return; var y=why(r),c=y?y.c:"blank"; L2[c]=(L2[c]||0)+lost; N[c]=(N[c]||0)+1; tot+=lost; var n=r.q.topic; ch[n]=(ch[n]||0)+lost; });
  var ks=Object.keys(L2).sort(function(a,b){ return L2[b]-L2[a]; }),d=document.createElement("div"); d.id="axWhy"; d.className="ax-why";
  if(!ks.length) d.innerHTML='<h3>Why you lost marks</h3><div>No marks lost. A perfect paper.</div>';
  else { var top=ks.filter(function(k){ return k!=="blank"&&k!=="other"; })[0]||ks[0],cs=Object.keys(ch).sort(function(a,b){ return ch[b]-ch[a]; }).slice(0,5);
    d.innerHTML='<h3>Why you lost marks</h3><div class="ax-sub">You are '+tot+' marks away from full marks. This shows where they went. The reason is the most likely one for the answer you gave.</div>'+
      ks.map(function(k){ return '<div class="ax-bar"><span>'+CAT[k][0]+' <small>'+N[k]+' Q</small></span><i><u style="width:'+Math.round(100*L2[k]/L2[ks[0]])+'%;background:'+CAT[k][1]+'"></u></i><b>−'+L2[k]+'</b></div>'; }).join("")+
      '<div class="ax-t"><b>Work on this next: '+CAT[top][0]+'.</b> '+TIP[top]+'</div><div class="ax-sub" style="margin-top:12px"><b>Chapters that cost the most:</b> '+cs.map(function(c){ return esc(c)+" (−"+ch[c]+")"; }).join(", ")+'</div>'; }
  var rv=$("ar_review"),h=rv.previousElementSibling; rv.parentNode.insertBefore(d,h&&/^H\d$/.test(h.tagName)?h:rv);
}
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
    pending=id; advBegin(label(id),qs,180); if(sv){ fill(sv.p,sv.m); advS.endAt=sv.e; advGoto(0); } })
   .catch(function(e){ busy=false; toast(e.message,true); });
};
var pending=null,_begin=window.advBegin;
window.advBegin=function(n,q,m){ var id=pending; pending=null; if(!(q[0]&&q[0].ax)) return _begin(n,q,m);
  /* the flag must be on before the first question is drawn */
  var g=window.advGoto; window.advGoto=function(){}; _begin(n,q,m); window.advGoto=g; advS.ax=id; g(0); };
window.advxReview=function(id){
  if(busy) return; busy=true; toast("Opening solutions…");
  call({action:"review",mock:id}).then(function(d){ busy=false; pending=id; advBegin(label(id),wrapQs(id,d.qs),180); clearInterval(advS.timerId); advS.active=false; advS.keyed=true; putKey(d.key); fill(d.picks);
    var tot=0,cor=0,att=0,wr=0,per={},rows=[]; advS.qs.forEach(function(q,i){ var a=advS.ans[i],m=advScoreQ(q,a),h=advHasAns(i),s=per[q.subject]=per[q.subject]||{marks:0,correct:0,total:0}; tot+=m; s.marks+=m; s.total++; if(h) att++; if(m>0){ cor++; s.correct++; } else if(m<0) wr++; rows.push({q:q,a:a,m:m}); });
    advRenderResults(tot,cor,att,wr,per,rows); })
   .catch(function(e){ busy=false; toast(e.message,true); });
};

/* ---- cards join the existing Advanced lists and carry on their numbering ----
   dr01 -> Advanced Mock 31 (after the 30 older ones), tw01 -> 31 for Class 12, el01 -> Class 11 Advanced Mock 1 */
var FROM={dr:30,tw:30,el:0};
function label(id){ var p=id.slice(0,2); return (p==="el"?"Class 11 ":"")+"Advanced Mock "+(FROM[p]+parseInt(id.slice(2),10)); }
function add(gridId,ids){
  var g=$(gridId); if(!g) return; [].slice.call(g.querySelectorAll(".ax-card")).forEach(function(x){ x.remove(); });
  g.insertAdjacentHTML("beforeend",ids.map(function(id){ var a=L.attempts[id],p=id.slice(0,2);
    return '<div class="mk adv-mockcard ax-card"><span class="pat">'+(p==="el"?"Class 11 · JEE Advanced":"JEE Advanced"+(L.owner?" · "+NAME[p]+" plan":""))+'</span><h4>'+label(id)+'</h4><div class="meta">48 Q · 180 marks · 3 hrs · with solutions'+(a?' · Last score '+a.marks:'')+'</div><button class="btn btn-block" onclick="advxStart(\''+id+'\')">'+(a?'Take again':'Start Test')+'</button>'+(a?'<button class="btn btn-block btn-outline" style="margin-top:8px" onclick="advxReview(\''+id+'\')">See solutions</button>':'')+'</div>'; }).join(""));
}
function paint(){
  if(!L) return; var ids=L.ids.slice().sort();
  add("advGrid",ids.filter(function(x){ return x.slice(0,2)!=="el"; })); add("adv11Grid",ids.filter(function(x){ return x.slice(0,2)==="el"; }));
  var g=$("advGrid"),b=$("advxBox"); if(!L.owner||!g||b) return;
  b=document.createElement("div"); b.id="advxBox"; g.parentNode.insertBefore(b,g.nextSibling);
  b.innerHTML='<div class="ax-up"><b>Owner: upload new Advanced mocks</b><div>Choose the dr01.json style files from your private folder. They go to the server, never into the website files. dr01 and tw01 are shown as Advanced Mock 31, and el01 as Class 11 Advanced Mock 1.</div><input type="file" id="axUp" accept=".json" multiple><button class="btn" onclick="advxUpload()">Upload</button><div id="axLog" style="margin-top:8px"></div></div>';
}
function may(){ return hasPaid()||(window.isOwnerUser&&isOwnerUser()); }
window.renderAdvGrid=function(){ _grid(); if(!may()) return; paint(); if(L) return; call({action:"list"}).then(function(d){ L=d; paint(); }).catch(function(){}); };
var _grid11=window.renderAdv11Grid; if(_grid11) window.renderAdv11Grid=function(){ _grid11(); if(may()) paint(); };
window.advxUpload=function(){
  var f=[].slice.call(($("axUp")||{}).files||[]),log=$("axLog"),i=0; if(!f.length){ toast("Choose files first.",true); return; } log.innerHTML="";
  (function next(){ if(i>=f.length){ log.innerHTML+="<div>Done.</div>"; L=null; call({action:"list"}).then(function(d){ L=d; paint(); }); return; }
    var x=f[i++]; x.text().then(function(t){ var d=JSON.parse(t); d.action="import"; return call(d); }).then(function(d){ log.innerHTML+="<div>✅ "+esc(d.id)+" → "+label(d.id)+" ("+(d.note||d.questions+" questions")+")</div>"; next(); }).catch(function(e){ log.innerHTML+="<div>❌ "+esc(x.name)+": "+esc(e.message)+"</div>"; next(); }); })();
};
})();
