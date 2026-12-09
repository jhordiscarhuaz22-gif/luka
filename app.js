// Luka · lógica principal
{
const P=window.BolsilloParser,CATS=P.CATS,COL=Object.fromEntries(CATS);
const $=id=>document.getElementById(id);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const pad=n=>String(n).padStart(2,"0");
const hoy=()=>{const d=new Date();return d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate())};
const MES=["enero","febrero","marzo","abril","mayo","junio","julio","agosto","setiembre","octubre","noviembre","diciembre"];
const mesNom=k=>MES[+k.slice(5,7)-1]+" "+k.slice(0,4);
const fmt=n=>"S/ "+(Math.round(n*100)/100).toLocaleString("es-PE",{minimumFractionDigits:2,maximumFractionDigits:2});
const nid=()=>"g"+Date.now().toString(36)+Math.random().toString(36).slice(2,6);

/* ---------- datos (en el celular) ---------- */
let S={gastos:[],chat:[],pres:{},aprende:{}};
try{S={...S,...JSON.parse(localStorage.getItem("luka.v1")||localStorage.getItem("bolsillo.v1")||"{}")}}catch(e){}
const guardar=()=>{try{localStorage.setItem("luka.v1",JSON.stringify(S))}catch(e){toast("No se pudo guardar en el celular.")}};
let mesSel=hoy().slice(0,7);

/* ---------- vistas ---------- */
document.querySelectorAll("nav button").forEach(b=>b.addEventListener("click",()=>ver(b.dataset.v)));
function ver(v){document.querySelectorAll("nav button").forEach(b=>b.classList.toggle("on",b.dataset.v===v));
  document.querySelectorAll(".view").forEach(s=>s.classList.toggle("on",s.id==="v-"+v));
  $("comp").style.display=v==="chat"?"flex":"none";$("toast").classList.remove("on");render();if(v==="chat")abajo()}
const abajo=()=>requestAnimationFrame(()=>{$("main").scrollTop=1e9});

/* ---------- chat ---------- */
function burbujas(){
  const f=$("feed");
  if(!S.chat.length){f.innerHTML=`<div class="hint"><div class="num">¿En qué se fue la luka hoy?</div><div class="small"><b>Toca el micrófono</b>, di por ejemplo <b>“menú 12, pasaje 2, gaseosa 3”</b> y se registra solo cuando terminas de hablar. También puedes mantenerlo presionado y soltar.<br><br>📷 Manda la foto de tu boleta, factura o captura de Yape/Plin.</div></div>`;return}
  f.innerHTML=S.chat.slice(-60).map(m=>{
    if(m.de==="yo")return m.img?`<div class="b me" style="padding:4px"><img class="thumb" src="${m.img.startsWith("data:image/")?m.img:""}" alt="Boleta"></div>`:`<div class="b me">${m.voz?"🎤 ":""}${esc(m.t)}</div>`;
    if(!m.ids||!m.ids.length)return `<div class="b bot">${esc(m.t)}</div>`;
    const gs=m.ids.map(id=>S.gastos.find(g=>g.id===id)).filter(Boolean);
    if(!gs.length)return `<div class="b bot small">Gastos borrados.</div>`;
    const tot=gs.reduce((s,g)=>s+g.monto,0);
    return `<div class="b bot"><div class="small" style="margin-bottom:4px">Registrado${gs.length>1?"s":""} ✓</div>${gs.map(g=>`<div class="it"><span><span class="chip" style="background:${COL[g.categoria]||"#ccc"}">${esc(g.categoria)}</span>${esc(g.descripcion)}${g.ajuste?`<br><span class="small">Escuché “${esc(g.ajuste)}”, lo tomé como ${esc(g.monto.toFixed(2))}</span>`:""}</span><b>${fmt(g.monto)}</b></div>`).join("")}${gs.length>1?`<div class="it"><span>Total</span><b>${fmt(tot)}</b></div>`:""}<button class="lnk" data-ed="${esc(gs[0].id)}">Corregir</button></div>`}).join("")}
$("feed").addEventListener("click",e=>{const id=e.target.dataset.ed;if(id){const m=S.chat.find(c=>c.ids&&c.ids.includes(id));if(m&&m.ids.length>1){ver("mov");toast("Toca el gasto que quieres corregir.")}else editar(id)}});

function procesar(texto,voz){
  texto=texto.trim();if(!texto)return;
  const r=P.interpretar(texto,hoy(),{voz:!!voz});
  S.chat.push({de:"yo",t:texto,voz:!!voz});
  if(!r.length){S.chat.push({de:"bot",t:"No escuché ningún monto 🤔. Prueba: “pasaje 2, almuerzo 9 soles”."})}
  else{const ids=[];for(const g of r){const o={id:nid(),creado:Date.now(),...g};S.gastos.push(o);ids.push(o.id)}
    S.chat.push({de:"bot",ids});ultimo=ids}
  if(S.chat.length>300)S.chat=S.chat.slice(-300);
  guardar();burbujas();abajo();
  if(r.length)toast(`${r.length} gasto${r.length>1?"s":""} · ${fmt(r.reduce((s,g)=>s+g.monto,0))}`,()=>{S.gastos=S.gastos.filter(g=>!ultimo.includes(g.id));S.chat.splice(-2,2);guardar();burbujas()});
}
let ultimo=[];

/* escribir */
const txt=$("txt");
const modoBoton=()=>{const t=txt.value.trim().length>0;$("icMic").style.display=t?"none":"";$("icSend").style.display=t?"":"none"};
txt.addEventListener("input",()=>{txt.style.height="auto";txt.style.height=Math.min(120,txt.scrollHeight)+"px";modoBoton()});
txt.addEventListener("keydown",e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();enviarTexto()}});
function enviarTexto(){const t=txt.value;txt.value="";txt.style.height="";modoBoton();procesar(t,false)}

/* ---------- audio: mantén presionado o toca una vez (se envía solo) ---------- */
const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
let rec=null,grabando=false,libre=false,cancelado=false,segs=[],segActual="",t0=0,tick=null,x0=0,silencio=null,entregado=false,sesion=0;
// Une lo reconocido evitando repeticiones (Chrome en Android a veces repite frases acumuladas)
function unir(arr){const out=[];for(const t of arr.map(x=>x.trim()).filter(Boolean)){const u=out[out.length-1];if(u&&t.toLowerCase().startsWith(u.toLowerCase()))out[out.length-1]=t;else if(!(u&&u.toLowerCase().endsWith(t.toLowerCase())))out.push(t)}return out.join(", ")}
const textoVoz=()=>unir([...segs,segActual]);
function armarSilencio(ms){clearTimeout(silencio);if(libre)silencio=setTimeout(()=>terminar(false),ms)}
function iniciarVoz(){
  if(!SR){toast("Tu navegador no reconoce voz. Abre Luka en Chrome.");return false}
  segs=[];segActual="";cancelado=false;grabando=true;libre=false;entregado=false;sesion++;
  const nuevo=()=>{const r=new SR();r.lang="es-PE";r.interimResults=true;r.continuous=true;r.maxAlternatives=1;
    r.onresult=e=>{if(r!==rec)return;const fin=[],tmp=[];for(let k=0;k<e.results.length;k++){(e.results[k].isFinal?fin:tmp).push(e.results[k][0].transcript)}
      segActual=unir([...fin,...tmp]);const t=textoVoz();$("live").textContent=t||"Te escucho…";if(t)armarSilencio(1700)};
    r.onerror=e=>{if(e.error==="not-allowed"||e.error==="service-not-allowed"){toast("Permite el micrófono para Luka en los ajustes del navegador.");terminar(true)}};
    r.onend=()=>{if(r!==rec)return;if(segActual){segs.push(segActual);segActual=""}if(grabando){try{rec=nuevo();rec.start()}catch(err){terminar(false)}}else entregar()};
    return r};
  rec=nuevo();
  try{rec.start()}catch(e){toast("No pude abrir el micrófono.");grabando=false;return false}
  try{navigator.vibrate&&navigator.vibrate(30)}catch(e){}
  t0=Date.now();$("tm").textContent="0:00";$("live").textContent="Te escucho… suelta para enviar";
  tick=setInterval(()=>{const s=Math.floor((Date.now()-t0)/1000);$("tm").textContent=Math.floor(s/60)+":"+pad(s%60);if(s>=60)terminar(false)},500);
  $("mic").classList.add("rec");$("recbar").classList.add("on");return true}
function terminar(cancel){
  if(!grabando)return;cancelado=!!cancel;grabando=false;libre=false;clearInterval(tick);clearTimeout(silencio);
  $("mic").classList.remove("rec","libre");$("recbar").classList.remove("on");
  try{rec.stop()}catch(e){entregar()}
  const ses=sesion;setTimeout(()=>{if(ses===sesion&&!entregado)entregar()},1500)}
function entregar(){if(entregado)return;entregado=true;const t=textoVoz().trim();rec=null;
  if(cancelado){toast("Audio cancelado");return}
  if(!t){toast("No te escuché. Habla cerca del micrófono.");return}
  procesar(t,true)}

const mic=$("mic");
mic.addEventListener("pointerdown",e=>{
  e.preventDefault();
  if(txt.value.trim()){enviarTexto();return}
  if(grabando){terminar(false);return}            // segundo toque: enviar ya
  if(!iniciarVoz())return;x0=e.clientX;try{mic.setPointerCapture(e.pointerId)}catch(err){}});
mic.addEventListener("pointermove",e=>{if(grabando&&!libre&&e.clientX-x0<-90)terminar(true)});
const soltar=()=>{if(!grabando||libre)return;
  if(Date.now()-t0<500){ // fue un toque: modo manos libres, se envía solo cuando dejas de hablar
    libre=true;$("mic").classList.add("libre");$("live").textContent=textoVoz()||"Te escucho… habla y se envía solo";armarSilencio(8000)}
  else terminar(false)};
mic.addEventListener("pointerup",soltar);mic.addEventListener("pointercancel",soltar);
mic.addEventListener("contextmenu",e=>e.preventDefault());
document.addEventListener("contextmenu",e=>e.preventDefault(),{capture:true});
document.addEventListener("selectstart",e=>{if(!(e.target.closest&&e.target.closest("input,textarea")))e.preventDefault()},{capture:true});
$("cancelB").addEventListener("click",()=>terminar(true));

/* ---------- resumen por periodo: semana, mes, año o todo ---------- */
const porCat=a=>{const o={};for(const g of a)o[g.categoria]=(o[g.categoria]||0)+g.monto;return Object.entries(o).sort((x,y)=>y[1]-x[1])};
const iso=d=>d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate());
const dia=s=>new Date(s+"T12:00:00");
const MES3=["ene","feb","mar","abr","may","jun","jul","ago","set","oct","nov","dic"];
let per={t:"mes",ref:hoy()};
function rango(p){const r=dia(p.ref);
  if(p.t==="semana"){const w=(r.getDay()+6)%7,a=new Date(r);a.setDate(r.getDate()-w);const b=new Date(a);b.setDate(a.getDate()+6);
    const ini=iso(a),fin=iso(b),hoyS=hoy();const lab=ini<=hoyS&&hoyS<=fin?"Esta semana":`${a.getDate()} ${MES3[a.getMonth()]} – ${b.getDate()} ${MES3[b.getMonth()]} ${b.getFullYear()}`;
    return{ini,fin,lab,nombre:lab==="Esta semana"?"esta semana":`la semana del ${a.getDate()} ${MES3[a.getMonth()]}`}}
  if(p.t==="mes"){const k=p.ref.slice(0,7),y=+k.slice(0,4),m=+k.slice(5,7);return{ini:k+"-01",fin:k+"-"+pad(new Date(y,m,0).getDate()),lab:k===hoy().slice(0,7)?"Este mes · "+mesNom(k):mesNom(k),nombre:mesNom(k),k}}
  if(p.t==="anio"){const y=p.ref.slice(0,4);return{ini:y+"-01-01",fin:y+"-12-31",lab:y===hoy().slice(0,4)?"Este año · "+y:y,nombre:"el año "+y}}
  const fs=S.gastos.map(g=>g.fecha).sort();return{ini:fs[0]||hoy(),fin:hoy(),lab:"Todo el tiempo",nombre:"todo el tiempo"}}
function mover(p,n){if(p.t==="todo")return p;const d=dia(p.ref);
  if(p.t==="semana")d.setDate(d.getDate()+7*n);else if(p.t==="mes"){d.setDate(1);d.setMonth(d.getMonth()+n)}else d.setFullYear(d.getFullYear()+n);
  return{t:p.t,ref:iso(d)}}
const enRango=(r)=>S.gastos.filter(g=>g.fecha>=r.ini&&g.fecha<=r.fin);
const delMes=k=>S.gastos.filter(g=>g.fecha.slice(0,7)===k);
function resumen(){
  const r=rango(per),a=enRango(r),tot=a.reduce((s,g)=>s+g.monto,0);
  if(per.t==="mes")mesSel=r.k;
  $("perLab").textContent=r.lab;$("perPrev").disabled=per.t==="todo";$("perNext").disabled=per.t==="todo"||rango(mover(per,1)).ini>hoy();
  $("tot").textContent=fmt(tot);
  if(per.t==="todo")$("cmp").textContent=a.length?`Desde el ${dia(r.ini).toLocaleDateString("es-PE",{day:"numeric",month:"long",year:"numeric"})}`:"Aún no hay gastos";
  else{const rp=rango(mover(per,-1)),ant=enRango(rp).reduce((s,g)=>s+g.monto,0);
    $("cmp").textContent=ant?`${tot>=ant?"▲":"▼"} ${Math.abs((tot-ant)/ant*100).toFixed(0)}% frente al mes anterior (${fmt(ant)})`:"Sin datos del mes anterior"}
  const finE=r.fin<hoy()?r.fin:hoy(),dias=Math.max(1,Math.round((dia(finE)-dia(r.ini))/864e5)+1);
  $("k1").textContent=r.ini>hoy()?"–":fmt(tot/dias);$("k2").textContent=a.length;const pc=porCat(a);$("k3").textContent=pc[0]?pc[0][0]:"–";
  const mx=a.reduce((q,g)=>!q||g.monto>q.monto?g:q,null);$("k4").textContent=mx?fmt(mx.monto):"–";
  const esMes=per.t==="mes";$("presW").style.display=esMes?"":"none";$("presBW").style.display=esMes?"":"none";
  if(esMes){const pr=+S.pres[mesSel]||0;if(document.activeElement!==$("pres"))$("pres").value=pr||"";
    $("presBar").style.width=pr?Math.min(100,tot/pr*100)+"%":"0";$("presTxt").textContent=pr?(tot<=pr?`quedan ${fmt(pr-tot)}`:`te pasaste ${fmt(tot-pr)}`):""}
  pastel(pc,tot);
  $("cats").innerHTML=pc.length?pc.map(([c,v])=>`<div class="cr"><span>${esc(c)}</span><span class="t"><i style="width:${(v/pc[0][1]*100).toFixed(1)}%;background:${COL[c]||"#ccc"}"></i></span><span class="v">${fmt(v)} <span class="small">${(v/tot*100).toFixed(0)}%</span></span></div>`).join(""):`<div class="empty">Aún no hay gastos en ${esc(r.nombre)}.</div>`;
    dibujar()}
const svg=$("dsvg");
function serie(){const r=rango(per),a=enRango(r);
  if(per.t==="semana"){const v=Array(7).fill(0);for(const g of a)v[(dia(g.fecha).getDay()+6)%7]+=g.monto;return{v,l:["L","M","M","J","V","S","D"],cada:1}}
  if(per.t==="mes"){const n=+r.fin.slice(8),m3=MES3[+r.ini.slice(5,7)-1],v=Array(n).fill(0);for(const g of a)v[+g.fecha.slice(8)-1]+=g.monto;return{v,l:v.map((_,i)=>(i+1)+" "+m3),cada:5,primero:true}}
  if(per.t==="anio"){const v=Array(12).fill(0);for(const g of a)v[+g.fecha.slice(5,7)-1]+=g.monto;return{v,l:"EFMAMJJASOND".split(""),cada:1}}
  const k0=r.ini.slice(0,7),k1=r.fin.slice(0,7),ks=[];let k=k0;while(k<=k1&&ks.length<120){ks.push(k);let y=+k.slice(0,4),m=+k.slice(5,7)+1;if(m>12){m=1;y++}k=y+"-"+pad(m)}
  const v=ks.map(x=>a.filter(g=>g.fecha.slice(0,7)===x).reduce((s,g)=>s+g.monto,0));return{v,l:ks.map(x=>MES3[+x.slice(5,7)-1]),cada:Math.max(1,Math.ceil(ks.length/8))}}
let diaSel=null;
function calendario(){const r=rango(per),k=r.ini.slice(0,7),y=+k.slice(0,4),m=+k.slice(5,7),n=new Date(y,m,0).getDate(),off=(new Date(y,m-1,1).getDay()+6)%7,hoyS=hoy();
  const v=Array(n).fill(0);for(const g of enRango(r))v[+g.fecha.slice(8)-1]+=g.monto;const mx=Math.max(...v,1);
  if(diaSel&&diaSel.slice(0,7)!==k)diaSel=null;
  let h=["L","M","M","J","V","S","D"].map(d=>`<div class="dw">${d}</div>`).join("")+"<div></div>".repeat(off);
  for(let d=1;d<=n;d++){const f=k+"-"+pad(d),x=v[d-1],a=x?(.18+.62*x/mx):0,cls=[x?"":"vacio",f===hoyS?"hoy":"",f===diaSel?"sel":"",f>hoyS?"fut":""].join(" ");
    h+=`<button class="${cls}" data-d="${f}" style="${x?`background:rgba(79,191,134,${a.toFixed(2)})`:""}" aria-label="${d} de ${MES[m-1]}: ${fmt(x)}"><span class="n">${d}</span><span class="m">${x?(x>=100?Math.round(x):x.toFixed(x%1?2:0)):"·"}</span></button>`}
  $("cal").innerHTML=h;detalleDia()}
function detalleDia(){const el=$("calDet");if(!diaSel){el.innerHTML="";return}
  const gs=S.gastos.filter(g=>g.fecha===diaSel).sort((a,b)=>(a.creado||0)-(b.creado||0)),t=gs.reduce((s,g)=>s+g.monto,0),d=dia(diaSel);
  el.innerHTML=`<div class="cd"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px"><b>${esc(d.toLocaleDateString("es-PE",{weekday:"long",day:"numeric",month:"long"}))}</b><b>${fmt(t)}</b></div>${gs.length?gs.map(g=>`<div class="row"><span><span class="chip" style="background:${COL[g.categoria]||"#ccc"}">${esc(g.categoria)}</span>${esc(g.descripcion)}</span><b style="white-space:nowrap">${fmt(g.monto)}</b></div>`).join(""):`<div class="small">No registraste gastos este día.</div>`}</div>`}
$("cal").addEventListener("click",e=>{const b=e.target.closest("button[data-d]");if(!b)return;diaSel=diaSel===b.dataset.d?null:b.dataset.d;calendario()});
function dibujar(){calendario();return;const W=svg.clientWidth,H=svg.clientHeight;if(!W)return;
  const {v,l,cada,primero}=serie(),n=v.length,mx=Math.max(...v,1),pl=4,pb=20,bw=(W-pl*2)/n,ink=getComputedStyle(document.body).color;let s="";
  const paso=cada===5&&W<520?10:cada;
  v.forEach((x,i)=>{const h=(H-pb-16)*x/mx,X=pl+i*bw;if(x)s+=`<rect x="${X+Math.min(3,bw*.15)}" y="${H-pb-h}" width="${Math.max(1,bw-2*Math.min(3,bw*.15))}" height="${h}" rx="3" fill="#4fbf86"/>`;
    if(paso===1||(primero&&i===0)||(i+1)%paso===0)s+=`<text x="${X+bw/2}" y="${H-5}" font-size="11" text-anchor="middle" fill="${ink}" opacity=".55">${esc(l[i])}</text>`});
  s+=`<line x1="${pl}" x2="${W-pl}" y1="${H-pb}" y2="${H-pb}" stroke="${ink}" opacity=".2"/>`;
  const im=v.indexOf(Math.max(...v));if(v[im])s+=`<text x="${Math.min(W-34,Math.max(34,pl+im*bw+bw/2))}" y="12" font-size="12" text-anchor="middle" fill="${ink}">${fmt(v[im])}</text>`;
  svg.innerHTML=s}
new ResizeObserver(dibujar).observe($("dfig"));
$("perPrev").addEventListener("click",()=>{per=mover(per,-1);resumen()});
$("perNext").addEventListener("click",()=>{per=mover(per,1);resumen()});
let pt;$("pres").addEventListener("input",e=>{clearTimeout(pt);pt=setTimeout(()=>{S.pres[mesSel]=parseFloat(e.target.value)||0;guardar();resumen()},600)});

function pastel(pc,tot){const el=$("pie");if(!pc.length){el.innerHTML="";return}
  const R=56,C=2*Math.PI*R;let off=0,arcs="";
  for(const [c,v] of pc){const f=v/tot,len=f*C;arcs+=`<circle cx="75" cy="75" r="${R}" fill="none" stroke="${COL[c]||"#ccc"}" stroke-width="26" stroke-dasharray="${Math.max(0,len-1.5).toFixed(2)} ${C.toFixed(2)}" stroke-dashoffset="${(-off).toFixed(2)}" transform="rotate(-90 75 75)"><title>${esc(c)}: ${(f*100).toFixed(1)}%</title></circle>`;off+=len}
  el.innerHTML=`<svg viewBox="0 0 150 150" role="img" aria-label="Gasto por categoría en porcentaje">${arcs}<text x="75" y="70" text-anchor="middle" font-size="12" fill="currentColor" opacity=".65">Total</text><text x="75" y="90" text-anchor="middle" font-size="16" font-weight="800" fill="currentColor">${esc(fmt(tot).replace("S/ ",""))}</text></svg>
  <div class="leg">${pc.map(([c,v])=>`<div><i style="background:${COL[c]||"#ccc"}"></i><span>${esc(c)}</span><b>${(v/tot*100).toFixed(0)}%</b></div>`).join("")}</div>`}

/* ---------- movimientos ---------- */
$("fc").innerHTML=`<option value="">Todas</option>`+CATS.map(([c])=>`<option>${c}</option>`).join("");
$("eC").innerHTML=CATS.map(([c])=>`<option>${c}</option>`).join("");
function lista(){const q=$("q").value.toLowerCase(),fc=$("fc").value;
  const a=S.gastos.filter(g=>(!fc||g.categoria===fc)&&(!q||(g.descripcion+" "+g.categoria).toLowerCase().includes(q))).sort((x,y)=>y.fecha.localeCompare(x.fecha)||(y.creado||0)-(x.creado||0));
  if(!a.length){$("list").innerHTML=`<div class="empty">Sin movimientos todavía.</div>`;return}
  let h="",dia="";for(const g of a.slice(0,400)){if(g.fecha!==dia){dia=g.fecha;const d=new Date(dia+"T12:00:00");const tot=a.filter(x=>x.fecha===dia).reduce((s,x)=>s+x.monto,0);h+=`<div class="dayh">${d.toLocaleDateString("es-PE",{weekday:"long",day:"numeric",month:"long"})} · ${fmt(tot)}</div>`}
    h+=`<div class="mv" data-id="${esc(g.id)}"><span class="chip" style="background:${COL[g.categoria]||"#ccc"};text-align:center;margin:0;font-size:11px">${esc(g.categoria.split(" ")[0])}</span><span>${esc(g.descripcion)}</span><span class="a">${fmt(g.monto)}</span></div>`}
  $("list").innerHTML=h}
$("q").addEventListener("input",lista);$("fc").addEventListener("change",lista);
$("list").addEventListener("click",e=>{const r=e.target.closest(".mv");if(r)editar(r.dataset.id)});
let edId=null,nuevo=null;
function editar(id){const g=S.gastos.find(x=>x.id===id);if(!g)return;edId=id;nuevo=null;$("eT").textContent="Editar gasto";$("eImg").style.display="none";$("eNota").textContent="";$("eX").textContent="Borrar";$("eD").value=g.descripcion;$("eC").value=g.categoria;$("eM").value=g.monto;$("eF").value=g.fecha;$("sheet").classList.add("on")}
const cerrar=()=>{$("sheet").classList.remove("on");edId=null;nuevo=null};
$("xB").addEventListener("click",cerrar);$("sheet").addEventListener("click",e=>{if(e.target.id==="sheet")cerrar()});
$("eS").addEventListener("click",()=>{if(nuevo){guardarBoleta();return}const g=S.gastos.find(x=>x.id===edId);if(!g)return;const m=parseFloat($("eM").value);
  if(!(m>0)){toast("Pon un monto válido.");return}Object.assign(g,{descripcion:$("eD").value.trim()||g.categoria,categoria:$("eC").value,monto:Math.round(m*100)/100,fecha:$("eF").value||g.fecha});guardar();cerrar();render();toast("Gasto actualizado")});
$("eX").addEventListener("click",()=>{if(nuevo){cerrar();toast("Boleta descartada");return}const g=S.gastos.find(x=>x.id===edId);if(!g)return;S.gastos=S.gastos.filter(x=>x.id!==edId);guardar();cerrar();render();toast("Gasto borrado",()=>{S.gastos.push(g);guardar();render()})});

/* ---------- boletas: lectura en el celular, sin API ---------- */
let ocr=null;
function cargarOCR(){return new Promise((ok,mal)=>{if(window.Tesseract)return ok();const sc=document.createElement("script");sc.src=(window.LUKA_OCR&&window.LUKA_OCR.lib)||"https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js";sc.onload=ok;sc.onerror=()=>mal(new Error("red"));document.head.appendChild(sc)})}
function inclinacion(bmp){ // cuántos grados girar la foto para que las líneas de texto queden rectas
  const k=Math.min(1,800/Math.max(bmp.width,bmp.height)),w=Math.round(bmp.width*k),h=Math.round(bmp.height*k);
  const t=document.createElement("canvas");t.width=w;t.height=h;const x=t.getContext("2d",{willReadFrequently:true});x.drawImage(bmp,0,0,w,h);
  const d=x.getImageData(0,0,w,h).data,W1=w+1,I=new Float64Array(W1*(h+1)),g=new Float32Array(w*h);
  for(let y=0;y<h;y++){let row=0;for(let q=0;q<w;q++){const o=(y*w+q)*4,v=d[o]*.3+d[o+1]*.59+d[o+2]*.11;g[y*w+q]=v;row+=v;I[(y+1)*W1+q+1]=I[y*W1+q+1]+row}}
  const r=7,px=[],py=[];
  for(let y=0;y<h;y++)for(let q=0;q<w;q++){const y0=Math.max(0,y-r),y1=Math.min(h,y+r+1),x0=Math.max(0,q-r),x1=Math.min(w,q+r+1);
    const m=(I[y1*W1+x1]-I[y0*W1+x1]-I[y1*W1+x0]+I[y0*W1+x0])/((y1-y0)*(x1-x0));if(m-g[y*w+q]>12){px.push(q-w/2);py.push(y-h/2)}}
  if(px.length<300)return 0;const step=Math.max(1,Math.floor(px.length/60000)),D=Math.ceil(Math.hypot(w,h)),bins=new Float64Array(D+2);
  const score=a=>{const sn=Math.sin(a*Math.PI/180),cs=Math.cos(a*Math.PI/180);bins.fill(0);
    for(let i=0;i<px.length;i+=step)bins[Math.round(px[i]*sn+py[i]*cs+D/2)]++;let s=0;for(const b of bins)s+=b*b;return s};
  let best=0,bv=-1;for(let a=-45;a<=45;a+=1){const v=score(a);if(v>bv){bv=v;best=a}}
  return Math.abs(best)<1?0:best}
async function prepararImagen(file){
  const bmp=await createImageBitmap(file),ang=inclinacion(bmp),rad=ang*Math.PI/180;
  const k=Math.min(1,2000/Math.max(bmp.width,bmp.height)),w=bmp.width*k,h=bmp.height*k;
  const W=Math.round(Math.abs(w*Math.cos(rad))+Math.abs(h*Math.sin(rad))),H=Math.round(Math.abs(w*Math.sin(rad))+Math.abs(h*Math.cos(rad)));
  const c=document.createElement("canvas");c.width=W;c.height=H;
  const x=c.getContext("2d",{willReadFrequently:true});x.fillStyle="#fff";x.fillRect(0,0,W,H);x.translate(W/2,H/2);x.rotate(rad);x.drawImage(bmp,-w/2,-h/2,w,h);x.setTransform(1,0,0,1,0,0);
  const im=x.getImageData(0,0,W,H),d=im.data;let mn=255,mx=0;
  for(let i=0;i<d.length;i+=4){const g=d[i]*.299+d[i+1]*.587+d[i+2]*.114;d[i]=g;if(g<mn)mn=g;if(g>mx)mx=g}
  const r=Math.max(1,mx-mn);for(let i=0;i<d.length;i+=4){const v=Math.max(0,Math.min(255,(d[i]-mn)*255/r));d[i]=d[i+1]=d[i+2]=v}
  x.putImageData(im,0,0);
  const t=document.createElement("canvas"),kt=Math.min(1,320/Math.max(bmp.width,bmp.height));t.width=Math.round(bmp.width*kt);t.height=Math.round(bmp.height*kt);t.getContext("2d").drawImage(bmp,0,0,t.width,t.height);
  return {c,thumb:t.toDataURL("image/jpeg",.6)}}
const fmenu=$("fmenu");
$("camB").addEventListener("click",e=>{e.stopPropagation();fmenu.classList.toggle("on")});
document.addEventListener("click",e=>{if(!fmenu.contains(e.target))fmenu.classList.remove("on")});
$("fTomar").addEventListener("click",()=>{fmenu.classList.remove("on");$("camC").click()});
$("fGal").addEventListener("click",()=>{fmenu.classList.remove("on");$("camF").click()});
$("camC").addEventListener("change",e=>leerFoto(e));
$("camF").addEventListener("change",e=>leerFoto(e));
async function leerFoto(e){const f=e.target.files[0];e.target.value="";if(!f)return;
  toast("Leyendo tu boleta… 0%");
  try{await cargarOCR();const {c,thumb}=await prepararImagen(f);
    if(!ocr)ocr=await Tesseract.createWorker("spa",1,{...(window.LUKA_OCR||{}),logger:m=>{if(m.status==="recognizing text")toast("Leyendo tu boleta… "+Math.round(m.progress*100)+"%");else if(/load/.test(m.status))toast("Preparando el lector (solo la 1.ª vez)…")}});
    const {data}=await ocr.recognize(c);const r=P.leerBoleta(data.text,hoy());
    nuevo={...r,thumb};$("toast").classList.remove("on");
    $("eT").textContent="Revisa tu boleta";$("eImg").src=thumb;$("eImg").style.display="block";
    $("eNota").textContent=r.monto==null?"No encontré el total: escríbelo tú.":r.confianza==="alta"?"Revisa que el total sea correcto y guarda.":"No estoy seguro del total: compáralo con la foto.";
    $("eD").value=r.descripcion;$("eC").value=r.categoria;$("eM").value=r.monto??"";$("eF").value=r.fecha;$("eX").textContent="Descartar";$("sheet").classList.add("on");
  }catch(err){toast(err&&err.message==="red"?"Necesitas internet la primera vez para leer boletas.":"No pude leer la foto. Prueba con más luz y la boleta recta.")}}
function guardarBoleta(){const m=parseFloat($("eM").value);if(!(m>0)){toast("Escribe el total de la boleta.");return}
  const o={id:nid(),creado:Date.now(),origen:"boleta",monto:Math.round(m*100)/100,categoria:$("eC").value,descripcion:$("eD").value.trim()||"Compra con boleta",fecha:$("eF").value||hoy()};
  S.gastos.push(o);S.chat.push({de:"yo",img:nuevo.thumb});S.chat.push({de:"bot",ids:[o.id]});
  if(S.chat.length>300)S.chat=S.chat.slice(-300);
  const conImg=S.chat.filter(c=>c.img);if(conImg.length>25)conImg.slice(0,conImg.length-25).forEach(c=>{c.img=null;c.t="📷 Boleta";});
  guardar();cerrar();render();abajo();toast("Boleta registrada · "+fmt(o.monto))}

/* ---------- estado de cuenta y respaldo ---------- */
function bajar(nombre,data,tipo){const u=URL.createObjectURL(new Blob([data],{type:tipo}));const a=document.createElement("a");a.href=u;a.download=nombre;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000)}
function estado(){const r=rango(per),a=enRango(r).sort((x,y)=>x.fecha.localeCompare(y.fecha)),tot=a.reduce((s,g)=>s+g.monto,0),pc=porCat(a),pr=per.t==="mes"?(+S.pres[mesSel]||0):0;
  return `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Estado de cuenta ${esc(r.lab)}</title><style>body{font:14px/1.5 Arial,sans-serif;max-width:760px;margin:24px auto;padding:0 16px;color:#111}h1{font-size:22px;margin:0}table{width:100%;border-collapse:collapse;margin:12px 0}td,th{padding:6px 8px;border-bottom:1px solid #ddd;text-align:left}.r{text-align:right;white-space:nowrap}.big{font-size:28px;font-weight:bold;background:#e6f7ee;border-left:6px solid #4fbf86;padding:12px 16px;border-radius:10px;margin:14px 0}h1{color:#1d5c3f}.np{margin:10px 0}@media print{.np{display:none}}</style></head><body>
<div class="np"><button onclick="print()" style="font-size:16px;padding:10px 16px">Guardar como PDF / Imprimir</button></div>
<h1>Estado de cuenta de egresos</h1><p>${esc(r.lab)} (${r.ini} al ${r.fin<hoy()?r.fin:hoy()}) · generado el ${hoy()} con Luka</p><div class="big">Total gastado: ${fmt(tot)}</div>
<p>Movimientos: ${a.length}${pr?` · Presupuesto: ${fmt(pr)} · ${tot<=pr?"Saldo a favor: "+fmt(pr-tot):"Exceso: "+fmt(tot-pr)}`:""}</p>
<h2>Por categoría</h2><table><tr><th>Categoría</th><th class="r">Monto</th><th class="r">%</th></tr>${pc.map(([c,v])=>`<tr><td>${esc(c)}</td><td class="r">${fmt(v)}</td><td class="r">${(v/tot*100).toFixed(1)}%</td></tr>`).join("")}</table>
<h2>Detalle</h2><table><tr><th>Fecha</th><th>Categoría</th><th>Descripción</th><th class="r">Monto</th></tr>${a.map(g=>`<tr><td>${esc(g.fecha)}</td><td>${esc(g.categoria)}</td><td>${esc(g.descripcion)}</td><td class="r">${fmt(g.monto)}</td></tr>`).join("")}<tr><th colspan="3">Total</th><th class="r">${fmt(tot)}</th></tr></table></body></html>`}
const archivo=()=>{const r=rango(per);return per.t==="mes"?mesSel:per.t==="anio"?r.ini.slice(0,4):per.t==="semana"?"semana "+r.ini:"todo"};
$("pdfB").addEventListener("click",()=>{if(!enRango(rango(per)).length){toast("No hay gastos en este mes.");return}
  const w=window.open("","_blank");if(w){w.document.write(estado());w.document.close()}else bajar(`Estado de cuenta ${archivo()}.html`,estado(),"text/html")});
$("csvB").addEventListener("click",()=>{const a=enRango(rango(per));if(!a.length){toast("No hay gastos en este mes.");return}
  bajar(`Gastos ${archivo()}.csv`,"﻿Fecha;Categoria;Descripcion;Monto\n"+a.sort((x,y)=>x.fecha.localeCompare(y.fecha)).map(g=>[g.fecha,g.categoria,'"'+g.descripcion.replace(/"/g,'""')+'"',g.monto.toFixed(2).replace(".",",")].join(";")).join("\n"),"text/csv")});
$("bakB").addEventListener("click",()=>bajar(`Luka respaldo ${hoy()}.json`,JSON.stringify(S),"application/json"));
$("resB").addEventListener("click",()=>$("resF").click());
$("resF").addEventListener("change",async e=>{const f=e.target.files[0];e.target.value="";if(!f)return;
  try{const o=JSON.parse(await f.text());if(!Array.isArray(o.gastos))throw 0;const ids=new Set(S.gastos.map(g=>g.id));let n=0;
    for(const g of o.gastos)if(g&&g.id&&!ids.has(g.id)&&+g.monto>0&&/^\d{4}-\d\d-\d\d$/.test(g.fecha)){S.gastos.push({id:String(g.id),monto:+g.monto,categoria:COL[g.categoria]?g.categoria:"Otros",descripcion:String(g.descripcion||"").slice(0,80),fecha:g.fecha,creado:+g.creado||0});n++}
    Object.assign(S.pres,o.pres||{});guardar();render();toast(`Restaurados ${n} gastos`)}catch(err){toast("Ese archivo no es una copia de Luka.")}});

/* ---------- aviso ---------- */
let tt;function toast(t,undo){$("toastT").textContent=t;$("toastU").style.display=undo?"":"none";$("toastU").onclick=()=>{undo();$("toast").classList.remove("on")};$("toast").classList.add("on");clearTimeout(tt);tt=setTimeout(()=>$("toast").classList.remove("on"),undo?5000:2800)}

/* ---------- menú lateral ---------- */
const drw=$("drw");
function abrirMenu(){drw.classList.add("on");drw.setAttribute("aria-hidden","false");try{history.pushState({luka:"menu"},"")}catch(e){}}
function cerrarMenu(){if(!drw.classList.contains("on"))return;drw.classList.remove("on");drw.setAttribute("aria-hidden","true")}
$("menuB").addEventListener("click",abrirMenu);
$("drwX").addEventListener("click",()=>{if(history.state&&history.state.luka==="menu")history.back();else cerrarMenu()});
drw.addEventListener("click",e=>{if(e.target===drw){if(history.state&&history.state.luka==="menu")history.back();else cerrarMenu()}});
window.addEventListener("popstate",cerrarMenu);
drw.querySelectorAll(".di").forEach(b=>b.addEventListener("click",()=>{if(b.tagName==="BUTTON"&&b.id!=="delAll")setTimeout(cerrarMenu,10)}));
// deslizar a la izquierda para cerrar
let dx0=null;drw.addEventListener("touchstart",e=>{dx0=e.touches[0].clientX},{passive:true});drw.addEventListener("touchend",e=>{if(dx0!==null&&e.changedTouches[0].clientX-dx0<-60)cerrarMenu();dx0=null});

/* ---------- apariencia ---------- */
const FONDOS=[["blanco","Neutro","#fbfdfc","#0e1411"],["menta","Menta","#eaf8f0","#0f1c16"],["crema","Crema","#fdf8ee","#1a1712"],["lila","Lila","#f6f2fd","#16131e"],["celeste","Celeste","#eef6fd","#0f1620"],["rosa","Rosa","#fdf1f4","#1d1317"]];
const mq=matchMedia("(prefers-color-scheme: dark)");
function fotoGuardada(){try{return localStorage.getItem("luka.foto")}catch(e){return null}}
function aplicarApariencia(){const a=S.apariencia||{},t=(a.tema||"auto")==="auto"?(mq.matches?"oscuro":"claro"):a.tema,root=document.documentElement,foto=fotoGuardada();
  let f=a.fondo||"blanco";if(f==="foto"&&!foto)f="blanco";
  root.dataset.tema=t;root.dataset.fondo=f;
  if(foto){root.style.setProperty("--foto",`url(${foto})`)}else root.style.removeProperty("--foto");
  const vis=a.vis||45;root.style.setProperty("--velo",(100-vis)+"%");$("veloR").value=vis;
  const bg=getComputedStyle(root).getPropertyValue("--bg").trim();document.querySelector('meta[name="theme-color"]').setAttribute("content",bg||"#fbfdfc");
  document.querySelectorAll("#optTema button").forEach(b=>b.classList.toggle("on",b.dataset.v===(a.tema||"auto")));
  $("optFondo").innerHTML=FONDOS.map(([k,n,cl,os])=>`<div><button data-f="${k}" class="${k===f?"on":""}" style="background:${t==="oscuro"?os:cl}" aria-label="Fondo ${n}"></button><span>${n}</span></div>`).join("")+
    `<div><button data-f="foto" class="fotoB ${f==="foto"?"on":""}" aria-label="Usar una foto de tu celular" ${foto?`style="background-image:url(${foto})"`:""}>${foto?"":`<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 9"/></svg>`}</button><span>Tu foto</span></div>`;
  $("velo").classList.toggle("on",f==="foto");
  dibujar()}
mq.addEventListener&&mq.addEventListener("change",()=>{if(!S.apariencia||!S.apariencia.tema||S.apariencia.tema==="auto")aplicarApariencia()});
$("ajB").addEventListener("click",()=>{aplicarApariencia();$("ajS").classList.add("on")});
const cerrarAj=()=>$("ajS").classList.remove("on");
$("ajX").addEventListener("click",cerrarAj);$("ajOk").addEventListener("click",cerrarAj);$("ajS").addEventListener("click",e=>{if(e.target.id==="ajS")cerrarAj()});
$("optTema").addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;S.apariencia={...(S.apariencia||{}),tema:b.dataset.v};guardar();aplicarApariencia()});
$("optFondo").addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;
  if(b.dataset.f==="foto"&&!fotoGuardada()){$("fotoF").click();return}
  if(b.dataset.f==="foto"&&S.apariencia&&S.apariencia.fondo==="foto"){$("fotoF").click();return} // tocar otra vez: cambiar foto
  S.apariencia={...(S.apariencia||{}),fondo:b.dataset.f};guardar();aplicarApariencia()});
$("fotoF").addEventListener("change",async e=>{const f=e.target.files[0];e.target.value="";if(!f)return;
  try{const bmp=await createImageBitmap(f),k=Math.min(1,1280/Math.max(bmp.width,bmp.height)),c=document.createElement("canvas");
    c.width=Math.round(bmp.width*k);c.height=Math.round(bmp.height*k);c.getContext("2d").drawImage(bmp,0,0,c.width,c.height);
    let url=c.toDataURL("image/jpeg",.72);if(url.length>1500000)url=c.toDataURL("image/jpeg",.5);
    localStorage.setItem("luka.foto",url);S.apariencia={...(S.apariencia||{}),fondo:"foto"};guardar();aplicarApariencia();toast("Listo, tu foto es el fondo")}
  catch(err){toast("No pude usar esa foto. Prueba con otra.")}});
$("veloR").addEventListener("input",e=>{S.apariencia={...(S.apariencia||{}),vis:+e.target.value};document.documentElement.style.setProperty("--velo",(100-e.target.value)+"%")});
$("veloR").addEventListener("change",()=>guardar());
$("fotoQ").addEventListener("click",()=>{try{localStorage.removeItem("luka.foto")}catch(e){}S.apariencia={...(S.apariencia||{}),fondo:"blanco"};guardar();aplicarApariencia();toast("Foto quitada")});

function render(){burbujas();resumen();lista();if(window.LukaAprende)LukaAprende.render()}
document.querySelectorAll("[data-goto]").forEach(a=>a.addEventListener("click",e=>{e.preventDefault();ver(a.dataset.goto)}));

/* ---------- borrar todo ---------- */
let borrarArm=0;
$("delAll").addEventListener("click",()=>{if(Date.now()-borrarArm>4000){borrarArm=Date.now();toast("Toca otra vez para borrar TODOS tus datos");return}
  borrarArm=0;const ac=S.acepto,ap=S.apariencia;S={gastos:[],chat:[],pres:{},aprende:{},acepto:ac,apariencia:ap};guardar();render();toast("Se borraron tus datos de este celular")});

/* ---------- actualización única: mejores descripciones y categorías nuevas para lo ya registrado ---------- */
if(!S.migr2){try{const NUEVAS=["Mascotas","Hogar","Ropa y cuidado","Regalos","Deudas y pagos"];
  for(let i=0;i<S.chat.length;i++){const m=S.chat[i];if(m.de!=="bot"||!m.ids||!m.ids.length)continue;const yo=S.chat[i-1];if(!yo||yo.de!=="yo"||!yo.t)continue;
    const r=P.interpretar(yo.t,hoy(),{voz:!!yo.voz});if(r.length!==m.ids.length)continue;
    m.ids.forEach((id,k)=>{const g=S.gastos.find(x=>x.id===id);if(!g||Math.abs(g.monto-r[k].monto)>.001)return;g.descripcion=r[k].descripcion;if(NUEVAS.includes(r[k].categoria))g.categoria=r[k].categoria})}
  }catch(e){}S.migr2=1;guardar()}

/* ---------- aprende ---------- */
if(window.LukaAprende)LukaAprende.init({get S(){return S},guardar,fmt,toast,hoy,CATS,ver});

/* ---------- bienvenida y aceptación de términos ---------- */
const VERSION_TERMINOS="1.0";
if(!S.acepto||S.acepto.v!==VERSION_TERMINOS)$("onb").classList.add("on");
$("onbC").addEventListener("change",e=>{$("onbB").disabled=!e.target.checked});
$("onbB").addEventListener("click",()=>{S.acepto={v:VERSION_TERMINOS,fecha:new Date().toISOString()};guardar();$("onb").classList.remove("on")});

aplicarApariencia();render();abajo();

/* ---------- instalar ---------- */
let dip=null;
window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();dip=e;$("inst").style.display="flex"});
$("inst").addEventListener("click",async()=>{if(!dip)return;dip.prompt();await dip.userChoice;dip=null;$("inst").style.display="none"});
if("serviceWorker"in navigator){
  // Si hay una versión nueva de Luka, se activa y la página se recarga sola una vez
  const habia=!!navigator.serviceWorker.controller;let recargado=false;
  navigator.serviceWorker.addEventListener("controllerchange",()=>{if(habia&&!recargado){recargado=true;location.reload()}});
  window.addEventListener("load",()=>navigator.serviceWorker.register("sw.js",{updateViaCache:"none"}).then(r=>{r.update().catch(()=>{});document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible")r.update().catch(()=>{})})}).catch(()=>{}));
}
}
