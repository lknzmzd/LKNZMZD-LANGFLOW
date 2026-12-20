const test=require('node:test');
const assert=require('node:assert/strict');
require('../shared/words.js');
require('../shared/core.js');
const {initial,change,lookup,day,due,deck,replacements}=LF;
const now=Date.parse('2026-03-05T12:00:00Z');
const save=(s,word)=>change(s,{...lookup(word,s),type:'save'},now);
const rate=(s,rating,t=now)=>change(s,{type:'review',id:s.cards[0].id,rating},t);

test('all starter words have two distinct examples and three meanings',()=>{
  assert.equal(LF.words.length,92);
  for(const w of LF.words){
    assert.equal(new Set(w.examples).size,2,w.de);
    for(const lang of Object.keys(LF.languages)){
      assert.ok(w[lang]?.trim(),w.de);
      const s={...initial(),lang};
      assert.equal(lookup(w.de,s).meaning,w[lang],w.de);
      assert.equal(lookup(w[lang],s,true).de,w.de,w[lang]);
    }
  }
});
test('article, punctuation, AZ casing and verb lookup',()=>{
  assert.equal(lookup('„Termin!“',initial()).de,'der Termin');
  assert.equal(lookup('İŞ',initial(),true).de,'die Arbeit');
  assert.equal(lookup('arrange',{...initial(),lang:'en'},true).de,'vereinbaren');
  assert.equal(lookup('not in a starter deck',initial()),undefined);
});
test('duplicate saves and language isolation',()=>{
  const s=save(save(initial(),'Termin'),'der Termin');
  assert.equal(s.cards.length,1);
  const en=change(s,{type:'lang',lang:'en'});
  assert.equal(deck(en).length,0);
  assert.equal(save(en,'Termin').cards.length,2);
  assert.equal(s.lang,'az');
});
test('manual cards round trip and delete',()=>{
  const s=change(initial(),{type:'save',de:'die Brücke',lang:'az',meaning:'körpü'},now);
  assert.equal(lookup('körpü',s,true).de,'die Brücke');
  assert.equal(lookup('Brücke',s).meaning,'körpü');
  assert.equal(change(s,{type:'remove',id:s.cards[0].id}).cards.length,0);
});
test('due scheduling, activity, early replay rejection and stage cap',()=>{
  const s=save(initial(),'Wasser');
  assert.equal(due(s,now).length,1);
  const again=rate(s,'again');
  assert.equal(due(again,now+599999).length,0);
  assert.equal(due(again,now+600000).length,1);
  let easy=rate(s,'easy');
  assert.equal(easy.activity[day(now)],1);
  assert.throws(()=>rate(easy,'again'));
  for(let i=0;i<5;i++)easy=rate(easy,'easy',easy.cards[0].due);
  assert.equal(easy.cards[0].stage,6);
});
test('only learned, unambiguous single words are swapped, with progressive limits',()=>{
  const s=save(initial(),'Wasser');
  assert.deepEqual(replacements(s),{});
  assert.deepEqual(replacements(rate(s,'good')),{su:{word:'Wasser',limit:1}});
  assert.equal(replacements(rate(s,'easy')).su.limit,2);
  assert.deepEqual(replacements(rate(save(initial(),'Miete'),'good')),{});
  const duplicate=change(rate(s,'good'),{type:'save',lang:'az',de:'Mineralwasser',meaning:'su'},now);
  assert.deepEqual(replacements(rate(duplicate,'good')),{});
});
test('invalid actions and unsafe settings are rejected',()=>{
  for(const a of [{type:'goal',goal:-1},{type:'lang',lang:'constructor'},{type:'save',de:'',meaning:'x',lang:'en'},{type:'wipe'}])
    assert.throws(()=>change(initial(),a));
});
