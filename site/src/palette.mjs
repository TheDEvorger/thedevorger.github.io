export function commandPalette({translate:t,repositories,onProject,onTheme,onLocale,locale}) {
  const $=id=>document.getElementById(id);
  const dialog=$('command-dialog'), input=$('command-search'), results=$('command-results');
  let origin=null,restore=true;
  const sections=[['home','homeLabel'],['featured','featuredTitle'],['projects','projects'],['engineering','engineering'],['technology','atlasTitle'],['downloads','forgeTitle'],['activity','activityTitle'],['roadmap','roadmapTitle'],['about','about'],['codex','codexTitle'],['contact','contact']];
  function render() {
    const q=input.value.trim().toLocaleLowerCase(locale());
    const commands=[...sections.map(([id,label])=>({label:t(label),navigate:true,run:()=>{location.hash=id; const target=$(id);target.tabIndex=-1;target.focus({preventScroll:true});}})),
      {label:t('theme'),run:onTheme},...['en','tr','de'].map(code=>({label:t('interfaceLanguage')+': '+code.toUpperCase(),run:()=>onLocale(code)})),
      ...repositories().map(repo=>({label:repo.name,navigate:true,run:()=>onProject(repo)}))]
      .filter(item=>item.label.toLocaleLowerCase(locale()).includes(q)).slice(0,30);
    results.replaceChildren(...commands.map(command=>{
      const li=document.createElement('li'), button=document.createElement('button');button.type='button';button.textContent=command.label;
      button.addEventListener('click',()=>{restore=!command.navigate;dialog.close(); command.run();});li.append(button);return li;
    }));
    $('command-empty').hidden=commands.length>0;
    $('command-count').textContent=`${t('commandMatches')}: ${commands.length.toLocaleString(locale())}`;
  }
  function open(){if(document.querySelector('dialog[open]'))return;restore=true;origin=document.activeElement;input.value='';render();dialog.showModal();input.focus();}
  $('command-open').addEventListener('click',open);
  $('command-close').addEventListener('click',()=>dialog.close());
  dialog.addEventListener('close',()=>{if(!restore||document.querySelector('dialog[open]'))return;if(origin?.isConnected)origin.focus({preventScroll:true});else $('command-open').focus();});
  input.addEventListener('input',render);
  document.addEventListener('keydown',event=>{
    if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='k'&&!event.altKey&&!event.isComposing) {
      if(event.target.closest('input,textarea,select,[contenteditable=true]'))return;
      event.preventDefault();open();
    }
  });
  dialog.addEventListener('keydown',event=>{
    const buttons=[...results.querySelectorAll('button')];
    if(event.key==='Escape'){event.preventDefault();dialog.close();return;}
    if(event.key==='ArrowDown'||event.key==='ArrowUp') {
      event.preventDefault();const i=buttons.indexOf(document.activeElement);
      const next=i<0?(event.key==='ArrowDown'?0:buttons.length-1):(i+(event.key==='ArrowDown'?1:-1)+buttons.length)%buttons.length;
      (buttons[next]||input).focus();
    }else if(event.key==='Enter'&&document.activeElement===input) {event.preventDefault();buttons[0]?.click();}
    else if(event.key==='Tab') {
      const controls=[...dialog.querySelectorAll('button,input')].filter(el=>el.getClientRects().length);
      const i=controls.indexOf(document.activeElement);
      event.preventDefault();controls[(i+(event.shiftKey?-1:1)+controls.length)%controls.length]?.focus();
    }
  });
  return {render:()=>{if(dialog.open)render();}};
}
