(() => {
const button=document.getElementById('installAppButton');if(!button)return;let installPrompt=null;
const standalone=()=>window.matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;if(standalone())button.hidden=true;
window.addEventListener('beforeinstallprompt',event=>{event.preventDefault();installPrompt=event;button.hidden=false;});
window.addEventListener('appinstalled',()=>{installPrompt=null;button.hidden=true;});
button.addEventListener('click',async()=>{if(standalone()){button.hidden=true;return;}if(installPrompt){installPrompt.prompt();try{await installPrompt.userChoice;}catch(_){}installPrompt=null;return;}
const ua=navigator.userAgent||'';const apple=/iPhone|iPad|iPod/i.test(ua)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
alert(apple?'Install Global Career AI on iPhone/iPad:\n1. Open this page in Safari.\n2. Tap Share.\n3. Choose “Add to Home Screen”.\n4. Enable “Open as Web App” if shown, then tap Add.':'To install Global Career AI, open your browser menu and choose “Install app” or “Add to Home screen”.');});
if('serviceWorker'in navigator&&location.protocol==='https:')window.addEventListener('load',()=>navigator.serviceWorker.register('/sw.js').catch(e=>console.warn('PWA service worker registration failed:',e)));
})();
