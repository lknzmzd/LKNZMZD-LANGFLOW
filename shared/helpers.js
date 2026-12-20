globalThis.Help = (() => {
  const esc = value => String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function speak(word,notify) {
    if(!('speechSynthesis' in window)) return notify('Speech is unavailable on this device.');
    const voice=speechSynthesis.getVoices().find(v=>v.localService&&v.lang.startsWith('de'));
    if(!voice) return notify('Install a German system voice to listen offline.');
    speechSynthesis.cancel();
    const u=new SpeechSynthesisUtterance(word);
    u.lang='de-DE'; u.voice=voice; u.rate=.88;
    u.onerror=e=>{if(!['interrupted','canceled'].includes(e.error))notify('Audio unavailable. Check your German voice.')};
    speechSynthesis.speak(u);
  }
  if ('speechSynthesis' in window) speechSynthesis.getVoices();
  async function translate(word,lang,reverse,progress){
    const params={sourceLanguage:reverse?lang:'de',targetLanguage:reverse?'de':lang};
    if(!('Translator' in window)||await Translator.availability(params)==='unavailable')
      throw Error('This language pair is unavailable in Chrome. Enter the translation below.');
    const translator=await Translator.create({...params,monitor:m=>m.addEventListener('downloadprogress',e=>progress('Language pack '+Math.round(e.loaded*100)+'%'))});
    try{return await translator.translate(word)}finally{translator.destroy()}
  }
  return {esc,speak,translate};
})();
