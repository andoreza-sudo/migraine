const M=require('../core.js');let bad=0;
const A2=(id,s,e)=>{const g=M.answer(s,M.Q.find(q=>q.id===id));if(g!==e){bad++;console.log('FAIL ans',id,s,e,g)}};
const t=(k,s,e)=>{const v=M.parse(s,k,[{name:'Magnesium',cls:'p'}]);for(const x in e){if(JSON.stringify(v[x])!==JSON.stringify(e[x])){bad++;console.log('FAIL',JSON.stringify(s),x,'want',e[x],'got',v[x])}}};
t('m',"I slept about six and a half hours but I kept waking up my neck is stiff and no headache",{sleep:6.5,sq:1,sym:['neck']});
t('m',"went to bed at 10:30 and woke up at 6 slept pretty well no headache no migraine",{sleep:7.5,sq:3,kind:'none'});
t('m',"I woke up with a migraine it's about a seven out of ten and I'm nauseous took a sumatriptan",{kind:'mig',pain:7,sym:['nausea'],start:'night',meds:['Sumatriptan (Imitrex)']});
t('m',"Didn't sleep well. Got 5 hours. Head feels fine.",{sleep:5,sq:1,kind:'none'});
t('m',"slept okay about eight hours",{sleep:8,sq:2});
t('n',"no headache today but I was dizzy and nauseous all afternoon",{kind:undefined,sym:['nausea','dizzy']});
t('n',"I had a body migraine no headache dizzy and my stomach hurt started around 3 took Excedrin and it helped a little stress was 8 out of 10 skipped lunch two coffees no alcohol",{kind:'body',sym:['dizzy','belly'],start:'pm',meds:['Excedrin'],relief:1,stress:3,skip:1,caf:2,alc:0,pain:undefined});
t('n',"good day no migraine not stressed ate three meals plenty of water one coffee and a glass of wine went for a walk took my daily medicine",{kind:'none',stress:1,skip:0,water:3,caf:1,alc:1,move:1,prev:1});
t('n',"Bad migraine started at 2 pm. Pain got up to an 8. I was in bed all day. Took Tylenol and Imitrex, didn't help. On my period. Forgot my daily pills",{kind:'mig',pain:8,start:'pm',dis:3,relief:0,period:1,prev:0});
t('n',"little bit stressed didn't skip any meals had chocolate and bacon and somebody's perfume was awful no nausea or dizziness",{skip:0,food:['choc','meat'],expo:['odor'],sym:undefined});
t('n',"i did not have a headache or a migraine i didn't drink any alcohol or coffee",{kind:'none',alc:0,caf:0});
t('n',"it was a really stressful day I didn't eat lunch and didn't drink enough water I missed my topiramate",{stress:3,skip:1,water:1,prev:0});
t('n',"had a headache took two advil it went away worked out at the gym",{kind:'head',meds:['Ibuprofen (Advil)'],relief:3,move:1});
t('n',"migraine lasted 4 hours the light hurts and I couldn't think I took my magnesium",{kind:'mig',sym:['light','fog'],prev:1,pain:undefined});
t('n',"no stress at all, three cups of coffee, 8 glasses of water",{stress:1,caf:3,water:3});
t('m',"I got maybe 7 hours of sleep and it was a good night. No pain, I'm yawning a lot",{sleep:7,sq:3,sym:['yawn']});
t('a',"it's starting now right side pain about a 6 and I see zigzags I took ubrelvy",{pain:6,sym:['aura'],meds:['Ubrelvy']});
t('n',"my period ended yesterday I didn't take anything",{period:0,meds:[]});
const A=(id,s,e)=>{const q=M.Q.find(q=>q.id===id),g=M.answer(s,q);if(JSON.stringify(g)!==JSON.stringify(e)){bad++;console.log('FAIL ans',id,s,e,g)}};
A('sleep','six',6);A('sleep','about seven and a half hours',7.5);A('sq','pretty bad',1);A('kind','no',"none");A('kind','just a headache','head');A('skip','nope',0);A('stress','really high',3);A('sym','no',[]);A('caf','one',1);A('alc','none',0);A('prev','yes I did',1);A('dis','a lot',2);A('relief','not at all',0);A('start','this morning','am');A('water','plenty',3);A('period','yes',1);
t('a','its a six no more like an eight behind my right eye throbbing',{pain:8});t('a','its like a nine',{pain:9});t('a','light is killing me',{sym:['light']});
t('a','took a soma trip tan',{meds:['Sumatriptan (Imitrex)']});t('a','i took my summer trip tan and and two excedrin',{meds:['Sumatriptan (Imitrex)','Excedrin']});t('n','a rise a trip tan at three am and my propane all oh',{meds:['Rizatriptan (Maxalt)'],prev:1});
t('m','slept like maybe four hours no five',{sleep:5});t('m','fell asleep at like two woke up at seven',{sleep:5});t('m','slept like a baby',{sq:3});
t('a','started um around one no wait it was after lunch like one thirty',{start:'pm'});t('a','cant stand noise lights smells everything',{sym:['light','sound','smell']});t('a','feel sick havent thrown up',{sym:['nausea']});
t('a','just dizzy and my necks stiff and im freezing',{sym:['dizzy','neck','temp']});t('n','coffee just the one no two',{});t('n','so stressed and hardly drank anything',{water:1,stress:3});t('m','head feels like cotton wool',{sym:['fog']});
t('n','it hit like a thunderclap',{expo:undefined});t('n','it was a 5 minute walk and it was a 3 hour drive',{pain:undefined});t('n','kind of stressful day',{});
t('m','my son was up at two with a headache so I had to give him Tylenol but I slept okay no headache or anything',{kind:'none',meds:undefined,sq:2});
t('n','last week I had a migraine on Tuesday but nothing today',{kind:'none'});t('m','I think the migraine is gone',{kind:'none'});t('m',"my husband's snoring did not help",{relief:undefined});
t('n','my daughter threw up at school',{sym:undefined});t('n','my husband had like three beers and I had one glass of wine',{alc:1});t('n','my mom has migraines too she took her Excedrin and it went away I just had a small headache',{kind:'head',meds:undefined,relief:undefined});
t('n','two coffees this morning and another one around three',{caf:3});t('m','went to bed at ten thirty and up at six',{sleep:7.5});t('n','took advil it kinda helped',{relief:1});t('n','bad one it was like a seven today',{pain:7});
t('m','probably six and a half hours',{sleep:6.5});t('n','had one of those body ones again it came on around lunch took my maxalt and it knocked it right out',{kind:'body',start:'pm',relief:3,meds:['Rizatriptan (Maxalt)']});
t('n','zero alcohol took a walk drove two hours the lights at the store were so bright',{alc:0,move:1,expo:['bright','travel']});t('n','I felt like I was gonna throw up and my stomach is off',{sym:['nausea']});
t('m','no pain no nothing',{kind:'none'});t('m','I skipped breakfast',{skip:1});t('n','went for a walk with my husband no headache',{move:1,kind:'none'});t('n','the doctor said I might have vestibular migraines but today was fine no migraine',{kind:'none'});
t('n','I had a migraine all day and my kids were loud and I was in bed all day',{kind:'mig',dis:3});t('n','I took care of my son and then my head was pounding',{kind:'head'});
if(M.parse('yesterday was fine no migraine no headache right now I have a headache','n',[],1).kind!=='none'){bad++;console.log('FAIL back')}
t('n','took my blue pill for a sharp pain',{food:undefined});t('n','had some blue cheese',{food:['cheese']});
t('n',"today was fine. at a mile and migraine today slept 6 hours. General stress last day. I felt pretty good. took some Advil and it stopped. my rescue medicine sometimes. 6:00 p.m. caffeine I had two cups of coffee yes I skipped tomato had no alcohol. exercise to little. no. no weird smells water did not drink a lot. cheese no take out. migraine started around 8:00. no. ate some chocolate. Macarena had was six out of 10. add cereal for breakfast and peanut butter and jelly for lunch",{kind:'mig',pain:6,sleep:6,stress:1,meds:['Ibuprofen (Advil)'],relief:3,caf:2,alc:0,move:0,water:1,skip:1,food:['choc','nuts'],expo:[]});t('n','water good. exercise none. alcohol no. stress high. no headache',{water:3,move:0,alc:0,stress:3,kind:'none'});t('n','drank water no coffee went for a walk',{water:undefined,caf:0,move:1});t('n','took a two hour nap no headache',{sleep:undefined});t('n','tired of working ten hours no migraine',{sleep:undefined});
t('n','drank about forty ounces of water',{water:2});t('n','two bottles of water',{water:2});t('n','water i had five glasses',{water:2});t('n','had a half gallon of water',{water:3});t('n','water was fine had two cups of coffee',{water:undefined,caf:2});t('m','I got no sleep',{sleep:0,sq:1});A2('water','five glasses',2);A2('water','20 ounces',1);A2('water','a lot',3);
const R=(s,e)=>{if((M.redFlag(s).length>0)!==e){bad++;console.log('FAIL flag',s,e)}};
R("my left arm went numb",true);R("no weakness and no fainting",false);R("this is the worst headache of my life",true);R("neck stiff and I have a fever",true);R("my left arms gone all tingly and i cant um words are hard",true);R("left side of my face feels kinda droopy",true);R("it was like a thunderclap",true);R("tired side by side with my kids",false);R("my right arm just went dead all of a sudden I can't lift my cup",true);R("it feels like an elephant's sitting on my chest and I can't catch my breath",true);R("I'm dead tired",false);R("my foot fell asleep",false);R("this headache is killing me",false);R("work was killing me and I could just die of embarrassment",false);R("some days I just don't want to be here anymore",true);R("my words keep coming out all garbled",true);R("no chest pain",false);R("my dad had chest pain",false);
t('n','my sister Deb gets the bad headaches with the zigzag lights but I never do',{kind:undefined,sym:undefined});t('n',"pain was a seven. no it was more like a six actually",{pain:6});t('n',"my daughter's been throwing up all night poor thing",{sym:undefined});t('n',"if I get dizzy again I'm gonna call the doctor",{sym:undefined});
t('m','went to bed at nine forty five and got up at quarter to six',{sleep:8});t('m',"didn't fall asleep till midnight and was up at six",{sleep:6});t('n','no dizziness at all since lunch',{start:undefined});t('n','stomach was cramping around four and I had the runs but it went away by supper',{relief:undefined,sym:['belly']});
t('n','so woozy and the lights are bothering me',{sym:['light','dizzy']});t('n','took my topa max',{prev:1});t('n','migraine started about thirty minutes ago pain six',{kind:'mig'});t('n','pain was a 7. no coffee today',{pain:7,caf:0});R("I feel weak and tired",false);R("couldn't speak right",true);R("stiff neck no fever",false);
// statistics
const p=M.fisher(8,2,1,5);if(Math.abs(p-0.03497)>1e-4){bad++;console.log('fisher',p)}
const D=M.range(M.demo('2026-12-28',90),'2026-12-28',90),tr=M.triggers(D);
console.log(tr.filter(x=>!x.thin).slice(0,7).map(x=>`${x.name}: ${x.a}/${x.n1} vs ${x.c}/${x.n0} p=${x.p.toFixed(4)} L${x.level}`).join('\n'));
console.log('warn',M.warnings(D).filter(x=>x.level).map(x=>x.name+' '+x.p.toFixed(4)));console.log(M.trend(D),M.rescue(D),M.helped(D));
// false alarm rate: random days with no real triggers
let runs=1500,strong=0,any=0;for(let r=0;r<runs;r++){const rc={};for(let i=0;i<90;i++){const d=M.addDay('2026-12-28',-i),b=q=>Math.random()<q?1:0;rc[d]={d,m:{sleep:5+Math.random()*4,sq:1+Math.floor(Math.random()*3)},n:{kind:b(.25)?'mig':'none',stress:1+Math.floor(Math.random()*3),skip:b(.3),water:1+b(.6),alc:b(.2),caf:Math.floor(Math.random()*4),move:b(.4),prev:b(.8),period:(i%28)<4?1:0,expo:['bright','odor','noise','screen','weather'].filter(()=>b(.15)),food:['choc','cheese','meat','msg','nuts'].filter(()=>b(.15))}}}
const T=M.triggers(M.range(rc,'2026-12-28',90));if(T.some(x=>x.level===2&&x.up))strong++;if(T.some(x=>x.level&&x.up))any++}
console.log('false alarms per diary: strong',strong/runs,'any',any/runs);
if(M.logDate(new Date(2026,11,29,1,30))!=='2026-12-28'){bad++;console.log('logDate')}
console.log(bad?bad+' FAILED':'ALL PASS');
