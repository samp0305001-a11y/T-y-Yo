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
let previewMode = false;

const defaultTexts = {
  mainTitle: "tú & yo",
  eyebrow: "UN PEQUEÑO REGALO PARA TI",
  subtitle: "24 días, 24 pequeñas formas de decirte\\ncuánto me alegra compartir la vida contigo.",
  houseCaption: "Elige una ventanita y descubre lo que guarda para ti.",
  availableLabel: "disponible",
  lockedLabel: "todavía no",
  closingMessage: "He guardado un pedacito de nosotras\\ndetrás de cada ventana.",
  signature: "con todo mi amor ♡",
  footer: "HECHO CON AMOR · DICIEMBRE 2026",
  lockedTitle: "Esta ventanita aún guarda un secreto",
  lockedMessage: "Vuelve pronto, hay algo bonito esperándote. ♡",
  genericTitle: "Una sorpresa para ti",
  signoff: "tú & yo ♡"
};
let calendarTexts = {...defaultTexts};

function dayAvailable(day){ return day <= Math.min(24, Math.max(0,todayDay)); }

function applyCalendarTexts(){
  const set=(id,value)=>{const el=$(id);if(el)el.textContent=value;};
  set("mainTitle",calendarTexts.mainTitle);
  set("introEyebrow",calendarTexts.eyebrow);
  set("introSubtitle",calendarTexts.subtitle);
  set("houseCaption",calendarTexts.houseCaption);
  set("availableText",calendarTexts.availableLabel);
  set("lockedText",calendarTexts.lockedLabel);
  set("closingMessage",calendarTexts.closingMessage);
  set("closingSignature",calendarTexts.signature);
  set("pageFooter",calendarTexts.footer);
  set("modalSignoff",calendarTexts.signoff);
  const ids=["mainTitle","eyebrow","subtitle","houseCaption","availableLabel","lockedLabel","closingMessage","signature","footer","lockedTitle","lockedMessage","genericTitle","signoff"];
  ids.forEach(key=>{const el=$("text_"+key);if(el)el.value=calendarTexts[key]||"";});
}
function typeIcon(type){ return ({letter:"✉",photo:"♡",song:"♫",video:"▶",gift:"✧",link:"↗"})[type] || "♡"; }
function escapeHTML(s=""){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function safeURL(value){try{const u=new URL(value);return ["http:","https:"].includes(u.protocol)?u.href:"";}catch{return "";}}

function renderGrid(){
  grid.innerHTML="";
  for(let d=1;d<=24;d++){
    const item=surprises[d];
    const ready=!!(item && item.published);
    const available=dayAvailable(d) || previewMode;
    const btn=document.createElement("button");
    btn.className="day-window"+(ready&&available?" opened":"")+(d===todayDay?" today":"")+(!ready?" empty":"")+(previewMode?" preview-unlocked":"");
    btn.type="button"; btn.disabled=!available;
    btn.setAttribute("aria-label",`Día ${d}${available?"":" bloqueado"}`);
    btn.innerHTML=`<span class="number">${String(d).padStart(2,"0")}</span><span class="mini-icon">${available?(ready?typeIcon(item.type):"♡"):"·"}</span>`;
    btn.addEventListener("click",()=>openSurprise(d,previewMode));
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
function openSurprise(day, preview=false, draft=null){
  const item=draft || surprises[day];
  if(!preview && !dayAvailable(day))return;
  if(!item || (!item.published && !preview)){
    $("surpriseDay").textContent=`DÍA ${String(day).padStart(2,"0")}`;
    $("surpriseTitle").textContent=calendarTexts.lockedTitle;
    $("surpriseBody").innerHTML=`<p>${escapeHTML(calendarTexts.lockedMessage).replace(/\n/g,"<br>")}</p>`;
  }else{
    $("surpriseDay").textContent=`DÍA ${String(day).padStart(2,"0")}`;
    $("surpriseTitle").textContent=item.title||calendarTexts.genericTitle;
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
$("previewCalendarBtn").addEventListener("click",()=>{
  if(!session){$("saveStatus").textContent="Inicia sesión para usar la vista previa completa.";return;}
  previewMode=true;
  $("previewBanner").hidden=false;
  hideModal("adminModal");
  renderGrid();
  window.scrollTo({top:0,behavior:"smooth"});
});
$("previewExitBtn").addEventListener("click",()=>{
  previewMode=false;
  $("previewBanner").hidden=true;
  renderGrid();
});
$("loginBtn").addEventListener("click",login);
$("logoutBtn").addEventListener("click",logout);
$("saveBtn").addEventListener("click",saveSurprise);
$("previewBtn").addEventListener("click",()=>{
  const day=Number(daySelect.value);
  const draft={day,title:$("editTitle").value.trim(),type:$("editType").value,content:$("editContent").value.trim(),published:true};
  if(!draft.title || !draft.content){$("saveStatus").textContent="Escribe un título y contenido para previsualizar.";return;}
  openSurprise(day,true,draft);
});

$("saveTextsBtn").addEventListener("click",saveCalendarTexts);

async function saveCalendarTexts(){
  const keys=Object.keys(defaultTexts);
  const updated={};
  keys.forEach(key=>{const field=$("text_"+key);updated[key]=field?field.value:defaultTexts[key];});
  $("textsStatus").textContent="";
  if(!hasCloud || !session){$("textsStatus").textContent="Necesitas iniciar sesión con Supabase para guardar los textos compartidos.";return;}
  const {error}=await sb.from("calendar_settings").upsert({id:1,settings:updated},{onConflict:"id"});
  if(error){$("textsStatus").textContent="No se pudieron guardar los textos: "+error.message;return;}
  calendarTexts={...defaultTexts,...updated};
  applyCalendarTexts();
  $("textsStatus").textContent="¡Textos guardados! Ya se verán así para quien visite el calendario. ♡";
}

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
  daySelect.value="1";loadEditor(1);applyCalendarTexts();
}
async function logout(){
  if(sb) await sb.auth.signOut();
  session=null;previewMode=false;$("previewBanner").hidden=true;renderGrid();$("adminEditor").hidden=true;$("adminLogin").hidden=false;$("adminPassword").value="";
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
    const {data:settingsData}=await sb.from("calendar_settings").select("settings").eq("id",1).maybeSingle();
    if(settingsData?.settings)calendarTexts={...defaultTexts,...settingsData.settings};
    applyCalendarTexts();
    const {data,error}=await sb.from("surprises").select("day,title,type,content,published");
    if(!error&&data)data.forEach(x=>surprises[x.day]=x);
    const {data:auth}=await sb.auth.getSession();
    if(auth?.session){session=auth.session;showEditor(auth.session.user.email);}
  }else{
    try{surprises=JSON.parse(localStorage.getItem(demoKey)||"{}");}catch{surprises={};}
  }
  applyCalendarTexts();
  renderGrid();
}
populateDaySelect();
loadData();
})();
