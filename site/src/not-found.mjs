const messages={en:{notFound:'Page not found',notFoundDesc:'This address does not match a published page.',homeLabel:'Home',projects:'Projects',interfaceLanguage:'Interface language',theme:'Change theme'},tr:{notFound:'Sayfa bulunamadı',notFoundDesc:'Bu adreste yayımlanmış bir sayfa yok.',homeLabel:'Ana sayfa',projects:'Projeler',interfaceLanguage:'Arayüz dili',theme:'Temayı değiştir'},de:{notFound:'Seite nicht gefunden',notFoundDesc:'Unter dieser Adresse ist keine Seite veröffentlicht.',homeLabel:'Startseite',projects:'Projekte',interfaceLanguage:'Oberflächensprache',theme:'Design wechseln'}};
const read=key=>{try{return localStorage.getItem(key);}catch{return null;}};
const save=(key,value)=>{try{localStorage.setItem(key,value);}catch{}};
let locale=Object.hasOwn(messages,read('nexus-lang'))?read('nexus-lang'):'en';
let theme=read('nexus-theme')==='parchment'?'parchment':'obsidian';
function apply(){document.documentElement.lang=locale;document.documentElement.dataset.theme=theme;document.getElementById('lang').value=locale;document.querySelectorAll('[data-i]').forEach(el=>{el.textContent=messages[locale][el.dataset.i];});}
document.getElementById('lang').addEventListener('change',event=>{locale=event.target.value;save('nexus-lang',locale);apply();});
document.getElementById('theme').addEventListener('click',()=>{theme=theme==='obsidian'?'parchment':'obsidian';save('nexus-theme',theme);apply();});
apply();
