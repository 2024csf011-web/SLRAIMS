'use strict';
// Trusted response text. Each row is English | Roman Urdu | Urdu.
const t=(s,i)=>s.split('|')[i];
const topics=[
[/attendan|haz[i]?ri|حاضر|حاضری|غیر حاضر/i,'attendance|hazri|حاضری','Check the dates and attendance percentage in your portal.|Portal par apni hazri ki tareekhein aur percentage check karein.|پورٹل پر اپنی حاضری کی تاریخیں اور شرح دیکھیں۔','If the record is wrong, send the dates and supporting evidence to your instructor. If attendance really is short, ask the exam office about eligibility and any review process.|Agar record ghalat hai to teacher ko tareekhein aur saboot dein. Agar hazri waqai kam hai to exam office se poochein ke paper dene ki ijazat aur review ka kya tareeqa hai.|اگر ریکارڈ غلط ہے تو استاد کو تاریخیں اور ثبوت دیں۔ اگر حاضری واقعی کم ہے تو امتحانی دفتر سے امتحان میں بیٹھنے کی اہلیت اور نظرثانی کا طریقہ پوچھیں۔'],
[/fee|refund|challan|فیس|رقم/i,'fees or refunds|fees ya refund|فیس یا واپسی','Compare the invoice with your payment receipt.|Challan aur payment receipt ka muqabla karein.|چالان اور ادائیگی کی رسید کا موازنہ کریں۔','Ask the accounts office for a written breakdown of charges and the applicable refund policy.|Accounts office se charges ki tafseel aur refund policy likhit mein maangein.|اکاؤنٹس آفس سے اخراجات کی تفصیل اور رقم واپسی کی پالیسی تحریری طور پر مانگیں۔'],
[/harass|bully|ragging|tang kar|ہراس|بدسلوکی/i,'campus safety|campus ki hifazat|کیمپس میں تحفظ','If you are in immediate danger, move somewhere safer and contact local emergency help.|Agar foran khatra hai to mehfooz jagah par ja kar local emergency service se rabta karein.|اگر فوری خطرہ ہے تو محفوظ جگہ جا کر مقامی ہنگامی خدمات سے رابطہ کریں۔','Ask a trusted campus support officer about confidential reporting. Avoid sharing names in chat.|Kisi bharosemand campus officer se raazdari ke saath report karne ka tareeqa poochein. Chat mein naam na likhein.|کسی قابل اعتماد افسر سے رازداری کے ساتھ رپورٹ کرنے کا طریقہ پوچھیں۔ چیٹ میں نام نہ لکھیں۔'],
[/scholar|wazifa|وظیفہ|اسکالر/i,'scholarships|scholarship|وظیفہ','Identify the scholarship and its current application cycle.|Scholarship ka naam aur mojooda application cycle check karein.|وظیفے کا نام اور موجودہ درخواست کا دورانیہ دیکھیں۔','Ask financial aid staff for eligibility criteria, documents and the official deadline.|Financial aid office se sharaait, documents aur aakhri tareekh ki tasdeeq karein.|مالی معاونت کے دفتر سے شرائط، دستاویزات اور آخری تاریخ کی تصدیق کریں۔'],
[/privac|cnic|personal data|رازداری|شناختی/i,'data privacy|zaati maloomat|ذاتی معلومات','Do not paste ID numbers, logins or documents here.|Yahan CNIC, password ya documents share na karein.|یہاں شناختی نمبر، پاس ورڈ یا دستاویز نہ بھیجیں۔','Ask the university why the data is needed, who can see it and how to request a correction.|University se poochein ke data kyun chahiye, kaun dekh sakta hai aur ghalti kaise theek hogi.|جامعہ سے پوچھیں کہ معلومات کیوں درکار ہیں، کون دیکھ سکتا ہے اور غلطی کیسے درست ہو گی۔'],
[/hostel|ہاسٹل/i,'hostel services|hostel|ہاسٹل','Note the issue and when it started.|Masla aur us ke shuru hone ki tareekh note karein.|مسئلہ اور اس کے آغاز کی تاریخ نوٹ کریں۔','Ask the warden for the appropriate reporting channel.|Warden se report darj karne ka tareeqa poochein.|وارڈن سے رپورٹ درج کرنے کا طریقہ پوچھیں۔'],
[/mark|grade|recheck|paper|exam|result|نمبر|پرچہ|امتحان/i,'exam review|paper ka review|امتحان پر نظرثانی','Note the course, assessment and specific concern.|Course, paper aur masla note karein.|کورس، پرچہ اور مسئلہ نوٹ کریں۔','Ask the examination office which reviews are available and whether a form or fee applies.|Exam office se review ke options, form aur fees ke baare mein poochein.|امتحانی دفتر سے نظرثانی کے طریقے، فارم اور فیس کے بارے میں پوچھیں۔'],
[/rights?|huqooq|haqooq|polic|حقوق|پالیسی/i,'student rights|talaba ke huqooq|طلبہ کے حقوق','Identify the decision or rule you need explained.|Jis faislay ya rule ki wazahat chahiye usay note karein.|جس فیصلے یا ضابطے کی وضاحت چاہیے اسے نوٹ کریں۔','Ask student affairs for the current written policy and the review process.|Student affairs se mojooda policy aur review ka tareeqa maangein.|طلبہ امور کے دفتر سے موجودہ پالیسی اور نظرثانی کا طریقہ مانگیں۔'],
[/complaint|shikayat|grievance|شکایت/i,'complaints|shikayat|شکایت','Write down what happened and the outcome you want.|Kya hua aur aap kya hal chahte hain, likh lein.|واقعہ اور مطلوبہ حل لکھ لیں۔','Check the complaint form before submitting. Keep your tracking number.|Submit karne se pehle form check karein aur tracking number sambhal lein.|جمع کرنے سے پہلے فارم دیکھیں اور ٹریکنگ نمبر محفوظ رکھیں۔']
];
const prompts=['Ask for a written reply.|Likhit jawab maangein.|تحریری جواب مانگیں۔','Keep a copy of your request.|Apni darkhwast ki copy rakh lein.|درخواست کی نقل محفوظ رکھیں۔','Confirm any deadline with the relevant office.|Aakhri tareekh ki tasdeeq mutaliqa office se karein.|آخری تاریخ کی تصدیق متعلقہ دفتر سے کریں۔'];
// The only model output used is an index into the approved list above.
const choices=new Map();
let after=0;
async function pick(n){
 const key=process.env.GROQ_API_KEY?.trim();
 if(!key)return null;
 if(choices.has(n))return choices.get(n);
 if(Date.now()<after)return null;
 after=Date.now()+5000;
 try{
 const r=await fetch('https://api.groq.com/openai/v1/chat/completions',{method:'POST',redirect:'error',signal:AbortSignal.timeout(7000),headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},body:JSON.stringify({model:'openai/gpt-oss-20b',reasoning_effort:'low',max_completion_tokens:500,messages:[{role:'user',content:'Choose the best next step for '+t(topics[n][1],0)+' after '+t(topics[n][3],0)+' Return only the index 0, 1 or 2. '+prompts.map((s,i)=>i+': '+t(s,0)).join(' ')}]})});
 if(!r.ok){console.warn('Groq HTTP',r.status);return null}
 const v=(await r.json()).choices?.[0]?.message?.content?.trim();
 if(/^[012]$/.test(v)){choices.set(n,+v);return +v}
 }catch{console.warn('Groq unavailable')}
 return null;
}
module.exports=(db,save)=>async(req,res,next)=>{
 const b=req.body||{},q=typeof b.question==='string'?b.question.trim():'';
 if(!q||q.length>1000)return res.status(400).json({success:false,message:'Check question length.'});
 if(/status|track|history|#\d/i.test(q))return next();
 const prev=Number.isInteger(b.lastTopic)&&topics[b.lastTopic]?b.lastTopic:-1;
 const draft=/draft|write (a )?(complaint|letter)|application likh|likh (do|dein)|درخواست لکھ|مسودہ/i.test(q);
 let n=topics.findIndex(x=>x[0].test(q));
 const follow=/next|phir|aur kya|agla|us ka|iska|is ka|draft|مزید|اگلا|مسودہ|پھر|deadline|what now|policy link/i.test(q);
 if(prev>=0&&((draft&&(n===8||n<0))||(follow&&(n<0||n===7))))n=prev;
 const lang=['en','roman','ur'].indexOf(b.guideLang);
 const i=lang>=0?lang:/roman urdu/i.test(q)?1:/[\u0600-\u06ff]|\bin urdu\b/i.test(q)?2:/\b(meri|mera|mujh\w*|kia|kya|kaise|kes[ae]y?|kr\w*|kar\w*|hai\w*|haa|hnn|ki|ka|ke|ko|mein|bta\w*|bata\w*|shikayat|huqooq|hazri|likh|phir)\b/i.test(q)?1:follow&&[0,1,2].includes(b.lastLang)?b.lastLang:0;
 const L=s=>t(s,i);
 const reply=(text)=>{const json=res.json.bind(res);res.json=data=>json({...data,guideTopic:n,guideLang:i});return save(req,res,q,text,{guideTopic:n,guideLang:i})};
 if(n<0&&draft)n=8;
 if(n<0)return reply(L('Which topic? Attendance, fees, grades, safety, privacy, scholarships, hostel, rights or complaints?|Kis baare mein madad chahiye? Hazri, fees, marks, hifazat, privacy, scholarship, hostel, huqooq ya shikayat?|کس بارے میں مدد چاہیے؟ حاضری، فیس، نمبر، تحفظ، رازداری، وظیفہ، ہاسٹل، حقوق یا شکایت؟'));
 const row=topics[n], title=L(row[1]);
 if(draft)return reply([
 'Subject: Request for review — '+title+'\n\nDear Sir/Madam,\nPlease review the following issue in [course/department] on [date]: [brief facts]. I request [desired outcome]. Please confirm receipt and advise on the next steps.\n\nThank you,\n[Name]',
 'Mauzu: '+title+' ke baare mein darkhwast\n\nAssalam o Alaikum,\n[Course/department] mein [tareekh] ko yeh masla pesh aaya: [mukhtasar tafseel]. Meri darkhwast hai ke is ka jaiza le kar [matlooba hal] par ghour karein. Barah-e-karam darkhwast milne ki tasdeeq aur agla qadam bata dein.\n\nShukriya,\n[Naam]',
 'موضوع: '+title+' کے بارے میں درخواست\n\nالسلام علیکم،\n[کورس یا شعبہ] میں [تاریخ] کو یہ مسئلہ پیش آیا: [مختصر تفصیل]۔ براہ کرم جائزہ لے کر [مطلوبہ حل] پر غور کریں۔ درخواست موصول ہونے کی تصدیق کریں اور اگلا مرحلہ بتائیں۔\n\nشکریہ،\n[نام]'][i]);
 if(follow&&prev===n&&!/policy link/i.test(q))return reply(L("Ask the office in writing about the next step and any deadline. Use Draft to prepare your request.|Office se likhit mein agla qadam aur aakhri tareekh poochein. Darkhwast banane ke liye Draft dabayein.|دفتر سے تحریری طور پر اگلا مرحلہ اور آخری تاریخ پوچھیں۔ درخواست کے لیے Draft دبائیں۔")); const ai=await pick(n);
 let out=L(ai===null?'Standard guide|Aam rehnumai|عام رہنمائی':'AI-assisted guide|AI ki madad se|اے آئی کی مدد سے')+' · '+title+'\n\n1. '+L(row[2])+'\n2. '+L(row[3])+'\n3. '+L(prompts[ai??2]);
 try{
 const term=['attend','fee','harass','scholar','privacy','hostel','exam','rights','complaint'][n];
 const [rows]=await db.query('SELECT title,source_url FROM policies WHERE title LIKE ? OR category LIKE ? ORDER BY updated_at DESC LIMIT 2',['%'+term+'%','%'+term+'%']);
 for(const p of rows){
 if(!URL.canParse(p.source_url))continue; const url=new URL(p.source_url);
 if(url.protocol==='https:'&&!url.username&&!url.password&&url.hostname==='multanust.edu.pk'||url.protocol==='https:'&&!url.username&&!url.password&&url.hostname.endsWith('.multanust.edu.pk')){
 out+='\n\n'+L('Related policy (check the source)|Mutaliqa policy (source check karein)|متعلقہ پالیسی (ماخذ دیکھیں)')+': '+String(p.title).replace(/[<>\r\n]/g,' ')+'\n'+url.href;
 }
 }
 }catch{}
 return reply(out);
};
