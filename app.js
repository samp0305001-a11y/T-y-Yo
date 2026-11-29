(() => {
const cfg = window.TU_Y_YO_CONFIG || {};
const hasCloud = Boolean(cfg.supabaseUrl && cfg.supabaseAnonKey && window.supabase);
const sb = hasCloud ? window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey) : null;
const $ = id => document.getElementById(id);
const grid = $("calendarGrid");
const daySelect = $("editDay");
const today = new Date();
const year = Number(cfg.calendarYear || 2026);
const localToday = new Date(today.getFullYear(), today.getMonth(), today.getDate());
const isCalendarYear = today.getFullYear() === year;
const todayDay = isCalendarYear && today.getMonth() === 11 ? today.getDate() : (today.getFullYear() > year ? 24 : 0);
$("todayLabel").textContent = `DICIEMBRE · ${year}`;
const demoKey = "tuyyo-demo-surprises-v1";
let surprises = {};
let session = null;

function dayAvailable(day){ return day <= Math.min(24, Math.max(0,todayDay)); }
function typeIcon(type){ return ({letter:"✉",photo:"♡",song:"♫",video:"▶",gift:"✧",link:"↗"})[type] || "♡"; }
function escapeHTML(s=""){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function safeURL(value){try{const u=new URL(value);return ["http:","https:"].includes(u.protocol)?u.href:"";}catch{return "";}}

function renderGrid(){
  grid.innerHTML="";
  for(let d=1;d<=24;d++){
    const item=surprises[d];
    const ready=!!(item && item.published);
    const available=dayAvailable(d);
    const btn=document.createElement("button");
    btn.className="day-window"+(ready&&available?" opened":"")+(d===todayDay?" today":"")+(!ready?" empty":"");
    btn.type="button"; btn.disabled=!available;
    btn.setAttribute("aria-label",`Día ${d}${available?"":" bloqueado"}`);
    btn.innerHTML=`<span class="number">${String(d).padStart(2,"0")}</span><span class="mini-icon">${available?(ready?typeIcon(item.type):"♡"):"·"}</span>`;
    btn.addEventListener("click",()=>openSurprise(d));
    grid.appendChild(btn);
  }
}
function contentHTML(item){
  const content=item.content||"";
  if(item.type==="photo"){
    const url=safeURL(content);
    return url?`<img src="${url}" alt="Un recuerdo nuestro">`:"<p>Aquí irá una fotografía especial ♡</p>";
  }
  if(item.type==="video"){
    const url=safeURL(content);
    if(!url)return "<p>Pronto habrá un video especial ♡</p>";
    const yt=url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([\w-]+)/);
    return yt?`<iframe src="https://www.youtube-nocookie.com/embed/${yt[1]}" allowfullscreen title="Video especial"></iframe>`:`<a href="${url}" target="_blank" rel="noopener">Ver nuestro video ↗</a>`;
  }
  if(item.type==="song"||item.type==="link"){
    const url=safeURL(content);
    return url?`<a href="${url}" target="_blank" rel="noopener">${item.type==="song"?"Escuchar nuestra canción ♫":"Abrir sorpresa ↗"}</a>`:escapeHTML(content);
  }
  return escapeHTML(content).replace(/\n/g,"<br>");
}
function openSurprise(day, preview=false){
  const item=surprises[day];
  if(!preview && !dayAvailable(day))return;
  if(!item || !item.published){
    $("surpriseDay").textContent=`DÍA ${String(day).padStart(2,"0")}`;
    $("surpriseTitle").textContent="Esta ventanita aún guarda un secreto";
    $("surpriseBody").innerHTML="<p>Vuelve pronto, hay algo bonito esperándote. ♡</p>";
  }else{
    $("surpriseDay").textContent=`DÍA ${String(day).padStart(2,"0")}`;
    $("surpriseTitle").textContent=item.title||"Una sorpresa para ti";
    $("surpriseBody").innerHTML=contentHTML(item);
  }
  showModal("surpriseModal");
}
function showModal(id){$(id).classList.add("show");$(id).setAttribute("aria-hidden","false");}
function hideModal(id){$(id).classList.remove("show");$(id).setAttribute("aria-hidden","true");}
document.querySelectorAll("[data-close]").forEach(b=>b.addEventListener("click",()=>hideModal(b.dataset.close)));
document.querySelectorAll(".modal-backdrop").forEach(m=>m.addEventListener("click",e=>{if(e.target===m)hideModal(m.id)}));
document.addEventListener("keydown",e=>{if(e.key==="Escape")document.querySelectorAll(".modal-backdrop.show").forEach(m=>hideModal(m.id));});

function populateDaySelect(){
  daySelect.innerHTML="";
  for(let d=1;d<=24;d++){const o=document.createElement("option");o.value=d;o.textContent=`Día ${String(d).padStart(2,"0")} · ${d} de diciembre`;daySelect.appendChild(o);}
}
function loadEditor(day){
  const item=surprises[day]||{};
  $("editTitle").value=item.title||"";
  $("editType").value=item.type||"letter";
  $("editContent").value=item.content||"";
  $("editPublished").checked=!!item.published;
}
daySelect.addEventListener("change",()=>loadEditor(Number(daySelect.value)));
$("editType").addEventListener("change",()=>{
  const t=$("editType").value;
  $("contentLabel").firstChild.textContent= t==="photo"?"URL pública de la fotografía":t==="video"?"Enlace de YouTube o video":t==="song"?"Enlace de Spotify o canción":t==="link"?"Enlace especial":"Texto o enlace";
  $("editContent").placeholder=t==="letter"||t==="gift"?"Escribe aquí algo para ella...":"Pega aquí un enlace https://...";
});
$("adminOpen").addEventListener("click",()=>{showModal("adminModal");});
$("loginBtn").addEventListener("click",login);
$("logoutBtn").addEventListener("click",logout);
$("saveBtn").addEventListener("click",saveSurprise);
$("previewBtn").addEventListener("click",()=>openSurprise(Number(daySelect.value),true));

async function login(){
  const email=$("adminEmail").value.trim(), password=$("adminPassword").value;
  $("loginStatus").textContent="";
  if(!sb){$("loginStatus").textContent="Primero conecta Supabase siguiendo LEEME.md. El modo demostración no tiene acceso privado.";return;}
  const {data,error}=await sb.auth.signInWithPassword({email,password});
  if(error){$("loginStatus").textContent="No se pudo iniciar sesión. Revisa tu correo y contraseña.";return;}
  session=data.session; showEditor(email);
}
function showEditor(email){
  $("adminLogin").hidden=true;$("adminEditor").hidden=false;$("adminUserLabel").textContent=email||"Sesión privada";
  daySelect.value="1";loadEditor(1);
}
async function logout(){
  if(sb) await sb.auth.signOut();
  session=null;$("adminEditor").hidden=true;$("adminLogin").hidden=false;$("adminPassword").value="";
}
async function saveSurprise(){
  const day=Number(daySelect.value);
  const item={day,title:$("editTitle").value.trim(),type:$("editType").value,content:$("editContent").value.trim(),published:$("editPublished").checked};
  $("saveStatus").textContent="";
  if(!item.title||!item.content){$("saveStatus").textContent="Añade un título y el contenido antes de guardar.";return;}
  if(hasCloud){
    if(!session){$("saveStatus").textContent="Tu sesión ha caducado. Vuelve a iniciar sesión.";return;}
    const {error}=await sb.from("surprises").upsert(item,{onConflict:"day"});
    if(error){$("saveStatus").textContent="No se pudo guardar: "+error.message;return;}
  }else{
    surprises[day]=item;localStorage.setItem(demoKey,JSON.stringify(surprises));
  }
  surprises[day]=item;renderGrid();$("saveStatus").textContent=hasCloud?"Guardado. Ya se refleja en el calendario compartido ♡":"Guardado en este navegador (modo demostración).";
}
async function loadData(){
  if(hasCloud){
    const {data,error}=await sb.from("surprises").select("day,title,type,content,published");
    if(!error&&data)data.forEach(x=>surprises[x.day]=x);
    const {data:auth}=await sb.auth.getSession();
    if(auth?.session){session=auth.session;showEditor(auth.session.user.email);}
  }else{
    try{surprises=JSON.parse(localStorage.getItem(demoKey)||"{}");}catch{surprises={};}
  }
  renderGrid();
}
populateDaySelect();
loadData();
})();