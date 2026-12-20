importScripts('site.js','words.js','core.js');
const here=chrome.runtime.getURL('');
async function handle(request,sender){
  if(sender.id!==chrome.runtime.id || !sender.url)throw Error('Unknown sender.');
  const internal=sender.url.startsWith(here);
  const external=sender.frameId===0 && sender.origin===LANGFLOW_ORIGIN && new URL(sender.url).origin===LANGFLOW_ORIGIN;
  if(!internal&&!external)throw Error('Unknown origin.');
  const {op,action}=request;
  const {approved,deck}=await chrome.storage.local.get(['approved','deck']);
  const allowed=approved===LANGFLOW_ORIGIN;
  const state=deck||LF.initial();
  // A probe reports installation without exposing the vocabulary until the user approves pairing.
  if(op==='probe' && external)return allowed?{installed:true,allowed:true,state}:{installed:true,allowed:false};
  if(op==='connect' && external && !allowed){
    await chrome.tabs.create({url:here+'approve.html'});
    return {waiting:true};
  }
  if(op==='approve' && sender.url===here+'approve.html'){
    await chrome.storage.local.set({approved:LANGFLOW_ORIGIN});return {allowed:true};
  }
  if(!internal&&!allowed)return {allowed:false};
  if(op==='disconnect'){
    await chrome.storage.local.remove('approved');return {allowed:false};
  }
  if(op==='read')return {state,allowed};
  if(op==='change'){
    const next=LF.change(state,action);
    await chrome.storage.local.set({deck:next});
    return {state:next,allowed};
  }
  throw Error('Unsupported request.');
}
// Serialize multi-tab edits so simultaneous saves cannot overwrite each other.
let queue=Promise.resolve();
chrome.runtime.onMessage.addListener((request,sender,respond)=>{
  queue=queue.then(()=>handle(request,sender)).then(respond,error=>respond({error:error.message})).catch(()=>{});
  return true;
});
