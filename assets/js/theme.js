/* Persistent theme and one-service-per-tab navigation */
(function(){
 function setTheme(theme){
  const chosen=theme==="light"?"light":"dark";
  document.documentElement.dataset.theme=chosen;
  try{localStorage.setItem("gcai-theme",chosen)}catch(_){}
  const b=document.getElementById("themeToggle");
  if(b){b.textContent=chosen==="dark"?"☀️ Light":"🌙 Dark";b.setAttribute("aria-label",chosen==="dark"?"Switch to light mode":"Switch to dark mode");b.title=chosen==="dark"?"Switch to light mode":"Switch to dark mode";}
 }
 function initTheme(){
  let saved="dark";try{saved=localStorage.getItem("gcai-theme")||"dark"}catch(_){}
  setTheme(saved);
  const b=document.getElementById("themeToggle");if(b)b.addEventListener("click",()=>setTheme(document.documentElement.dataset.theme==="dark"?"light":"dark"));
 }
 function initTabs(){
  const main=document.querySelector("main");if(!main)return;
  const accountSection=main.querySelector(":scope > section#account");
  const drawerPanel=document.querySelector(".account-drawer-panel");
  if(accountSection&&drawerPanel)drawerPanel.appendChild(accountSection);
  const views=[...document.querySelectorAll("main > section[id],body > section[id]")].filter(el=>el.id!=="account");
  const ids=new Set(views.map(el=>el.id).filter(Boolean));
  function show(id,updateHash){
   if(!ids.has(id))return false;
   views.forEach(el=>el.classList.toggle("tab-active",el.id===id));
   document.querySelectorAll("header nav a[href^='#']").forEach(a=>{
    const active=a.getAttribute("href")==="#"+id;
    if(active)a.setAttribute("aria-current","page");else a.removeAttribute("aria-current");
   });
   const active=views.find(el=>el.id===id);
   if(active){
    const toggle=active.querySelector(":scope > .service-header .service-toggle");
    if(toggle&&toggle.getAttribute("aria-expanded")==="false")toggle.click();
   }
   if(updateHash&&location.hash!=="#"+id)history.replaceState(null,"","#"+id);
   window.scrollTo({top:0,behavior:"instant"});
   return true;
  }
  const initial=ids.has(location.hash.slice(1))?location.hash.slice(1):"home";
  show(initial,false);
  document.querySelectorAll("header nav a[href^='#'],.hero a[href^='#']").forEach(a=>a.addEventListener("click",function(e){
   const id=this.getAttribute("href").slice(1);
   const target=document.getElementById(id);
   if(target&&target.classList.contains("requires-auth")&&!currentUser){
    e.preventDefault();
    const message=document.getElementById("authMessage");
    if(message)message.textContent="Please sign in or create an account to use this section.";
    if(typeof window.toggleAccountDrawer==="function")window.toggleAccountDrawer();
    return;
   }
   if(show(id,true)){e.preventDefault();}
  }));
  window.addEventListener("popstate",()=>show(location.hash.slice(1)||"home",false));
  window.showCareerTab=show;
 }
 if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",()=>{initTheme();initTabs()},{once:true});
 else{initTheme();initTabs()}
})();
/* Critical UI bootstrap: section controls must not depend on Supabase or other service scripts. */
(function(){
 function initGlobalCareerSectionControls(){
  document.querySelectorAll("main > section.panel,body > section.panel").forEach(function(panel){
   if(panel.dataset.collapsibleReady==="1")return;
   var heading=panel.firstElementChild;
   var header=document.createElement("div");
   header.className="service-header";
   panel.insertBefore(header,heading);
   if(heading && heading.classList.contains("section-head")){
    header.appendChild(heading);
   }else if(heading && heading.tagName==="H2"){
    header.appendChild(heading);
    var subtitle=header.nextElementSibling;
    if(subtitle && subtitle.tagName==="P" && subtitle.classList.contains("muted"))header.appendChild(subtitle);
   }else if(heading){header.appendChild(heading);}
   var content=document.createElement("div");
   content.className="service-content";
   while(header.nextSibling)content.appendChild(header.nextSibling);
   panel.appendChild(content);
   var toggle=document.createElement("button");
   toggle.type="button";
   toggle.className="service-toggle";
   toggle.textContent="+";
   toggle.setAttribute("aria-expanded","false");
   toggle.setAttribute("aria-label","Expand section");
   toggle.title="Expand / collapse";
   content.hidden=true;
   panel.classList.add("is-collapsed","service-panel");
   toggle.addEventListener("click",function(){
    var expanded=toggle.getAttribute("aria-expanded")==="true";
    toggle.setAttribute("aria-expanded",expanded?"false":"true");
    toggle.textContent=expanded?"+":"−";
    toggle.setAttribute("aria-label",expanded?"Expand section":"Collapse section");
    content.hidden=expanded;
    panel.classList.toggle("is-collapsed",expanded);
   });
   header.appendChild(toggle);
   panel.dataset.collapsibleReady="1";
  });
  var activePanel=document.querySelector("main > section.tab-active,body > section.tab-active");
  if(activePanel){var activeToggle=activePanel.querySelector(":scope > .service-header .service-toggle");if(activeToggle&&activeToggle.getAttribute("aria-expanded")==="false")activeToggle.click();}
 }
 if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",initGlobalCareerSectionControls,{once:true});
 else initGlobalCareerSectionControls();
})();
