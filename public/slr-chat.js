(()=>{
let topic=-1,lang=-1,sel;
const make=(tag,text)=>{const el=document.createElement(tag);el.textContent=text;return el};
window.slrGuide={
context:()=>({lastTopic:topic,lastLang:lang,guideLang:sel?.value||'auto'}),
accept:d=>{if(Number.isInteger(d?.guideTopic)){topic=d.guideTopic;lang=d.guideLang}},
decorate:(bubble,text,sender)=>{
 const value=String(text??'');
 if(sender==='user'){bubble.textContent=value;return}
 const content=make('div',value.replace(/\*\*/g,'').replace(/^AI guide \| /,''));
 content.dir='auto';content.className='slrText';bubble.append(content);
 const copy=make('button','Copy');copy.type='button';copy.className='slrTool';bubble.append(copy);
 let edit;
 if(/^(Subject:|Mauzu:|موضوع:)/.test(value)){
 const button=make('button','Edit draft');button.type='button';button.className='slrTool';bubble.append(button);
 button.onclick=()=>{if(!edit){edit=make('textarea','');edit.value=content.textContent;edit.dir='auto';edit.className='slrEdit';content.replaceWith(edit);edit.focus();button.textContent='Done'}else{content.textContent=edit.value;edit.replaceWith(content);edit=null;button.textContent='Edit draft'}}
 }
 copy.onclick=async()=>{try{await navigator.clipboard.writeText(edit?edit.value:content.textContent);copy.textContent='Copied'}catch{copy.textContent='Select and copy'}setTimeout(()=>copy.textContent='Copy',2000)};
}};
document.addEventListener('DOMContentLoaded',()=>{
 const by=id=>document.getElementById(id),form=by('chatForm'),input=by('userInput'),send=by('sendBtn');
 if(!form||!input||!send)return;
 const bar=make('div','');bar.id='slrBar';sel=make('select','');sel.setAttribute('aria-label','Reply language');
 for(const [v,s] of Object.entries({auto:'Auto language',roman:'Roman Urdu',ur:'اردو',en:'English'}))sel.add(new Option(s,v));
 const draft=make('button','Draft'),reset=make('button','New topic'),wait=make('span','Typing …');
 wait.hidden=true;wait.setAttribute('role','status');draft.type=reset.type='button';
 bar.append(sel,draft,reset,wait);form.before(bar);
 draft.onclick=()=>{if(send.disabled)return;const s=input.value.trim();if(s.length>990){alert('Shorten your question first.');return}input.value='Draft '+s;form.requestSubmit()};
 reset.onclick=()=>{topic=lang=-1;input.focus();reset.textContent='Reset ✓';setTimeout(()=>reset.textContent='New topic',1200)};
 new MutationObserver(()=>{wait.hidden=!send.disabled;reset.disabled=draft.disabled=send.disabled}).observe(send,{attributes:true,attributeFilter:['disabled']});
});
})();
