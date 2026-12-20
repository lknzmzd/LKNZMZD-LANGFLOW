const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const origin='https://langflow.example.test';
const internal='chrome-extension://mock/';
const ext={id:'mock',frameId:0,origin:internal.slice(0,-1),url:internal+'popup.html'};
const site={id:'mock',frameId:0,origin,url:origin+'/'};
function harness(){
  const storage={},opened=[];
  let listener;
  const chrome={
    runtime:{id:'mock',getURL:p=>internal+p,onMessage:{addListener:fn=>listener=fn}},
    tabs:{query:async()=>[],create:async({url})=>opened.push(url)},
    storage:{local:{get:async()=>structuredClone(storage),set:async data=>Object.assign(storage,data),remove:async k=>delete storage[k]}}
  };
  const ctx=vm.createContext({chrome,importScripts:()=>{},LANGFLOW_ORIGIN:origin,URL,structuredClone});
  for(const file of ['shared/words','shared/core','extension/worker'])
    vm.runInContext(fs.readFileSync(file+'.js','utf8'),ctx);
  const call=(sender,op,action)=>new Promise(resolve=>listener({op,action},sender,resolve));
  return {call,opened};
}
test('website can detect installation but cannot read vocabulary before approval',async()=>{
  const {call,opened}=harness();
  const probe=await call(site,'probe');
  assert.equal(probe.installed,true);
  assert.equal(probe.allowed,false);
  assert.equal(probe.state,undefined);
  assert.equal((await call(site,'read')).state,undefined);
  assert.equal((await call(site,'change',{type:'goal',goal:10})).state,undefined);
  await call(site,'connect');
  assert.deepEqual(opened,[internal+'approve.html']);
  const approve={...ext,url:internal+'approve.html'};
  assert.equal((await call(site,'approve')).allowed,false);
  assert.equal((await call(approve,'approve')).allowed,true);
  const connected=await call(site,'probe');
  assert.equal(connected.allowed,true);
  assert.equal(connected.state.goal,5);
  await call(site,'change',{type:'goal',goal:10});
  assert.equal((await call(ext,'read')).state.goal,10);
  await call(ext,'disconnect');
  const disconnected=await call(site,'probe');
  assert.equal(disconnected.allowed,false);
  assert.equal(disconnected.state,undefined);
});
test('no frames, untrusted origins, mismatched origins or foreign extensions',async()=>{
  const {call}=harness();
  for(const patch of [{frameId:1},{id:'other'},{url:origin+'.other.com/'},{origin:'https://other.example.test'}])
    assert.ok((await call({...site,...patch},'probe')).error);
});
test('serialized writes preserve simultaneous saves',async()=>{
  const {call}=harness();
  await Promise.all(['Wasser','Termin','Zug'].map(de=>call(ext,'change',{type:'save',lang:'en',de,meaning:'test'})));
  assert.equal((await call(ext,'read')).state.cards.length,3);
});
