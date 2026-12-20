// Self-contained for chrome.scripting.executeScript. Only edit plain reading text.
function immerse(op,entries={},lang='az'){
  const session='__langflowSession1';
  const marks=globalThis[session]||[];
  if(op==='status')return marks.filter(x=>x.span.isConnected).length;
  if(op==='stop'){
    for(const {span,original,replacement} of marks){
      if(span.isConnected)span.replaceWith(document.createTextNode(span.textContent===replacement?original:span.textContent));
    }
    delete globalThis[session];
    return 0;
  }
  if(marks.some(x=>x.span.isConnected))return marks.length;
  const active=[];
  globalThis[session]=active;
  const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
  const changes=[];
  let node,scanned=0;
  while((node=walker.nextNode())&&++scanned<=12000){
    const parent=node.parentElement;
    if(!parent||!parent.closest('p,li,blockquote,article,main,h1,h2,h3,dd,figcaption')||
       parent.closest('a,button,nav,form,pre,code,script,style,noscript,svg,math,textarea,select,template,dialog,[contenteditable],[role],[hidden],[aria-hidden=true]')||
       parent.isContentEditable||!node.data.trim()||node.length>20000||!parent.getClientRects().length)continue;
    changes.push(node);
  }
  for(const source of changes){
    if(active.length>=30)break;
    const text=source.data,fragment=document.createDocumentFragment();
    let offset=0;
    for(const match of text.matchAll(/[\p{L}\p{M}\p{N}_]+/gu)){
      const original=match[0],key=original.normalize('NFC').toLocaleLowerCase(lang);
      if(!Object.hasOwn(entries,key)||entries[key].limit<=0)continue;
      const replacement=entries[key].word;
      const span=document.createElement('span');
      span.textContent=replacement;span.lang='de';span.title=original;
      span.style.cssText='background:#ece6ff;color:#452899;border-radius:3px;border-bottom:1px dotted #7051d4;cursor:help';
      fragment.append(document.createTextNode(text.slice(offset,match.index)),span);
      offset=match.index+original.length;
      active.push({span,original,replacement});entries[key].limit--;
      if(active.length===30)break;
    }
    if(offset){fragment.append(document.createTextNode(text.slice(offset)));source.replaceWith(fragment)}
  }
  return active.length;
}
if(typeof module!=='undefined')module.exports=immerse;
