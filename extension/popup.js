'use strict';
const $=id=>document.getElementById(id);
const {esc,speak,translate}=Help;
let state,tabId,reverse=false,active=0;
const notify=text=>$('status').textContent=text;
async function sync(op,action){
  const reply=await chrome.runtime.sendMessage({op,action});
  if(reply.error)throw Error(reply.error);
  if(reply.state)state=reply.state;
  $('unlink').hidden=!reply.allowed;
  $('lang').value=state.lang;
  $('offline').textContent='Review offline ('+LF.due(state).length+')';
  $('reverse').textContent='⇄  '+(reverse?LF.languages[state.lang]+' → German':'German → '+LF.languages[state.lang]);
  $('query').placeholder=reverse?'Word in '+LF.languages[state.lang]:'German word';
}
async function run(func,...args){
  const [response]=await chrome.scripting.executeScript({target:{tabId},func,args});
  return response.result;
}
function selected(){
  const selection=window.getSelection();
  if(!selection?.rangeCount||selection.isCollapsed||!selection.anchorNode||!selection.focusNode)return '';
  const blocked='input,textarea,select,form,[contenteditable],[role=textbox],[role=searchbox]';
  if(document.activeElement?.closest(blocked)||[selection.anchorNode,selection.focusNode].some(node=>(node.parentElement||node).closest?.(blocked)))return '';
  const text=selection.toString().trim();
  return text.length<=96?text:'';
}
function lookup(){
  const q=LF.clean($('query').value);notify('');
  if(!q)return;
  const word=LF.lookup(q,state,reverse);
  if(!word){
    $('result').innerHTML='<form id="manual"><p>Outside the starter dictionary</p><input required aria-label="German" id="de" maxlength="96" placeholder="German"><input required id="meaning" aria-label="Meaning" maxlength="96" placeholder="'+LF.languages[state.lang]+'"><div class="row"><button id="translate" type="button">Try Chrome translation</button><button class="primary">Save</button></div><small>Chrome may download a language pack.</small></form>';
    const from=$(reverse?'meaning':'de'),to=$(reverse?'de':'meaning');
    from.value=q;
    $('translate').onclick=async e=>{
      const btn=e.currentTarget;btn.disabled=true;notify('Checking language pack…');
      try{to.value=await translate(from.value,state.lang,reverse,notify);notify('Check the translation before saving.')}
      catch(e){notify(e.message)}finally{btn.disabled=false}
    };
    $('manual').onsubmit=async e=>{
      e.preventDefault();
      const de=LF.clean($('de').value),meaning=LF.clean($('meaning').value);
      if(!de||!meaning)return;
      if(state.cards.some(c=>c.id===LF.id(de,state.lang)))return notify('Already in vocabulary.');
      await sync('change',{type:'save',de,meaning,lang:state.lang});
      $('query').value=reverse?meaning:de;lookup();notify('Saved for review.');
    };
    return;
  }
  const saved=state.cards.some(c=>c.id===word.id);
  $('result').innerHTML='<div class="row"><b>'+esc(word.de)+'</b><button id="audio">Listen</button></div><h2>'+esc(word.meaning)+'</h2><p id="example"></p><div class="row"><button class="sub" id="another">Next example</button><button class="primary" id="save" '+(saved?'disabled':'')+'>'+(saved?'Saved':'Save word')+'</button></div>';
  $('audio').onclick=()=>speak(word.de,notify);
  const examples=word.examples.length?word.examples:['Was bedeutet „'+word.de+'“?','Wie schreibt man „'+word.de+'“?'];
  let pos=0;
  $('another').onclick=()=>$('example').textContent=examples[pos++%examples.length];
  $('another').click();
  $('save').onclick=async()=>{
    await sync('change',{type:'save',de:word.de,meaning:word.meaning,lang:state.lang});
    lookup();notify('Saved for review.');
  };
}
function mode(){
  $('practice').textContent=active?'Restore page':'Start on page';
  $('hint').textContent=active?active+' swaps. Hover to see the originals.':'Replace reviewed '+LF.languages[state.lang]+' words with German.';
}
$('search').onsubmit=e=>{e.preventDefault();lookup()};
$('lang').onchange=async e=>{await sync('change',{type:'lang',lang:e.target.value});mode();lookup()};
$('reverse').onclick=async()=>{
  reverse=!reverse;$('query').value='';$('result').replaceChildren();notify('');await sync('read');$('query').focus();
};
$('practice').onclick=async()=>{
  const entries=LF.replacements(state);
  if(!active&&!Object.keys(entries).length)return notify('Review a saved single-word translation and choose Good or Easy first.');
  try{
    const before=active;
    active=await run(immerse,active?'stop':'start',entries,state.lang);mode();
    notify(before?'Original text restored.':active?'Reading practice enabled.':'No matching reviewed words in the article text.');
  }catch{notify('Open an ordinary web article and try again.')}
};
$('web').onclick=()=>chrome.tabs.create({url:LANGFLOW_ORIGIN+'/'});
$('offline').onclick=()=>chrome.tabs.create({url:chrome.runtime.getURL('index.html#review')});
$('unlink').onclick=async()=>{await sync('disconnect');notify('Website disconnected. Refresh any open dashboard tabs.')};
window.addEventListener('unhandledrejection',event=>notify(event.reason?.message||'Please reopen the popup.'));
async function start(){
  await sync('read');
  const [tab]=await chrome.tabs.query({active:true,currentWindow:true});
  tabId=tab.id;
  try{
    const selection=await run(selected);
    active=await run(immerse,'status');
    if(selection){
      if(!LF.lookup(selection,state)&&LF.lookup(selection,state,true))reverse=true;
      $('query').value=selection;
      if(reverse)await sync('read');
      lookup();
    }
  }catch{$('practice').disabled=true;$('info').textContent='This tab is restricted. You can still type a word.'}
  mode();
}
start();
