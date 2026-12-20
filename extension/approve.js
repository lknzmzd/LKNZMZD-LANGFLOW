document.getElementById('origin').textContent=LANGFLOW_ORIGIN;
document.getElementById('cancel').onclick=()=>window.close();
document.getElementById('allow').onclick=async()=>{
  const reply=await chrome.runtime.sendMessage({op:'approve'});
  if(reply.allowed)window.close();
  else document.getElementById('status').textContent='Connection failed. Close this tab and retry.';
};
