const gcaiTextOriginals=new WeakMap();
const gcaiTextOutputs=new WeakMap();

function getActiveSiteLanguage(){
 return SITE_LANGUAGES.includes(activeSiteLanguage)?activeSiteLanguage:"en";
}
function translateSiteString(value){
 const lang=getActiveSiteLanguage();
 const dictionary=lang==="ar"?SITE_TRANSLATIONS:(SITE_TRANSLATIONS_EXTRA[lang]||{});
 if(Object.prototype.hasOwnProperty.call(dictionary,value))return dictionary[value];
 let m=value.match(/^Showing (\d+)–(\d+) of (\d+) matching opportunities$/);
 if(m){const t={ar:"عرض "+m[1]+"–"+m[2]+" من "+m[3]+" فرصة مطابقة",de:m[1]+"–"+m[2]+" von "+m[3]+" passenden Stellen werden angezeigt",fr:"Affichage de "+m[1]+" à "+m[2]+" sur "+m[3]+" offres correspondantes",es:"Mostrando "+m[1]+"–"+m[2]+" de "+m[3]+" oportunidades coincidentes",ja:m[3]+"件中"+m[1]+"～"+m[2]+"件の求人を表示"};return t[lang]||value;}
 m=value.match(/^Page (\d+) of (\d+)$/);
 if(m){const t={ar:"الصفحة "+m[1]+" من "+m[2],de:"Seite "+m[1]+" von "+m[2],fr:"Page "+m[1]+" sur "+m[2],es:"Página "+m[1]+" de "+m[2],ja:m[2]+"ページ中"+m[1]+"ページ目"};return t[lang]||value;}
 m=value.match(/^Found (\\d+) available opportunities\\. Free opportunities remaining: (.+)\\.$/);
 if(m){const t={ar:"تم العثور على "+m[1]+" فرصة متاحة. الفرص المجانية المتبقية: "+m[2]+".",de:m[1]+" verfügbare Stellen gefunden. Verbleibende kostenlose Stellen: "+m[2]+".",fr:m[1]+" offres disponibles trouvées. Offres gratuites restantes : "+m[2]+".",es:"Se encontraron "+m[1]+" oportunidades disponibles. Oportunidades gratuitas restantes: "+m[2]+".",ja:m[1]+"件の求人が見つかりました。残りの無料求人："+m[2]+"。"};return t[lang]||value;}
 m=value.match(/^Found (\\d+) matching opportunities\\. Limited visitor preview is active\\. Register or sign in to unlock full details and original application links\\.$/);
 if(m){const t={ar:"تم العثور على "+m[1]+" فرصة مطابقة. أنت تستخدم معاينة الزائر المحدودة. سجّل حسابًا أو سجّل الدخول لعرض التفاصيل الكاملة وروابط التقديم الأصلية.",de:m[1]+" passende Stellen gefunden. Die eingeschränkte Besuchervorschau ist aktiv. Registrieren oder anmelden, um vollständige Details und Original-Bewerbungslinks freizuschalten.",fr:m[1]+" offres correspondantes trouvées. L’aperçu visiteur limité est actif. Inscrivez-vous ou connectez-vous pour afficher tous les détails et les liens de candidature d’origine.",es:"Se encontraron "+m[1]+" oportunidades coincidentes. La vista previa limitada para visitantes está activa. Regístrate o inicia sesión para ver todos los detalles y enlaces originales de solicitud.",ja:m[1]+"件の求人が見つかりました。ゲスト向けの限定プレビュー中です。登録またはログインすると詳細と元の応募リンクを確認できます。"};return t[lang]||value;}
 const prefixes={
  ar:{"Search error: ":"خطأ في البحث: ","AI generation failed: ":"فشل إنشاء المحتوى بالذكاء الاصطناعي: ","Could not load saved jobs: ":"تعذر تحميل الوظائف المحفوظة: ","Could not save job: ":"تعذر حفظ الوظيفة: ","CV extraction failed: ":"فشل استخراج السيرة الذاتية: ","Could not load applications: ":"تعذر تحميل طلبات التوظيف: ","Could not load AI history: ":"تعذر تحميل سجل الذكاء الاصطناعي: "},
  de:{"Search error: ":"Suchfehler: ","AI generation failed: ":"KI-Erstellung fehlgeschlagen: ","Could not load saved jobs: ":"Gespeicherte Stellen konnten nicht geladen werden: ","Could not save job: ":"Stelle konnte nicht gespeichert werden: ","CV extraction failed: ":"Lebenslauf-Extraktion fehlgeschlagen: ","Could not load applications: ":"Bewerbungen konnten nicht geladen werden: ","Could not load AI history: ":"KI-Verlauf konnte nicht geladen werden: "},
  fr:{"Search error: ":"Erreur de recherche : ","AI generation failed: ":"Échec de la génération IA : ","Could not load saved jobs: ":"Impossible de charger les offres enregistrées : ","Could not save job: ":"Impossible d'enregistrer l'offre : ","CV extraction failed: ":"Échec de l'extraction du CV : ","Could not load applications: ":"Impossible de charger les candidatures : ","Could not load AI history: ":"Impossible de charger l'historique IA : "},
  es:{"Search error: ":"Error de búsqueda: ","AI generation failed: ":"Error al generar con IA: ","Could not load saved jobs: ":"No se pudieron cargar los empleos guardados: ","Could not save job: ":"No se pudo guardar el empleo: ","CV extraction failed: ":"Error al extraer el CV: ","Could not load applications: ":"No se pudieron cargar las solicitudes: ","Could not load AI history: ":"No se pudo cargar el historial de IA: "},
  ja:{"Search error: ":"検索エラー：","AI generation failed: ":"AI生成に失敗しました：","Could not load saved jobs: ":"保存した求人を読み込めませんでした：","Could not save job: ":"求人を保存できませんでした：","CV extraction failed: ":"履歴書の抽出に失敗しました：","Could not load applications: ":"応募情報を読み込めませんでした：","Could not load AI history: ":"AI履歴を読み込めませんでした："}
 };
 for(const [prefix,translated] of Object.entries(prefixes[lang]||{}))if(value.startsWith(prefix))return translated+value.slice(prefix.length);
 return value;
}
function gcaiEnglishSource(value){
 const dictionaries=[SITE_TRANSLATIONS,...Object.values(SITE_TRANSLATIONS_EXTRA||{})];
 for(const dictionary of dictionaries){
  for(const [english,translated] of Object.entries(dictionary||{}))if(translated===value)return english;
 }
 return value;
}
function translateWebsiteText(root=document){
 if(!root)return;
 const lang=getActiveSiteLanguage();
 const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT),nodes=[];
 if(root.nodeType===Node.TEXT_NODE)nodes.push(root);
 else while(walker.nextNode())nodes.push(walker.currentNode);
 for(const node of nodes){
  const parent=node.parentElement;
  if(!parent||/^(SCRIPT|STYLE|NOSCRIPT|TEXTAREA)$/.test(parent.tagName)||parent.isContentEditable||parent.closest("[data-no-translate]"))continue;
  const current=node.nodeValue;
  let original=gcaiTextOriginals.get(node);
  const last=gcaiTextOutputs.get(node);
  if(original===undefined||current!==last)original=gcaiEnglishSource(current);
  gcaiTextOriginals.set(node,original);
  const trimmed=original.trim();
  if(!trimmed)continue;
  const translated=lang==="en"?trimmed:translateSiteString(trimmed);
  const output=original.replace(trimmed,translated);
  gcaiTextOutputs.set(node,output);
  if(current!==output)node.nodeValue=output;
 }
 const base=root.nodeType===Node.TEXT_NODE?root.parentElement:root;
 const selector="input,textarea,button,a,label,select,[aria-label],[title],[alt]";
 const elements=base.nodeType===Node.DOCUMENT_NODE?[...document.querySelectorAll(selector)]:[...(base.matches&&base.matches(selector)?[base]:[]),...(base.querySelectorAll?[...base.querySelectorAll(selector)]:[])];
 for(const el of elements){
  const attrs=["placeholder","title","aria-label","alt"];
  if(el.matches('input[type="button"],input[type="submit"],input[type="reset"]'))attrs.push("value");
  for(const attr of attrs){
   if(!el.hasAttribute(attr))continue;
   const attrKey=attr.replace(/-([a-z])/g,(_,letter)=>letter.toUpperCase());const originalKey="gcaiOriginal"+attrKey,translatedKey="gcaiTranslated"+attrKey,current=el.getAttribute(attr);
   if(!(originalKey in el.dataset)||current!==el.dataset[translatedKey])el.dataset[originalKey]=gcaiEnglishSource(current);
   const original=el.dataset[originalKey];
   const translated=lang==="en"?original:translateSiteString(original);
   if(current!==translated)el.setAttribute(attr,translated);
   el.dataset[translatedKey]=translated;
  }
 }
 document.documentElement.lang=lang;
 document.documentElement.dir=lang==="ar"?"rtl":"ltr";
 const titles={en:"Your Career. Your World.",ar:"مسيرتك المهنية. عالمك..",de:"Deine Karriere. Deine globale Chance.",fr:"Votre carrière. Vos opportunités dans le monde.",es:"Tu carrera. Tu oportunidad global.",ja:"あなたのキャリア。世界へのチャンス."};
 document.title="Global Career AI | "+(titles[lang]||titles.en);
 const meta=document.querySelector('meta[name="description"]');
 if(meta){const descriptions={en:"Discover global jobs, build your CV and track applications.",ar:"اكتشف الوظائف العالمية وأنشئ سيرتك الذاتية وتابع طلبات التوظيف.",de:"Entdecke globale Jobs, erstelle deinen Lebenslauf und verfolge Bewerbungen.",fr:"Découvrez des emplois dans le monde, créez votre CV et suivez vos candidatures.",es:"Descubre empleos globales, crea tu CV y sigue tus solicitudes.",ja:"世界の求人を探し、履歴書を作成し、応募状況を管理しましょう。"};meta.content="Global Career AI — "+(descriptions[lang]||descriptions.en);}
}
function readSavedSiteLanguage(){
 try{const saved=localStorage.getItem("gcai_site_language");if(saved&&SITE_LANGUAGES.includes(saved))return saved;}catch(error){}
 try{const match=document.cookie.match(/(?:^|; )gcai_site_language=([^;]+)/);const saved=match?decodeURIComponent(match[1]):"";if(saved&&SITE_LANGUAGES.includes(saved))return saved;}catch(error){}
 return "";
}
function getInitialSiteLanguage(){
 const saved=readSavedSiteLanguage();
 return saved||"en";
}
function persistSiteLanguage(language){
 try{localStorage.setItem("gcai_site_language",language);}catch(error){}
 try{document.cookie="gcai_site_language="+encodeURIComponent(language)+"; Max-Age=31536000; Path=/; SameSite=Lax";}catch(error){}
}
function applySiteLanguage(language){
 activeSiteLanguage=SITE_LANGUAGES.includes(language)?language:"en";
 persistSiteLanguage(activeSiteLanguage);
 const selector=document.getElementById("siteLanguage");
 if(selector&&selector.value!==activeSiteLanguage)selector.value=activeSiteLanguage;
 const shortCode=document.getElementById("siteLanguageShort");
 if(shortCode)shortCode.textContent=({en:"EN",ar:"AR",de:"DE",fr:"FR",es:"ES",ja:"JA"})[activeSiteLanguage]||"EN";
 translateWebsiteText(document);
}
window.applySiteLanguage=applySiteLanguage;
function toggleLanguagePicker(){
 const wrap=document.getElementById("siteLanguagePicker"),selector=document.getElementById("siteLanguage"),trigger=document.getElementById("siteLanguageShort");
 if(!wrap||!selector||!trigger)return;
 const open=!wrap.classList.contains("open");
 wrap.classList.toggle("open",open);trigger.setAttribute("aria-expanded",String(open));
 if(open){selector.focus();try{if(selector.showPicker)selector.showPicker();else selector.click();}catch(error){selector.click();}}
}
function closeLanguagePicker(){
 const wrap=document.getElementById("siteLanguagePicker"),trigger=document.getElementById("siteLanguageShort");
 if(wrap)wrap.classList.remove("open");if(trigger)trigger.setAttribute("aria-expanded","false");
}
function initSiteLanguage(){
 const selector=document.getElementById("siteLanguage");
 if(!selector)return;
 activeSiteLanguage=getInitialSiteLanguage();
 selector.value=activeSiteLanguage;
 window.applySiteLanguage(activeSiteLanguage);
 if(!selector.dataset.gcaiLanguageBound){
  selector.addEventListener("change",()=>{
   window.applySiteLanguage(selector.value);
   closeLanguagePicker();
  });
  selector.dataset.gcaiLanguageBound="1";
 }
 if(!window.__gcaiLanguageDismissBound){
  document.addEventListener("click",event=>{
   const picker=document.getElementById("siteLanguagePicker");
   if(picker&&!picker.contains(event.target))closeLanguagePicker();
  });
  document.addEventListener("keydown",event=>{
   if(event.key==="Escape")closeLanguagePicker();
  });
  window.__gcaiLanguageDismissBound=true;
 }
 if(!window.__gcaiLanguageObserver){
  window.__gcaiLanguageObserver=new MutationObserver(records=>{
   for(const record of records){
    if(record.type==="childList"){
     for(const node of record.addedNodes)if(node.nodeType===Node.ELEMENT_NODE||node.nodeType===Node.TEXT_NODE)translateWebsiteText(node);
    }else if(record.type==="characterData"){
     translateWebsiteText(record.target);
    }else if(record.type==="attributes"){
     if(record.attributeName!=="dir"&&record.attributeName!=="lang")translateWebsiteText(record.target);
    }
   }
  });
  window.__gcaiLanguageObserver.observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:["placeholder","title","aria-label","alt","value"]});
 }
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",initSiteLanguage,{once:true});else initSiteLanguage();
