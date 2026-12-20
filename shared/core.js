globalThis.LF = (() => {
  const languages = { az:'Azərbaycanca', en:'English', tr:'Türkçe' };
  const clean = (s,n=96) => typeof s === 'string' ? s.replace(/\s+/g,' ').trim().normalize('NFC').slice(0,n) : '';
  const norm = (s,lang='de') => clean(s).toLocaleLowerCase(lang);
  const bare = de => de.replace(/^(der|die|das) /i,'');
  const words = Object.entries(LESSONS).flatMap(([topic,lines]) =>
    lines.trim().split('\n').map(line => {
      const [de,en,az,tr,...examples] = line.split('|');
      return {topic,de,en,az,tr,examples};
    }));
  const initial = () => ({lang:'az',goal:5,cards:[],activity:{}});
  function day(t=Date.now()) {
    const d = new Date(t);
    return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
  }
  const id = (de,lang) => lang + '/' + norm(bare(de));
  const deck = s => s.cards.filter(c => c.lang===s.lang);
  const due = (s,t=Date.now()) => deck(s).filter(c=>c.due<=t).sort((a,b)=>a.due-b.due);
  function lookup(input, state, reverse=false) {
    const lang=state.lang;
    const q=norm(input.replace(/^[\s“„«"']+|[.!?,:;"'”»“\s]+$/gu,''),reverse?lang:'de');
    if (!q) return;
    const matches=(de,meaning)=>reverse ? [norm(meaning,lang),norm(meaning.replace(/^to /,''),lang)].includes(q) :
      [norm(de),norm(bare(de))].includes(q);
    const found=words.find(w=>matches(w.de,w[lang]));
    const card=deck(state).find(c=>matches(c.de,c.meaning));
    if (card && (!found || card.id!==id(found.de,lang))) return {...card,examples:[],topic:'My words'};
    if (found) return {de:found.de,lang,meaning:found[lang],examples:found.examples,topic:found.topic,id:id(found.de,lang)};
  }
  function change(state,action,now=Date.now()) {
    const s=structuredClone(state);
    const fail=()=>{throw Error('Invalid learning action')};
    switch(action.type) {
      case 'lang':
        if(!Object.hasOwn(languages,action.lang)) fail();
        s.lang=action.lang; break;
      case 'goal':
        if(![3,5,10,15,20].includes(action.goal)) fail();
        s.goal=action.goal; break;
      case 'save': {
        const de=clean(action.de),meaning=clean(action.meaning);
        if(!de || !meaning || !bare(de).trim() || !Object.hasOwn(languages,action.lang)) fail();
        const key=id(de,action.lang);
        if(s.cards.some(c=>c.id===key)) break;
        if(s.cards.length>=3000) throw Error('Your deck is full. Remove a card first.');
        s.cards.unshift({id:key,de,lang:action.lang,meaning,stage:0,due:now,added:now});
        break;
      }
      case 'remove': s.cards=s.cards.filter(c=>c.id!==action.id); break;
      case 'review': {
        const card=s.cards.find(c=>c.id===action.id);
        if(!card || card.due>now || !['again','good','easy'].includes(action.rating)) fail();
        card.stage=action.rating==='again'?0:Math.min(6,card.stage+(action.rating==='easy'?2:1));
        card.due=now+[600000,864e5,3*864e5,7*864e5,14*864e5,30*864e5,60*864e5][card.stage];
        const today=day(now);
        s.activity[today]=(s.activity[today]||0)+1;
        break;
      }
      default: fail();
    }
    return s;
  }
  function replacements(s) {
    // Limit how much text changes at once. Frequent successful reviews unlock more matches.
    const options=new Map();
    for(const c of deck(s)) {
      if(!c.stage) continue;
      const key=norm(c.meaning.replace(/^to /,''),s.lang);
      if(!/^[\p{L}\p{M}]{2,40}$/u.test(key))continue;
      if(options.has(key)){options.set(key,null);continue;}
      options.set(key,{word:bare(c.de),limit:Math.min(c.stage,4)});
    }
    return Object.fromEntries([...options].filter(([,v])=>v).slice(0,100));
  }
  return {languages,clean,norm,bare,words,initial,day,id,deck,due,lookup,change,replacements};
})();
