'use strict';
const $=id=>document.getElementById(id);
const {esc,speak,translate}=Help;
const offline=location.protocol==='chrome-extension:';
const storeKey='langflow:1';
let volatile=LF.initial(),temp=false;
function local(){
  if(temp)return volatile;
  try{return JSON.parse(localStorage.getItem(storeKey))||volatile}
  catch{temp=true;return volatile}
}
let state=local(), linked=false, installed=false, reverse=false, current, page, waiting=false;
let example=0, toastTimer, revision=0, refreshing=false;
const topics=Object.keys(LESSONS);
const topicIcons=['calendar','file','home','case','health','train','cup'];
const notify=msg=>{
  const box=$('dialog').open?$('notice'):$('toast');
  if(!box)return;
  box.textContent=msg;box.hidden=false;
  if(box.id==='toast'){clearTimeout(toastTimer);toastTimer=setTimeout(()=>box.hidden=true,3600)}
};
function modal(title,body){
  $('modalTitle').textContent=title;
  $('modal').innerHTML=body+'<p id="notice" role="status" hidden></p>';
  if(!$('dialog').open)$('dialog').showModal();
}
const closeModal=()=>$('dialog').close();
$('close').onclick=closeModal;
$('dialog').addEventListener('click',e=>{if(e.target===$('dialog')){
  const r=e.target.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeModal();
}});
function request(op,action){
  if(offline)return chrome.runtime.sendMessage({op,action}).then(r=>{if(r.error)throw Error(r.error);return r});
  return new Promise((resolve,reject)=>{
    const nonce=crypto.randomUUID();
    function finish(){clearTimeout(timer);window.removeEventListener('message',onReply)}
    function onReply(e){
      if(e.source!==window||e.origin!==location.origin||e.data?.channel!=='lf:extension'||e.data.nonce!==nonce)return;
      finish();
      const r=e.data.reply;
      if(r?.error)reject(Error(r.error));else resolve(r);
    }
    const timer=setTimeout(()=>{finish();reject(Error('Extension unavailable. Reload this page after installing.'))},op==='probe'&&!installed?1000:4500);
    window.addEventListener('message',onReply);
    window.postMessage({channel:'lf:site',nonce,op,action},location.origin);
  });
}
async function refresh(){
  if(refreshing||(!offline&&location.origin!==LANGFLOW_ORIGIN))return;
  refreshing=true;
  const previous=linked,rev=revision,old=JSON.stringify(state);
  try{
    const reply=await request(offline?'read':'probe');
    if(rev!==revision)return;
    installed=offline||!!reply?.installed;
    linked=!!reply?.allowed;
    state=reply?.state||local();
    if(linked&&waiting){waiting=false;closeModal();notify('Connected to your Chrome vocabulary.')}
    if(previous!==linked||old!==JSON.stringify(state))render();
  }catch{
    if(offline){notify('Please reopen the extension dashboard.');return}
    if(previous&&rev===revision){linked=false;installed=false;state=local();render();notify('Connection lost. Showing your separate web deck.')}
  }finally{refreshing=false}
}
async function change(action){
  revision++;
  try{
    if(linked||offline){
      const reply=await request('change',action);
      if(!reply?.state)throw Error('Please reconnect your extension.');
      state=reply.state;linked=true;
    }else{
      state=LF.change(local(),action);volatile=state;
      try{localStorage.setItem(storeKey,JSON.stringify(state));temp=false}
      catch{temp=true;notify('Storage unavailable. Changes last only in this tab.')}
    }
    render();return true;
  }catch(e){notify(e.message);refresh();return false}
}
function connect(){
  if(offline){chrome.tabs.create({url:LANGFLOW_ORIGIN+'/'});return}
  if(linked){
    modal('Chrome is connected','<p>You’re using your extension’s vocabulary and progress in this browser profile. Your separate web deck is on hold.</p><p>Disconnect to return to the web deck. Neither deck will be deleted.</p><button class="secondary wide" id="unlink">Disconnect extension</button>');
    $('unlink').onclick=async()=>{
      try{await request('disconnect');linked=false;waiting=false;state=local();closeModal();render();notify('Disconnected. Showing your web deck.')}
      catch(e){notify(e.message)}
    };return;
  }
  if(location.origin!==LANGFLOW_ORIGIN){
    modal('Extension setup','<p>This preview can save words locally. The Chrome package is configured for <strong>'+esc(LANGFLOW_ORIGIN)+'</strong>. Connect only after the owner has deployed the site at that address.</p><p>To use another hostname, follow the <a href="guide.html">Cloudflare guide</a>.</p>');return;
  }
  const install='<ol><li>Download and extract the ZIP on your computer.</li><li>Open <code>chrome://extensions</code> in desktop Chrome and enable Developer mode.</li><li>Choose <b>Load unpacked</b> and select the extracted folder containing <code>manifest.json</code>.</li><li>Reload this tab and select <b>Connect extension</b>.</li></ol><a class="primary wide" download href="downloads/LangFlow-Chrome.zip">'+icon('download')+'Download for Chrome</a>';
  if(!installed){
    modal('Install LangFlow for Chrome',install+'<div class="actions"><button id="check" class="plain">Already installed? Check again</button></div>');
    $('check').onclick=async()=>{await refresh();if(installed){closeModal();connect()}else notify('Reload this tab after installing the extension.')};
    return;
  }
  modal('Connect to Chrome','<p>Allow this site to read and update your extension’s saved words, settings and review progress in this profile.</p><p>Your web deck stays separate. Disconnect at any time to see it again.</p><button id="pair" class="primary wide">Continue to extension '+icon('arrow')+'</button>');
  $('pair').onclick=async()=>{
    waiting=true;
    try{await request('connect');if(waiting)notify('Approve the request in the LangFlow tab, then return here.')}
    catch(e){waiting=false;notify(e.message)}
  };
}
$('connect').onclick=connect;
$('install').onclick=e=>{e.preventDefault();connect()};
window.addEventListener('focus',refresh);
window.addEventListener('storage',e=>{if(e.key===storeKey&&!linked){state=local();render()}});
function settings(){
  modal('Learning settings','<label class="field">Meaning shown in<select id="choose"></select></label><label class="field">Daily review goal<select id="goalSelect"></select></label><p>Daily progress counts reviews across all languages. Each language has its own vocabulary.</p><button id="apply" class="wide primary">Save settings</button>');
  for(const [code,name] of Object.entries(LF.languages))$('choose').add(new Option(name,code,false,code===state.lang));
  for(const goal of [3,5,10,15,20])$('goalSelect').add(new Option(goal+' reviews',goal,false,goal===state.goal));
  $('apply').onclick=async()=>{
    const lang=$('choose').value,goal=Number($('goalSelect').value);
    if(await change({type:'goal',goal})&&await change({type:'lang',lang})){closeModal();notify('Settings saved.')}
  };
}
$('goal').onclick=$('settings').onclick=settings;
$('lang').onchange=e=>change({type:'lang',lang:e.target.value});
function topicRows(count=topics.length){
  return topics.slice(0,count).map((topic,i)=>'<button class="entry" data-topic="'+i+'"><span class="tile t'+i+'">'+icon(topicIcons[i])+'</span><span>'+topic+'<small>'+LF.words.filter(w=>w.topic===topic).length+' words</small></span>'+icon('right')+'</button>').join('');
}
$('topics').innerHTML=topicRows(3);
$('all').onclick=()=>modal('Life in Germany',topicRows());
document.addEventListener('click',e=>{
  const item=e.target.closest('[data-topic],[data-word]');
  if(!item)return;
  if(item.hasAttribute('data-topic')){
    const name=topics[item.dataset.topic];
    modal(name,LF.words.map((w,index)=>w.topic!==name?'':'<button class="entry" data-word="'+index+'"><span>'+esc(w.de)+'<small>'+esc(w[state.lang])+'</small></span>'+icon('right')+'</button>').join(''));
  }else{
    closeModal();showWord(LF.words[item.dataset.word].de);
  }
});
function showWord(de){
  reverse=false;$('query').value='';current=LF.lookup(de,state);example=0;
  if(page!=='learn')location.hash='learn';
  render();$('workspace').scrollIntoView({block:'nearest'});
}
function directions(){
  const native=LF.languages[state.lang];
  $('direction').textContent=reverse?native+' → German':'German → '+native;
  $('query').placeholder=reverse?'Type a word in '+native+'…':'Type a German word…';
}
$('reverse').onclick=()=>{reverse=!reverse;$('query').value='';directions();$('query').focus()};
$('discover').onclick=()=>{
  const pool=LF.words.filter(w=>w.de!==current?.de);
  showWord(pool[Math.floor(Math.random()*pool.length)].de);
};
$('search').onsubmit=e=>{
  e.preventDefault();
  const word=LF.clean($('query').value);
  if(!word)return notify('Type a word first.');
  current=LF.lookup(word,state,reverse);example=0;
  if(!current)return manual(word);
  result();
};
function manual(q){
  const lang=state.lang,backwards=reverse;
  const box=$('result');
  box.innerHTML='<h3>New word</h3><p class="help">This word is outside the starter dictionary. Add your own translation or try Chrome’s on-device translator. Chrome may download a language pack.</p><form id="manual"><label class="field">German<input id="german" required maxlength="96"></label><label class="field">'+LF.languages[lang]+'<input id="native" required maxlength="96"></label><div class="actions"><button type="button" class="secondary" id="translate">Try Chrome translation</button><button class="primary">Save word</button></div><p id="status" class="help" role="status"></p></form>';
  const from=$(backwards?'native':'german'),to=$(backwards?'german':'native'),status=$('status');
  from.value=q;
  $('translate').onclick=async e=>{
    const button=e.currentTarget,word=LF.clean(from.value);
    if(!word)return;
    button.disabled=true;status.textContent='Checking language pack…';
    try{to.value=await translate(word,lang,backwards,t=>status.textContent=t);status.textContent='Check the translation before saving.'}
    catch(err){status.textContent=err.message}finally{button.disabled=false}
  };
  $('manual').onsubmit=async e=>{
    e.preventDefault();
    const de=LF.clean($('german').value),meaning=LF.clean($('native').value);
    if(!de||!meaning)return;
    if(LF.deck(state).some(c=>c.id===LF.id(de,lang)))return notify('This German word is already saved.');
    if(await change({type:'save',de,meaning,lang})){showWord(de);notify('Word saved.')}
  };
}
function result(){
  if(!current)return;
  const w=current,saved=state.cards.some(c=>c.id===w.id);
  $('result').innerHTML='<div class="row"><div class="word"><strong>'+esc(w.de)+'</strong><button class="audio" aria-label="Listen in German" id="audio">'+icon('audio')+'</button></div><button id="save" class="save '+(saved?'secondary':'primary')+'" '+(saved?'disabled':'')+'>'+icon(saved?'check':'bookmark')+(saved?'Saved':'Save word')+'</button></div><div class="meaning">'+esc(w.meaning)+'</div><div class="meta"><span class="tag">'+esc(w.topic)+'</span></div><div class="example"><div class="row"><small>Example sentence</small><button class="plain" id="next">'+icon('refresh')+'Another example</button></div><p id="sentence"></p><p class="translation" id="exampleTranslation"></p></div>';
  $('audio').onclick=()=>speak(w.de,notify);
  $('save').onclick=async()=>{if(await change({type:'save',de:w.de,meaning:w.meaning,lang:w.lang}))notify('Saved to vocabulary. Ready to review.')};
  const examples=w.examples?.length?w.examples:['Was bedeutet „'+w.de+'“?','Wie schreibt man „'+w.de+'“?'];
  const sentence=examples[example%examples.length],token=LF.bare(w.de);
  const position=LF.norm(sentence).indexOf(LF.norm(token));
  $('sentence').innerHTML=position<0?esc(sentence):esc(sentence.slice(0,position))+'<b>'+esc(sentence.slice(position,position+token.length))+'</b>'+esc(sentence.slice(position+token.length));
  const translations={
    vereinbaren:{az:['Görüş vaxtı təyin etmək istəyirəm.','Saatı razılaşdıra bilərik?'],en:['I’d like to make an appointment.','Can we agree on a time?'],tr:['Randevu almak istiyorum.','Bir saat kararlaştırabilir miyiz?']},
    'der Termin':{az:['Sabah görüşüm var.','Bazar ertəsi görüşmək sizə uyğundur?'],en:['I have an appointment tomorrow.','Does the appointment on Monday work for you?'],tr:['Yarın bir randevum var.','Pazartesi günkü randevu size uygun mu?']}
  };
  $('exampleTranslation').textContent=translations[w.de]?.[state.lang]?.[example%2]||'';
  $('next').onclick=()=>{example++;result()};
}
const empty=(title,body)=>'<div class="empty"><h3>'+title+'</h3><p class="muted">'+body+'</p><a class="primary" href="#learn">Explore words '+icon('arrow')+'</a></div>';
function vocabulary(){
  const query=LF.norm($('filter').value,state.lang);
  const list=LF.deck(state).filter(c=>LF.norm(c.de+' '+c.meaning,state.lang).includes(query));
  $('export').disabled=!LF.deck(state).length;
  $('list').innerHTML=list.map((w,i)=>'<div class="entry"><button class="audio" aria-label="Listen" data-audio="'+i+'">'+icon('audio')+'</button><span><b>'+esc(w.de)+'</b><small>'+esc(w.meaning)+'</small></span><span class="muted">'+(w.due<=Date.now()?'Due now':LF.day(w.due))+'</span><button aria-label="Remove '+esc(w.de)+'" data-remove="'+i+'" class="plain">'+icon('close')+'</button></div>').join('')||empty(query?'No matching words':'Your first word starts here',query?'Try a different spelling.':'Look up a word and select Save word.');
  $('list').onclick=e=>{
    const btn=e.target.closest('button');
    if(!btn)return;
    if(btn.hasAttribute('data-audio'))return speak(list[btn.dataset.audio].de,notify);
    const word=list[btn.dataset.remove];
    modal('Remove word?','<p>Remove <b>'+esc(word.de)+'</b> and its review schedule from your vocabulary?</p><button class="secondary danger" id="remove">Remove word</button>');
    $('remove').onclick=async()=>{if(await change({type:'remove',id:word.id}))closeModal()};
  };
}
$('filter').oninput=vocabulary;
$('export').onclick=()=>{
  const cell=s=>'"'+String(s).replace(/^[=+\-@]/,"'$&").replaceAll('"','""')+'"';
  const csv=[['German','Meaning','Language','Stage','Next review'],...LF.deck(state).map(c=>[c.de,c.meaning,c.lang,c.stage,new Date(c.due).toISOString()])].map(row=>row.map(cell).join(',')).join('\r\n');
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\uFEFF',csv],{type:'text/csv;charset=utf-8'}));a.download='LangFlow-'+state.lang+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
};
function review(reveal=false){
  const queue=LF.due(state),word=queue[0];
  $('reviewCount').textContent=queue.length+' due';
  if(!word){
    const first=LF.deck(state).sort((a,b)=>a.due-b.due)[0];
    $('flash').innerHTML=first?empty('All caught up','Next review on '+new Date(first.due).toLocaleString()+'.'):empty('No words to review','Save a word to start practicing.');return;
  }
  $('flash').innerHTML='<div class="card"><small class="section-label">What does this mean?</small><h3>'+esc(word.de)+'</h3><button class="audio" id="listen" aria-label="Listen">'+icon('audio')+'</button><div>'+(reveal?'<p class="meaning">'+esc(word.meaning)+'</p><div class="actions"><button class="secondary" data-rating="again">Again · 10 min</button><button class="primary" data-rating="good">Good</button><button class="secondary" data-rating="easy">Easy</button></div>':'<button class="primary" id="reveal">Show answer</button>')+'</div></div>';
  $('listen').onclick=()=>speak(word.de,notify);
  if(!reveal)$('reveal').onclick=()=>review(true);
  else document.querySelectorAll('[data-rating]').forEach(btn=>btn.onclick=()=>change({type:'review',id:word.id,rating:btn.dataset.rating}));
}
function render(){
  const count=state.activity[LF.day()]||0,percent=Math.min(100,Math.round(count*100/state.goal));
  $('due').textContent=LF.due(state).length;$('due').hidden=!LF.due(state).length;
  $('percent').textContent=percent+'%';$('arc').setAttribute('stroke-dasharray',percent+' 100');
  $('total').innerHTML=count+' <span>/ '+state.goal+'</span>';
  $('storage').textContent=linked?'Connected to Chrome':temp?'Temporary session only':'Saved in this browser';
  $('connect').classList.toggle('linked',linked);
  $('connect').innerHTML=icon(linked?'check':'plug')+'<span>'+(linked?'Connected':'Connect extension')+'</span>';
  if(offline){
    $('connect').innerHTML=icon('external')+'<span>Open website</span>';
    $('install').hidden=true;$('storage').textContent='Saved in your Chrome extension';
  }
  $('install').textContent=linked?'Connection settings':'Install extension';
  $('lang').value=state.lang;$('flag').className='flag '+state.lang;
  $('lang').parentElement.dataset.label=LF.languages[state.lang];
  directions();
  current=LF.lookup(current?.de||'vereinbaren',state)||LF.lookup('vereinbaren',state);
  result();vocabulary();review();
}
function navigate(){
  page=['vocabulary','review'].includes(location.hash.slice(1))?location.hash.slice(1):'learn';
  document.querySelectorAll('[data-page]').forEach(link=>{
    const active=link.dataset.page===page;
    $(link.dataset.page).hidden=!active;
    if(active)link.setAttribute('aria-current','page');else link.removeAttribute('aria-current');
  });
  render();
  if(location.hash==='#install')connect();
}
window.addEventListener('hashchange',navigate);
navigate();refresh();
setInterval(()=>{if(page==='review'&&!$('reveal')&&!$('flash').querySelector('[data-rating]')&&LF.due(state).length)render()},15000);
