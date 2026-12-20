// Only installed on the origin embedded at build time. Never relay general Chrome APIs.
if(window===window.top && location.origin===LANGFLOW_ORIGIN){
  window.addEventListener('message',async event=>{
    const data=event.data;
    if(event.source!==window || event.origin!==LANGFLOW_ORIGIN || data?.channel!=='lf:site' ||
       !['probe','read','connect','disconnect','change'].includes(data.op) || typeof data.nonce!=='string')return;
    if(data.op==='connect' && !navigator.userActivation.isActive)return;
    const {nonce,op,action}=data;
    let reply;
    try{reply=await chrome.runtime.sendMessage({op,action})}
    catch{reply={error:'Refresh the page to reload LangFlow.'}}
    window.postMessage({channel:'lf:extension',nonce,reply},LANGFLOW_ORIGIN);
  });
}
