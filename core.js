// Migraine journal: questions, speech parser and statistics. No page code here, so it can be tested alone.
(function (root) {
'use strict';
const KIND = { none: 'None', head: 'Headache only', body: 'Body migraine, no headache', mig: 'Migraine with headache', other: 'Something else' };
const RANK = { none: 0, other: .5, head: 1, body: 2, mig: 3 };
const SYM = [
  ['nausea', 'Nausea', /nause\w*|queasy|puk(?:e|ey|ish)\b(?! (?:on|in|up|all))|want to vomit|(?:poorly|sick|bad) (?:with|in) my stomach|sick to my stomach|(gonna|going to|might|could|about to) throw up|stomach( is| was|'s)?( a little| really)? (off|upset|queasy|weird)|upset stomach|(feel|feeling|felt) (really |so |very )?sick/],
  ['vomit', 'Vomiting', /(?<!want to |wanted to |gonna |going to |might |could |about to )(?:vomit\w*|threw up|throwing up|thrown up|throw up)|puked|puking|puke (?:on|in|up|all)/],
  ['light', 'Light hurts', /lights?( [a-z]+)? (bugg\w*|suck\w*|horrible|terrible)|lights? and (sounds?|noise)( both)?( are| is| were| was)? (suck\w*|bother\w*|hurt\w*|bad|awful|kill\w*|too much)|everything('s| is| was) (so |too |way too )bright|(sensitive|sensitivity) to (the )?(light|bright)|lights?( is| are)?( really)? (hurt\w*|bother\w*|sensitiv\w*)|light sensitivity|lights?( is| are| was| were| (?:in|from|on|coming) [a-z]+( [a-z]+){0,3} (?:is|are|was))?( really)? (kill\w*|awful|too much|unbearable|too bright)|(can't|cannot) (stand|take|handle) (the |any )?([a-z]+ ){0,4}lights?/],
  ['sound', 'Sound hurts', /(sounds?|noises?)( both)?( are| is| were| was)? (suck\w*|awful|too much|horrible)|every (little )?(sound|noise)|(sensitive|sensitivity) to (the )?(sound|noise)|(sounds?|noises?) (hurt\w*|bother\w*|sensitiv\w*|kill\w*)|(can't|cannot) (stand|take|handle) (the |any )?([a-z]+ ){0,4}(noise|sound)s?|everything('s| is) (so |too )?loud/],
  ['smell', 'Smells bother me', /(everything|food|coffee|perfume) (smells|smelled) (so |really )?(terrible|awful|bad|gross|horrible)|smells?( [a-z]+){0,4} (made|make|makes) it worse|smells? (are |were |is |was )?(suck\w*|awful|terrible|too much|killing)|(sensitive|sensitivity) to (the )?smells?|smells? (hurt\w*|bother\w*|made me)|(can't|cannot) (stand|take|handle) (the |any )?([a-z]+ ){0,4}smells?/],
  ['dizzy', 'Dizzy or spinning', /dizz\w*|vertigo|spinning|off balance|swimmy( headed)?|(room|everything)( is|'s| was| keeps)? (tilt\w*|spin\w*|moving|swaying)|tilting|holding (on to |onto )?the wall|woozy|wobbly|light ?headed|unsteady/],
  ['belly', 'Belly pain', /(stomach|belly|tummy|abdominal|abdomen)( was| is)?( really| very)? ?(pain|hurt\w*|ache\w*|cramp\w*)|stomachache|(stomach|belly|tummy)( [a-z']+){0,2} kill\w*/],
  ['aura', 'Vision changes', /aura|zig ?zags?|shimmer\w*|sparkl\w* (?:crap|stuff|lights?|spots)|(seeing|saw) (spots|stars|lights)|blurr\w*|blind spots?|flashing lights?|vision (went|was|got|is)/],
  ['numb', 'Numb or tingling', /numb(?!er)\w*|tingl\w*|pins and needles/],
  ['weak', 'Weakness', /weakness|(arm|leg|side|hand|face)( was| is| went| felt| feels)?( really| very)? weak|weak (on|in) (one|my)/],
  ['speech', 'Trouble speaking', /(couldn't|can't|could not|trouble|hard to|hard time|difficulty) (talk\w*|speak\w*|find\w* (my )?words)|slurr\w*|words (are|were|is) (hard|not coming|gone|jumbled)|mixing up (my )?words/],
  ['neck', 'Neck pain or stiffness', /neck(?:'?s)?( was| is| feels| felt)?( really| very| pretty)? ?(pain|hurt\w*|stiff\w*|tight\w*|sore|ache\w*|pull\w*|kill\w*|concrete|locked up|(a )?mess|bad)|(stiff|sore|tight|achy) neck/],
  ['tired', 'Very tired', /exhaust\w*|fatigue\w*|worn out|wiped out|(so|very|really|super) tired|tired|no energy|give out|drained|wore out|washed out|wrecked/],
  ['fog', 'Brain fog', /brain fog|foggy|fuzzy|cotton( wool)?|couldn't (think|concentrate|focus)|can't (think|concentrate|focus)|confus\w*/],
  ['yawn', 'Yawning', /yawn\w*/],
  ['crave', 'Cravings', /crav\w+/],
  ['mood', 'Irritable or low', /irritab\w*|cranky|moody|grumpy|feeling down|felt down|depress\w*|anxious|anxiety/],
  ['ache', 'Body aches', /body ache\w*|achy|ached? all over|(back|shoulders?|arms?|legs?|joints?) (hurt\w*|ache\w*|pain)/],
  ['jaw', 'Sore jaw or teeth grinding', /jaws?(?:'?s| was| is| feels| felt)?( really| very| all| so| a little)? ?(sore|hurt\w*|ache\w*|achy|aching|tight\w*|pain\w*|clench\w*|stiff\w*|killing)|(sore|tight|achy|stiff|clenched) jaw|(clench\w*|grind\w*|ground) (my )?(teeth|jaw)|teeth (are |were )?(hurt\w*|sore|ache\w*|grinding)/],
  ['dry', 'Dry mouth', /(mouth|throat)(?:'?s| was| is| feels| felt)?( really| very| all| so| super)? ?dry|dry mouth|cotton mouth|mouth (like|full of) (cotton|sand)/],
  ['snore', 'Snoring or gasping', /snor(?:e|ed|es|ing)\b|(woke up |woke |wake up )(gasping|choking)|gasping for (air|breath)|stopped breathing/],
  ['temp', 'Chills or hot flushes', /chills|shiver\w*|freezing|hot flash\w*|sweat\w*|clammy/]
];
// cls: t = 10-day group (triptans, opioids, combination pills), s = 15-day group (simple painkillers), o = no set day limit, p = preventive
const MEDS = [
  ['Sumatriptan (Imitrex)', 't', /(?:suma|soma|some a|summer|sue ?ma|zuma|sumo) ?trip ?(?:t[aeiou]n|tam|tent|ton)s?|imitrex|im a trex/], ['Rizatriptan (Maxalt)', 't', /(?:riza|risa|rise a|rise of|rizza|resa) ?trip ?(?:t[aeiou]n|tam|tent|ton)s?|max ?alt/],
  ['Eletriptan (Relpax)', 't', /(?:ele|ella|ellie|el a|elly) ?trip ?(?:t[aeiou]n|tam|tent|ton)s?|rel ?pax/], ['Zolmitriptan (Zomig)', 't', /(?:zolmi|zol me|soul me|zolme) ?trip ?(?:t[aeiou]n|tam|tent|ton)s?|zomig/],
  ['Naratriptan', 't', /(?:nara|nora|narrow) ?trip ?(?:t[aeiou]n|tam|tent|ton)s?|amerge/], ['Excedrin', 't', /exced?rin|exedrin|ex said rin|except ran|excess? ?rin|ex ?a?drin|excederin|ex ?cedrin/],
  ['Fioricet (butalbital)', 't', /fioricet|butalbital/], ['Opioid pain pill', 't', /tramadol|hydrocodone|oxycodone|codeine|norco|percocet|vicodin/],
  ['Ibuprofen (Advil)', 's', /ibuprofen|advil|motrin/], ['Naproxen (Aleve)', 's', /(?:na|now|nap|knee|new) ?pro(?:x|ks|cks)\w+|aleve/],
  ['Acetaminophen (Tylenol)', 's', /tylenol|acetaminophen|paracetamol/], ['Aspirin', 's', /aspirin/],
  ['Ubrelvy', 'o', /ubrelvy|ubrogepant|(?:you|u) ?brel ?v\w+/], ['Nurtec', 'o', /nurte[ck]h?|nur tech?|new tech?|rimegepant/], ['Nausea medicine', 'o', /zofran|ondansetron|reglan|phenergan|promethazine/]
];
const PREV = /propranolol|propranalol|propane? all|propanol\w*|top(?:a|era|ira) ?mate?|top ?a max|amy? ?trip ?t\w+|metoprolol|topiramate|topamax|to pyramid?|a ?jovy|amitriptyline|nortriptyline|ajovy|aimovig|emgality|qulipta|vyepti|candesartan|valproate|depakote|venlafaxine/;
const FOOD = [['choc', 'Chocolate', /chocolate/], ['cheese', 'Aged cheese', /(aged|blue|sharp|pimento) cheese|parmesan|cheddar|brie|gouda|feta|cheese board/], ['meat', 'Processed meat', /bacon|hot ?dogs?|deli meat|lunch ?meat|salami|pepperoni|sausage|ham\b/], ['msg', 'Takeout or MSG', /msg|takeout|take out|chinese food|fast food|ramen/], ['citrus', 'Citrus', /oranges?\b|grapefruit|lemons?|citrus/], ['nuts', 'Nuts', /\bnuts\b|peanuts?|peanut butter|almonds?/], ['sweet', 'Artificial sweetener', /diet (coke|soda|pepsi)|aspartame|sweetener|sugar free/]];
const EXPO = [['bright', 'Bright light or glare', /glare|lights?( [a-z]+){0,5} (so|too|really) bright|bright (light|lights|sun|store|screen)s?|fluorescent/], ['odor', 'Strong smell or smoke', /diesel|sealer|epoxy|paint thinner|exhaust|(smell\w*|fumes?|breathing)( of| from| in)?( the| that| all that)? paint|paint(ing)?( [a-z]+){0,3} (fumes?|smell\w*|stinks?|stunk)|fume|perfume|cologne|fumes|smoke|(?:strong|weird|bad) smells?|candles?|cleaning (chemicals|products)/], ['noise', 'Loud noise', /loud/], ['screen', 'Long screen time', /(screen|computer|phone) (all day|time)|all day (on|at) (the|my) (computer|screen|phone)/], ['travel', 'Travel', /travel\w*|flew|flight(?! of)|long drive|drove (for )?\d+ hours?|road trip/], ['weather', 'Storm or big weather change', /storm\w*|thunder(?!clap)\w*|weather (chang\w*|shift\w*)|(cold|warm) front/]];
const FEELS = [['side', 'On one side', /(?<!other )(?<!(?:vision|eyes|mouth|face|lights)\b[^.]{0,30})\b(?:one|left|right) side\b(?! of (?:my |the )?(?:face|body|neck|back|chest|road|street))(?! (?:(?:went|is|was|feels|felt|got|has gone) )?(?:numb|weak|tingl|limp|heavy))|one sided|behind (?:my |the |one )?(?:left |right |one )?eye\b|(?:left|right) temple\b/], ['throb', 'Throbbing or pounding', /throb\w*|pound(?:s|ed|ing)\b|pulsing|pulsat\w*/], ['move', 'Worse when I move', /worse (?:when(?:ever)? |if |with |every time )(?:i |i'm )?(?:\w+ )?(?:mov\w*|walk\w*|bend\w*|climb\w*|stairs|stand\w*|activity|exercise)|(?:moving|movement|walking|stairs|bending)( [a-z]+){0,3} (?:makes|made|make) it (?:so much |a lot )?worse|hurts? to move/], ['press', 'Pressure or a tight band', /tight band|(?:head|skull) (?:is |was |feels |felt )?(?:in a vise|squeez\w*|full of pressure)|pressure (?:in|on|around|behind) (?:my |the )?(?:head|eyes?|forehead|sinus\w*)|(?:feels|felt)( like)? (?:a lot of )?pressure/]];
const FN = "(?:fine|good|great|ok|okay|normal|alright|all right|well|perfect|clear)\\b";
const BODYOK = new RegExp("\\bbody(?:'s| is| was| feels| felt| feel| has| had| seems| seemed)?(?: been| feeling| just| pretty| perfectly| totally| completely| all| actually| really| still| mostly| like| doing)* " + FN + "(?! (?:migraine|until|till|but|except))"
  + "|\\b(?:no|not any|any|zero|without)(?: other| real| bad| weird| physical| bodily| extra)* (?:symptoms?|body (?:aches?|pains?|issues?|problems?|symptoms?|stuff|anything))(?= ?(?:[.,]|$)| (?:today|this|last|tonight|at|for|in|and|no|i|my|or|really|whatsoever|all|either))"
  + "|\\bnothing(?: really| wrong| going on| bad| weird| unusual| different| to report| much| hurts?| hurting)* (?:in|with|on|for|about) (?:my |the )?(?:body|rest of my body)\\b|\\bbody(?: part| wise| stuff| symptoms?)?(?: i(?: have| had| felt)?| is| was)? (?:nothing|none|nope|no)\\b(?! (?:good|bad|fun))|\\b(?:didn't|did not|don't|do not) (?:feel|notice|have) (?:anything|any)(?: [a-z]+){0,3} (?:in|with) (?:my |the )?body\\b|\\bbody\\b[^.]{0,25} (?:didn't|did not|don't|do not|haven't) (?:have|had|feel|notice) (?:any|anything)"
  + "|\\b(?:otherwise|everything else|the rest of me|rest of my body)(?: i)?(?:'m| am|'s| is| was| feels?| felt)?(?: just| all| pretty| feeling)* " + FN + "|\\b(?:felt|feel|feeling|i'm|was)(?: just| pretty)? (?:fine|good|great|ok|okay|normal) otherwise\\b");
const odd = v => !!v.limb || (v.sym || []).some(s => ['aura', 'numb', 'weak', 'speech'].includes(s));
const WITH = [['pain', 'Pain or aching', /$^/], ['weak', 'Weak or heavy', /$^/], ['numb', 'Numb or tingling', /$^/], ['effort', 'Came on with effort, like stairs', /$^/], ['chest', 'Chest pain or pressure', /$^/], ['breath', 'Short of breath', /$^/], ['sweat', 'Sweating or clammy', /$^/]];
const pairs = a => a.map(x => [x[0], x[1]]);
const YN = [[1, 'Yes'], [0, 'No']];
const has = (v, D) => [D && D.kind, v.kind].some(k => ['head', 'body', 'mig', 'other'].includes(k));

const lastNight = (v, D, k, id) => k !== 'n' || !D || D[id] == null; // at night, only if the morning did not cover it

// k: m = morning, n = night, a = attack happening now
const Q = [
  { id: 'sleep', k: 'mn', show: lastNight, s: 'Sleep', q: 'How many hours did you sleep?', t: 'num', o: [3, 4, 5, 6, 7, 8, 9, 10], u: ' h', g: ['3 to 5: short night', '6: a bit short', '7 to 9: what most adults need', '10 or more: long night'] },
  { id: 'sq', k: 'mn', show: lastNight, s: 'Sleep quality', q: 'How well did you sleep?', o: [[1, 'Badly', 'Up a lot, or couldn\'t fall asleep'], [2, 'OK', 'Woke once or twice'], [3, 'Well', 'Slept through and felt rested']] },
  { id: 'kind', k: 'mna', s: 'Migraine', q: { m: 'Any migraine or headache, now or overnight?', n: 'Did you have a migraine or headache today?', a: 'What kind is it?' }, o: Object.entries(KIND).filter(x => x[0] !== 'other') },
  { id: 'pain', k: 'mna', s: 'Pain', q: 'How bad is the pain at its worst, from 0 to 10?', t: 'num', o: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10], u: '/10', show: v => has(v), g: ['1 to 3: mild, can ignore it', '4 to 6: moderate, hard to ignore', '7 to 9: severe, can\'t do much', '10: the worst imaginable'] },
  { id: 'start', k: 'mna', s: 'Started', q: 'When did it start?', o: [['night', 'Overnight', 'Or woke up with it'], ['am', 'Morning', 'Before noon'], ['pm', 'Afternoon', 'Noon to 5'], ['eve', 'Evening', 'After 5']], show: v => has(v) },
  { id: 'dur', k: 'mn', s: 'Lasted', q: 'How long has it lasted, or how long did it last?', o: [[0, 'Still going'], [1, 'Under 1 hour'], [2, '1 to 4 hours'], [3, '4 to 24 hours'], [4, '1 to 3 days'], [5, 'Over 3 days']], show: v => has(v), g: ['If you slept it off, count until you woke up without it', 'More than 3 days without a break: call your doctor'] },
  { id: 'feel', k: 'mna', s: 'Head pain', q: 'What does the head pain feel like?', t: 'multi', o: pairs(FEELS), show: v => v.kind === 'head' || v.kind === 'mig' },
  { id: 'sym', k: 'mna', s: 'Body', q: { m: 'What do you notice in your body this morning?', n: 'What did your body feel today?', a: 'What else do you feel?' }, t: 'multi', o: pairs(SYM) },
  { id: 'meds', k: 'mna', s: 'Rescue medicine', q: 'Did you take anything to stop it?', t: 'multi', o: null, show: (v, D) => has(v, D) || (v.meds && v.meds.length) },
  { id: 'relief', k: 'mna', s: 'Relief', q: 'How much did the medicine help?', o: [[0, 'Not at all', 'No change'], [1, 'A little', 'Took the edge off'], [2, 'Mostly', 'Still there, but manageable'], [3, 'It stopped it', 'Completely gone']], show: (v, D) => (v.meds && v.meds.length) || (D && D.meds && D.meds.length) },
  { id: 'pf', k: 'mn', s: '2 hours after medicine', q: 'Were you pain-free, or symptom-free, 2 hours after the medicine?', o: [[1, 'Yes, and it stayed gone'], [2, 'Yes, but it came back'], [0, 'No']], show: v => v.relief >= 2 && !!(v.meds && v.meds.length) },
  // asked only on a day with a one-sided, vision, speech or numb symptom: doctors use length and onset to tell aura from something urgent
  { id: 'ev', k: 'mna', s: 'How long that lasted', q: 'You mentioned vision, speech, numbness, or one arm, leg or side of your face. How long did that part last?', o: [[1, 'Under 5 minutes'], [2, '5 to 60 minutes'], [3, 'Over an hour'], [4, 'Still there']], show: v => odd(v) },
  { id: 'evw', k: 'mna', s: 'Along with it', q: 'What came with the arm, leg or face symptom?', t: 'multi', o: pairs(WITH), show: v => !!v.limb },
  { id: 'evs', k: 'mna', s: 'How that started', q: 'And how did it come on?', o: [[1, 'All at once'], [2, 'Built up over minutes'], [3, 'Not sure']], show: v => odd(v) },
  { id: 'dis', k: 'n', s: 'Got in the way', q: 'How much did it get in the way of your day?', o: [[0, 'Not at all', 'Did everything I planned'], [1, 'A little', 'Slower, but got it done'], [2, 'A lot', 'Did less than half, or had to lie down'], [3, 'Stopped my day', 'In bed, or missed work or plans']], show: has },
  { id: 'stress', k: 'n', s: 'Stress', q: 'How stressful was today?', o: [[1, 'Low', 'Calm, easy day'], [2, 'Medium', 'Busy or worried, but handled it'], [3, 'High', 'Tense, upset or overwhelmed']] },
  { id: 'skip', k: 'n', s: 'Skipped a meal', q: 'Did you skip a meal or eat very late?', o: YN },
  { id: 'caf', k: 'n', s: 'Caffeine', q: 'How many coffees, teas or sodas?', t: 'num', o: [0, 1, 2, 3, 4, 5], u: ' drinks', g: ['1 drink = 8 oz cup of coffee or tea, or 12 oz soda', 'A large coffee (16 oz) = 2', 'Decaf doesn\'t count'] },
  { id: 'alc', k: 'n', s: 'Alcohol', q: 'How many alcoholic drinks?', t: 'num', o: [0, 1, 2, 3, 4], u: ' drinks', g: ['1 drink = 12 oz beer, 5 oz wine or 1½ oz liquor'] },
  { id: 'prev', k: 'mn', show: (v, D, k) => k === 'm' || !D || !D.prev, s: 'Daily medicine', q: { m: 'Have you taken your daily or preventive medicine?', n: 'Did you take your daily or preventive medicine?' }, o: [[1, 'Yes'], [0, 'Missed it'], [2, "Don't have one"]] },
  { id: 'water', k: 'n', s: 'Water', q: 'How much water did you drink?', g: ['1 glass = 8 oz. A store water bottle = 17 oz, about 2 glasses.'], o: [[1, 'Not much', 'Under 32 oz: 3 glasses or fewer'], [2, 'Some', '32 to 55 oz: 4 to 6 glasses'], [3, 'Plenty', '56 oz or more: 7 glasses or more']] },
  { id: 'move', k: 'n', s: 'Exercise', q: 'Did you exercise today?', o: YN },
  { id: 'period', k: 'n', s: 'Period', q: 'Are you on your period?', o: YN, set: 'period' },
  { id: 'expo', k: 'n', s: 'Around you', q: 'Any of these today?', t: 'multi', o: pairs(EXPO) },
  { id: 'food', k: 'n', show: v => !!(v.food && v.food.length), // weak evidence, so never asked, only kept when she brings it up
    s: 'Food', q: 'Did you eat any of these today?', t: 'multi', o: pairs(FOOD) }
];
const medList = cust => (cust || []).filter(m => m.name && m.cls !== 'p').map(m => [m.name, m.cls]).concat(MEDS.map(m => [m[0], m[1]]));
function questions(kind, v, D, set) { return Q.filter(q => q.k.includes(kind) && (!q.set || set[q.set]) && !(q.id === 'prev' && (kind === 'm' && set.pn || daily(set.meds).length)) && (!q.show || q.show(v, D, kind, q.id))); }

/* ---------- speech ---------- */
const NUM = { zero: 0, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12 };
function norm(s) {
  return (' ' + s.toLowerCase().replace(/[\u2018\u2019]/g, "'") + ' ')
    .replace(/\b(can|don|didn|couldn|haven|hasn|hadn|wasn|weren|isn|doesn|won)t\b/g, "$1't").replace(/\bits\b/g, "it's").replace(/\bim\b/g, "i'm")
    // common mishearings: "had a mild migraine" arrives as "at a mile and migraine"
    .replace(/\b(at|add|hat) (?=(a|an) ([a-z]+ ){0,3}(migraine|headache|body))/g, 'had ').replace(/\bmile( and| in| the| of)? (?=migraine|headache)/g, 'mild ').replace(/\b(general|generally|a) stress ?(last|less) day/g, 'low stress day').replace(/\bstress ?(last|less)\b/g, 'low stress').replace(/\bto (little|much)\b/g, 'too $1')
    .replace(/\b(um+|uh+|(?<!the )erm?|you know|i guess)\b/g, ' ').replace(/\b(kinda|kind of|sort of)\b/g, 'a little').replace(/\blike\b(?! an? (baby|log|rock))/g, ' ').replace(/\s+/g, ' ')
    .replace(/\bone(?= (no|actually|wait))/g, '1').replace(/\bmidnight\b/g, 'twelve').replace(/\b(quarter|half|ten|five|twenty) (to|till|past|after) (one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)\b/g, (m, a, b, c) => { const n = { quarter: 15, half: 30, ten: 10, five: 5, twenty: 20 }[a], h = c === 'one' ? 1 : NUM[c], back = b === 'to' || b === 'till'; return (back ? h === 1 ? 12 : h - 1 : h) + ':' + pad(back ? 60 - n : n); })
    .replace(/\b(one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve) (thirty|fifteen|forty five)\b(?! (minutes|hours|days))/g, (m, a, b) => (a === 'one' ? 1 : NUM[a]) + { thirty: ':30', fifteen: ':15', 'forty five': ':45' }[b])
    .replace(/\b(to|too) out of (10|ten)\b/g, '2 out of 10').replace(/\bfor out of (10|ten)\b/g, '4 out of 10').replace(/\bate out of (10|ten)\b/g, '8 out of 10')
    .replace(/\b(sixteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)(?: (one|two|three|four|five|six|seven|eight|nine))?\b/g, (m, a, b) => ({ sixteen: 16, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 })[a] + (b === 'one' ? 1 : b ? NUM[b] : 0))
    .replace(/\b(zero|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)\b/g, m => NUM[m])
    .replace(/\bone(?= (and a half|out of|hours?|cups?|glass|coffee|tea|soda|beer|drink|bottle|energy|litre|liter|celsius|monster|alani|cola|coke|whole|(?:small|big|large|iced|sweet|red|white|diet|gas|hot)))/g, '1')
    .replace(/\b(a )?couple( of)?\b/g, '2').replace(/\b(\d+) from 10\b/g, '$1 out of 10').replace(/\b(\d+|one) (litres?|liters?|hours?|glass|cups?|bottles?) and (a )?half\b/g, (m, a, b) => (a === 'one' ? 1 : a) + '.5 ' + b).replace(/\b(\d+) hours?(?: and)? (\d+) minutes\b/g, (m, a, b) => Math.round((+a + b / 60) * 100) / 100 + ' hours').replace(/(\d+) and (a )?half/g, '$1.5').replace(/(\d)\s*½/g, '$1.5').replace(/\b(\d+)(?: hours?)? (?:or )?maybe (\d+\.5)\b/g, '$2').replace(/\b(\d) or (\d) hours/g, (m, a, b) => (+a + +b) / 2 + ' hours').replace(/\b(\d+)((?: [a-z]+){1,2}) no (?:wait|make that|sorry|actually) (\d+(?:\.\d+)?)\b/g, '$3$2')
    .replace(/\s+/g, ' ')
    // she corrects herself: "a six no more like an eight" means eight
    .replace(/(\d+(?:\.\d+)?)(?: hours?| out of 10| beers?| coffees?| cups?| glasses| drinks?)?,?(?: (?:no|actually|i mean|or maybe|wait)|\. no(?= it was| more| make| wait| actually))\b(?: (?:no|wait|sorry|more|maybe|actually|it's|it was|make it|make that|an?|at|probably))* (\d+(?:\.\d+)?)/g, (m, a, b) => b + ((m.match(/ (?:hours?|out of 10|beers?|coffees?|cups?|glasses|drinks?)\b/) || [''])[0]));
}
const NEG = /\b(no|0|not|never|without|none|didn't|did not|don't|do not|wasn't|weren't|isn't|haven't|hasn't|hadn't|zero|avoided|skipped the)\b/;
function neg(t, i) { // is the word at i negated? look back up to six words, stopping at a change of thought
  const w = t.slice(0, i).split(/[.,;!?]|\b(?:but|and|then|just|only|though|although|however|because|so|still|(?<!n't |not |never )(?:had|ate|took|felt)|i had|i have|i got|i took|i feel|i felt)\b/).pop().trim().split(' ').slice(-6).join(' ');
  const m = [...w.matchAll(new RegExp(NEG.source, 'g'))].pop(); if (!m) return false;
  if (m[0] === 'no' && /^ (?!(?:in|on|of|with|for|from)\b)[a-z]+(?: [a-z]+)? (?:my|there's|it's)\b/.test(w.slice(m.index + 2))) return false; // "no zigzags my right arm went heavy"
  // speech has no commas: in "no headache dizzy", the "no" belongs to the headache alone
  const mid = w.slice(m.index + m[0].length);
  return !(/head ?aches?|migraines?|pain|alcohol|caffeine|coffee|soda|\btea\b|wine|beer/.test(mid) && !/\b(or|nor)\b/.test(mid));
}
function find(t, re) { // first mention: 1 said, -1 denied, 0 absent
  let r = 0, m; const g = new RegExp('\\b(?:' + re.source + ')', 'g');
  while ((m = g.exec(t))) { if (!m[0]) { g.lastIndex++; continue; } if (!neg(t, m.index)) return 1; r = -1; }
  return r;
}
const pick = (t, list) => list.filter(x => find(t, x[2]) === 1).map(x => x[0]);

// Water in ounces: "5 glasses of water", "water about 40 ounces", "two bottles of water"
function ounces(t) {
  const U = '(ounces?|oz|glass(?:es)?|cups?|bottles?|liters?|litres?|gallons?|jugs?)', m = t.match(new RegExp('(\\d+(?:\\.\\d+)?|a half|half an?|an?) ' + U + '(?: of)? water')) || t.match(new RegExp('water (?:[a-z]+ ){0,4}?(\\d+(?:\\.\\d+)?|an?) ' + U + '\\b(?! of (?!water))'));
  if (!m) return null; const n = /half/.test(m[1]) ? .5 : /^an?$/.test(m[1]) ? 1 : +m[1], u = m[2][0]; return n * (u === 'o' ? 1 : u === 'b' ? 17 : u === 'l' ? 34 : /gal/.test(m[2]) ? 128 : u === 'j' ? 64 : 8);
}
// Leave out what she says about other people and other days: "my son had a headache", "last week I had a migraine"
const WHO = "(?:(?:my|our|the|his|her) )?(?:son|daughter|grand ?(?:son|daughter|babies|kids)|niece|nephew|cousin|room ?mate|(?:son|mother|father|sister|brother|daughter) in law|(?:my|a|the) (?:guy|crewman|foreman|buddy)|(?:husband|wife|neighbor|friend|sister|brother)'s (?:mom|mother|father|dad|sister|brother)|husband|wife|mom|mama|mother|dad|father|sister|brother|kids?|baby|boss|friend|coworker|neighbor|aunt|uncle|grandma|grandpa|boyfriend|girlfriend|teacher|dog)";
const ME = "(?=[.;!?]| but | anyway | for me| me | i | i'm | i've | i'd | today | tonight | this morning | right now | no (?:headache|migraine|spells?|trouble)|nothing | and my | my (?:head|neck|stomach|pain|period|migraine)| it was (?:just )?an? |$)";
function scrub(t, back) {
  t = t.replace(/\b(?:my |the )?[a-z]+ (?:says|said|told me|tells me|heard|hears)(?: that)? (?:me |i )(?:was |am |have been |kept )?(snor\w+|grind\w+|ground)/g, ' . i $1'); // the one symptom only other people can report
  t = t.replace(/\b(?:might|going to|gonna|will|wants to|want to) (?:start|put|try)(?: me)? (?:on )?(?:the |a |some )?[^.]*?(?=[.]| but | and |$)/g, ' . ').replace(/\b(?:i )?(?:might|probably|gonna|will) (?:have|get|drink|eat)(?:(?! i |[.]).)* tomorrow\b/g, ' . ');
  t = t.replace(/\b(?:doctor|dr|nurse|neurologist|he|she|they)\b[^.]*\basked\b.{0,200}?\bi (?:said|told (?:him|her|them)) no\b/g, ' . ').replace(/\brebound headaches?\b(?: from[^.]*?(?=[.]| but |$))?/g, ' . ').replace(/\bi(?:'m| am| might| may| will|'ll)?(?: just| def| definitely| probably| maybe)? (?:gonna|going to|getting|have|get|plan to|planning|be|bake|make|do|go|see)\b(?:(?! i |[.]).)*\btomorrow\b/g, m => /headache|migraine|hurt/.test(m) ? m : ' . ');
  const cut = re => { t = t.replace(new RegExp(re, 'g'), ' . '); };
  t = t.replace(/\b(doctor|dr|nurse|mom|husband|friend|neurologist|pharmacist)( [a-z]+)? (said|says|told|thinks|asked|wants)\b.*?(?=[.;!?]| but | anyway | today i | and i (?:slept|feel|felt|had|have|took|got)|$)/g, ' . ');
  cut("\\b" + WHO + "(?:'s)?(?: [a-z]+)? (?:been|was|is|were|are|has|had|have|got|gets|took|takes|threw|slurr\\w*|passed|hurts?|came|comes|woke|did|drank|ate|needs?|feels?|felt|keeps?|kept|also|and|snor\\w+|wouldn't|didn't|doesn't|went|gave|complain\\w*)\\b.*?" + ME);
  cut("\\b(?!i |just |also |have |finally |probably |and |really )[a-z]+ (?:has|had|got) the flu\\b.*?" + ME);
  cut("\\b(?:he|she|they)(?:'s|'re)?\\b.*?" + ME);
  cut("\\b(?:gave|give|giving|got) (?:him|her|them|" + WHO + ")\\b.*?" + ME);
  if (back) cut("\\b(?:today|right now|currently|this morning)\\b.*?(?=[.;!?]| but | yesterday | that day |$)"); // filling in an earlier day
  else {
    t = t.replace(/\b(had|got|have) (a|an|my)( [a-z]+){0,2} (migraine|headache) (yesterday|last (week|month|year|(mon|tues|wednes|thurs|fri|satur|sun)day)|the other day|\d+ (days|weeks|months) ago)/g, ' . ');
    cut("\\b(?:last (?:week|month|year|time|summer|(?:mon|tues|wednes|thurs|fri|satur|sun)day)|(?<!ended |since |from |started |finished )yesterday|the other day|\\d+ (?:days|weeks|months|years) ago|when i was|i used to)\\b.*?(?=[.;!?]| but | nothing | today | tonight | this morning | now | so far |$)");
  }
  cut("\\b(?:if|unless|in case) (?:i|it|my|this|these)\\b.*?(?=[.;!?]| but |$)");
  cut("\\b(?:tomorrow|next week|this weekend)\\b.*?(?=[.;!?]| but | today | i feel |$)");
  return t.replace(/\s+/g, ' ');
}
// these, without a headache, could be a body migraine, so the app asks instead of writing "none"
const HARD = ['nausea', 'vomit', 'light', 'sound', 'smell', 'dizzy', 'belly', 'aura', 'numb', 'weak', 'speech'];
// "my mom's left arm hurts". Not used for warnings: a drooping face matters whoever it belongs to
const THEIRS = new RegExp('\\b' + WHO + "'s (?:left |right )?(?:head|arms?|hands?|legs?|back|neck|stomach|shoulders?|face|knees?|feet|foot)\\b[^.]*?" + ME, 'g');
function parse(text, kind, cust, back, last) {
  const raw = norm(text); let t = scrub(raw, back).replace(THEIRS, ' . '), v = {}, m;
  // stress first, so "stress was 7 out of 10" is never read as pain
  if ((m = t.match(/stress\w*(?: level)?(?: was| is| at| has been)?(?: about| around| like)?(?: an?)? (\d+)(?: out of 10|\/10)?/))) { v.stress = +m[1] >= 7 ? 3 : +m[1] >= 4 ? 2 : 1; t = t.replace(m[0], ' '); }
  else if ((m = /stress\w*/.exec(t))) {
    const b = t.slice(Math.max(0, m.index - 28), m.index), a = t.slice(m.index, m.index + 40);
    v.stress = neg(t, m.index) || /\b(low|little) $/.test(b) && !/a little $/.test(b) || /^stress\w*( level)?( was| is| has been)?( about| probably| pretty| really| very| super)*( an?)? (low|fine|none|no(?= ?[.,]|$)|not (much|really|bad|today))/.test(a) ? 1 : /(a little|a bit|a bit of|some|somewhat|medium|moderate|moderately|normal) $/.test(b) || /^stress\w*( level)?( was| is| has been)?( about| probably| pretty)*( an?)? (medium|moderate|ok|okay|normal)/.test(a) ? 2 : 3;
  } else if (kind === 'n' && /nerves (all )?(worked up|shot|frayed)|in a tizzy|freaking out|overwhelmed/.test(t)) v.stress = 3;
  else if (/(?<!took it |take it )\b(relaxed|calm|relaxing|easy) (day|evening)?/.test(t) && kind === 'n') v.stress = 1;

  if (kind !== 'a' && (kind === 'm' || /\b(slept|sleep|asleep|went to bed|last night|insomnia)\b/.test(t))) {
    t = t.replace(/no sleep for me/g, ' . ');
    if ((m = t.match(/\b(?:slept|sleep|asleep|bed) from (?:about )?(\d{1,2})(?::(\d\d))?(?: ?[a-z.]+){0,3}? (?:to|until|till) (?:about )?(\d{1,2})(?::(\d\d))?/))) { const h = ((+m[3] + (+m[4] || 0) / 60) - (+m[1] + (+m[2] || 0) / 60) + 24) % 12; if (h > 1) v.sleep = Math.round(h * 2) / 2; }
    else if (kind === 'm' && (m = t.match(/(\d+(?:\.\d+)?) (?:hours? )?(?:and )?then (?:another |maybe )?(\d+(?:\.\d+)?)(?: more)? hours?/))) v.sleep = +m[1] + +m[2];
    else if ((m = t.match(/(?:that's|that would be|this is|so) (?:about |maybe )?(\d+(?:\.\d+)?) hours?\b(?! (?:of|ago|later|drive))/))) v.sleep = +m[1];
    else if ((m = t.match(/\b(?:slept|sleep|asleep|got|only)(?: [a-z']+){0,5} (\d+(?:\.\d+)?) ?(?:hours?|hrs?)/) || t.match(/(\d+(?:\.\d+)?) ?(?:hours?|hrs?)(?: of)?(?: [a-z]+)? sleep/) || t.match(/slept(?: [a-z']+){0,2} (\d+(?:\.\d+)?)\b(?! times| or \d|:| ?[ap]\.?m)/) || kind === 'm' && t.match(/\bsleep(?: was| is)?(?: [a-z]+)? (\d+(?:\.\d+)?)\b(?!:| times| ?[ap]\.?m| out)/) || t.match(/(\d+(?:\.\d+)?) hours(?: [a-z]+)? last night/))) v.sleep = +m[1];
    else if ((m = t.match(/(?:bed|asleep|sleep)(?: [a-z']+){0,4} (\d{1,2})(?::(\d\d))?(?: ?[ap]\.?m\.?)?.{0,40}?(?:woke|up|awake)(?: [a-z']+){0,3} (\d{1,2})(?::(\d\d))?/))) {
      const h = ((+m[3] + (+m[4] || 0) / 60) - (+m[1] + (+m[2] || 0) / 60) + 24) % 12; if (h > 1) v.sleep = Math.round(h * 2) / 2;
    }
    if (kind === 'm' && v.sleep == null && (m = [...t.matchAll(/(?<!lasted |for |about for )(\d+(?:\.\d+)?) ?(?:hours?|hrs?)(?! (?:of|drive|ago|later|before|migraine|headache))/g)]).length === 1 && +m[0][1] >= 2 && +m[0][1] <= 13 && !/(lasted|drove|worked|migraine|headache)( [a-z']+){0,3} \d/.test(t)) v.sleep = +m[0][1];
    if (v.sleep == null && /(didn't|did not|couldn't) (sleep at all|get any sleep)|no sleep(?! (issues|problems|trouble))|zero hours|up all night/.test(t)) { v.sleep = 0; v.sq = 1; }
    if (kind === 'm' && v.sleep == null && (m = t.match(/(?:^|[.,]) ?(?:about |maybe |got |like )*(\d(?:\.\d+)?|1[0-2])(?: ish)?(?: maybe)? ?(?=[.,](?!\d)|$| feeling| no\b)/)) && +m[1] >= 3 && !/headache|(?<!no )migraine|pain/.test(t.slice(0, m.index))) { v.sleep = +m[1]; t = t.replace(m[0], ' . '); }
    if (v.sleep > 18) delete v.sleep;
    if (/(skipped|missed|didn't eat|didn't have) (my )?breakfast/.test(t)) v.skip = 1;
    if (/(didn't|did not|couldn't|could not|barely|hardly) (really |even )?sleep(?! but)|(barely|hardly) slept|didn't get (much|enough|any) sleep|toss(ed|ing)|restless|(kept|keep) waking|woke up (a lot|a bunch|several|all night|\d+ times|many)|slept (really |very |pretty |so |a little )?(bad|badly|poor|poorly|terribl\w+|awful|horribl\w+|rough)|sleep was (really |very |pretty |so )?(bad|poor|terrible|awful|horrible|rough)|(bad|poor|terrible|awful|horrible|rough) (night|sleep|night's sleep)|insomnia|hours? (very |really |pretty )?(badly|poorly|terribly)\b|not (much|enough) sleep|not (a |great |the )?(good|great|best)( [a-z]+)? (night|sleep)|not great sleep|slept like (crap|garbage|hell)|poorly night|up and down|scared to go to sleep|couldn't go back to sleep/.test(t)) v.sq = 1;
    else if (/hours? (just |about |pretty )?(ok|okay|fine|alright|all right|so so)\b|slept (just |about )?(ok|okay|alright|all right|so so|fair|not bad|decent\w*)|sleep was (ok|okay|alright|all right|so so|fair|not bad|decent)/.test(t)) v.sq = 2;
    else if (/(slept|rested) (really |very |pretty |right |real |so )*(well|good|great|fine|a baby|like a (?!dead)|like a|hard)|slept (all|straight) (night|through)|hours? (really |very |pretty )?(good|great|solid)\b|sleep was (really |very |pretty )?(good|great|fine)|(good|great) (night|sleep|night's sleep)/.test(t)) v.sq = 3;
  }

  const sym = pick(t, SYM); if (sym.length) v.sym = sym; else if (BODYOK.test(t)) v.sym = []; // "my body felt fine" is an answer, not a blank
  const over = kind === 'm' && /(migraine|headache)(?:'s| is| was)? (?:finally |all |totally |mostly )?(gone|over)/.exec(t); if (over) t = t.replace(over[0], ' ');
  const mg = find(t, /migraines?/), hd = find(t, /head ?aches?|head(?:'s| is| was| has been| feels)?(?: still| just| really| already| a little| been| starting to| started to)* (?:hurt\w*|pound\w*|throb\w*|kill\w*|split\w*|pain(?:ing|s)|ach(?:e|es|ing)|bang\w*|started)|head pain|head (?:is |was |now |only |still |about |maybe )*\d+\b/);
  const aura = find(t, /aura|zig ?zags?|shimmer\w*|sparkl\w* (?:crap|stuff|lights?|spots)/) === 1, LASTED = /\bstill (have|got|got it|here|there|going|hurting|not gone)|never (really )?left|same (as yesterday|thing as yesterday|one)|(it's|it is|is) back( again)?\b|back again|\bday \d\b|(won't|wouldn't|hasn't|didn't) (quit|go away|let up|left|gone away)/;
  const FINE = /\bhead(?:'s| is| was| has been| feels| felt| did| stayed)?(?: totally| completely| all| just| perfectly| still| pretty| feeling| feels| been| actually)* (fine|good|clear|ok|okay|great|normal|quiet)\b|no head (stuff|trouble|problems?|issues)|no (spells?|attacks?|trouble with my head|aches or pains)|nothing (wrong|hurts?|pains?|to report|hurting)|not a thing wrong|head didn't (bother|hurt)/;
  const silent = /(body|silent|stomach|abdominal|vestibular) migraines?/.test(t) && mg === 1, bodyOne = /(?:those |my |the |a )(?:usual )?(?:body|belly|vertigo|stomach|dizzy) (?:one|ones|kind|type)\b/.test(t);
  if (bodyOne && hd !== 1) v.kind = 'body';
  else if (mg === 1) v.kind = silent && hd !== 1 || hd === -1 ? 'body' : 'mig';
  else if (aura) v.kind = hd === 1 ? 'mig' : 'body'; // vision aura is a migraine sign with or without pain
  else if (hd === 1) v.kind = 'head';
  else if (last && RANK[last] >= 1 && LASTED.test(t) && !FINE.test(t)) v.kind = last;
  else if (mg === -1) v.kind = 'none';
  else if ((hd === -1 || FINE.test(t)) && !sym.some(x => HARD.includes(x)) || /(headache|migraine|pain) free/.test(t)) v.kind = 'none';
  else if (over) v.kind = 'none';
  else if (!sym.length && hd !== -1 && /\b(nothing|not a thing) (today|last night|this morning|at all)|no pain(?! (?:pill|med))|all clear|\bi'm (just )?(fine|good|all right)( myself)?(?= ?[.]|$)/.test(t)) v.kind = 'none';
  // "no headache" plus body symptoms stays open on purpose: the app asks whether it was a migraine

  const ps = [...t.matchAll(/(\d+)(?:\.\d)? ?(?:out of 10|\/ ?10)/g), ...t.matchAll(/(?:pain|headache|migraine|head|hurts?)(?: level| scale)?(?: (?:is|was|at|of|about|around(?= an? )|like|an?|got|up|to|now|probably|maybe|currently|right)){1,5} (\d+)(?! ?(?:hours?|hrs?|am|pm|a\.m|p\.m|o'clock|times|days?|minutes?|:|\.\d))/g), ...t.matchAll(/\b(?:it's|it is|it was|now|still|up to|got to)(?: (?:about|around|now|still|probably|maybe|at|to))*(?: an?| at) (\d+)(?![\d:.]| ?(?:hours?|hrs?|am|pm|o'clock|times|days?|minutes?|min|weeks?|months?|coffees?|cups?|beers?|glass\w*))/g)].map(x => +x[1]).filter(x => x <= 10);
  if (v.kind !== 'none') { // "call it a seven", "peaked at 8", or just "seven" while talking about an attack
    const END = "(?= ?(?:[.,;!?](?!\\d)|$)| (?:now|today|tonight|at (?:its |the )?(?:worst|first|most|peak)|but|and|then|for|or so|maybe|by|again|all|until|right|this|i|out of)\\b)", add = re => { for (const x of t.matchAll(new RegExp(re + '(\\d+)(?:\\.\\d+)?' + END, 'g'))) if (+x[1] <= 10) ps.push(+x[1]); };
    if (kind !== 'm' || v.kind) add('\\b(?:call (?:it|that)|number) (?:an? )?');
    add("\\b(?:peaked|topped out|maxed out|worst(?: it)?(?: was| is| got)?|got (?:up )?to|went (?:up )?to|up to|pain|hurt\\w*|down to|still)(?: (?:at|was|is|about|around|maybe|only|an?|to|some|probably|the))* ");
    if (v.kind || kind === 'a' || last) add("\\b(?:it's|it is|it was|its|now|maybe|about|more|only|probably|was|is|at|just|call it|an easy|a solid)(?: (?:about|around|now|still|probably|maybe|at|only|more|just))*(?: an?) ");
    if (kind === 'a' || ['mig', 'head'].includes(v.kind)) add("(?:^|[.,]) ?(?:about |maybe |still |only |now |an? |head |solid )*");
  }
  if (ps.length) v.pain = Math.max(...ps);
  else if ((m = t.match(/\b(mild|slight|moderate|severe|terrible|horrible|awful|excruciating)(?: [a-z]+)? (?:headache|migraine|pain)/))) v.pain = { mild: 3, slight: 2, moderate: 5, bad: 7, severe: 8, terrible: 8, horrible: 8, awful: 8, excruciating: 9 }[m[1]];

  if (v.kind !== 'none') {
    if ((m = t.match(/(?:at|around|about|from) (?:about )?(\d{1,2})(?::\d\d)? in the (morning|afternoon|evening|night)/)) && !/sleep|slept|bed|took/.test(t.slice(Math.max(0, m.index - 30), m.index))) v.start = +m[1] < 5 && /morning|night/.test(m[2]) ? 'night' : { morning: 'am', afternoon: 'pm', evening: 'eve', night: 'eve' }[m[2]];
    else if ((m = t.match(/(?:started|start|began|came on|hit|(?:migraine|headache|pain|it) kicked in|since)(?: me)?(?: at| around| about| [a-z]+ around| it was| after lunch| no| wait)* (\d{1,2})(?::\d\d)? ?(a\.?m|p\.?m)?/))) {
      let h = +m[1] % 12; if (m[1] === '12' && /midnight/.test(raw)) h = 0; else if (m[2] ? m[2][0] === 'p' : (h < 6)) h += 12; v.start = h < 5 ? 'night' : h < 12 ? 'am' : h < 17 ? 'pm' : 'eve';
    } else if (/woke (me )?up with|woke me|middle of the night|(started|began|came on|hit) (overnight|last night|during the night)/.test(t)) v.start = 'night';
    else if ((m = t.match(/(?:started|began|came on|hit|kicked in|since)(?: [a-z']+){0,3} (morning|noon|lunch|afternoon|evening|dinner|tonight)/)) && !neg(t, m.index)) v.start = { morning: 'am', noon: 'pm', lunch: 'pm', afternoon: 'pm' }[m[1]] || 'eve';
  }

  if (v.kind !== 'none') {
    const band = h => h < 1 ? 1 : h < 4 ? 2 : h <= 24 ? 3 : h <= 72 ? 4 : 5, U = { m: 1 / 60, h: 1, d: 24 };
    const n = x => x === 'half an' ? .5 : /^an?$/.test(x) ? 1 : +x, N = '(\\d+(?:\\.\\d+)?|half an|an?)(?: or so)? (min|hour|hr|day)';
    if (/(?<!period(?: is|'s)? )\bstill (?:have (?:it|the|this|a)|got (?:it|the|this|a)|here\b|there\b|going\b|hurting|hurts|pounding|throbbing|not gone)|never (?:really )?left|(?:won't|hasn't|has not) (?:quit|go away|let up|left|gone away|stopped)/.test(t)) v.dur = 0;
    else if ((m = t.match(new RegExp('last(?:ed|s|ing)?(?: (?:for|about|around|maybe|like|only|almost|nearly|over|a good))* ' + N)) || !find(t, /took|pill|tablet|medicine/) && t.match(new RegExp('(?:gone|over|ended|went away|cleared|passed|stopped) (?:in|within|after)(?: (?:about|around|maybe|like))* ' + N)) || t.match(/(\d+(?:\.\d+)?) (hour|hr|day|min)(?:ute)? (?:migraine|headache|spell|attack)/)) && !/pill|tablet|triptan|excedrin|advil|tylenol|aleve/.test(t.slice(m.index, m.index + m[0].length))) v.dur = band(n(m[1]) * U[m[2][0]]);
    else if (/(?:migraine|headache|dizz\w*|vertigo|it) (?:was |lasted |hung around |hurt )?(?:all|the whole|the entire) (?:day|night)|all day (?:migraine|headache)/.test(t)) v.dur = 3;
    const fe = pick(t, FEELS); if (fe.length && v.kind !== 'body' && (v.kind || last && RANK[last] >= 1 || kind === 'a')) v.feel = fe;
  }
  if (limbs(text).length) v.limb = 1;
  const all = (cust || []).filter(c => c.name && c.cls !== 'p').map(c => [c.name, c.cls, new RegExp(c.name.toLowerCase().replace(/[^a-z0-9 ]/g, '.').trim())]).concat(MEDS);
  const meds = all.filter(x => { if (find(t, x[2]) !== 1) return false; const k = new RegExp('\\b(?:' + x[2].source + ')').exec(t), a = k ? t.slice(k.index + k[0].length, k.index + k[0].length + 24) : ''; return !/^ (no|none)(?= ?[.,]|$| not)|^ not (needed|today|necessary)/.test(a); }).map(x => x[0]);
  if (meds.length) v.meds = meds;
  else if (/(didn't|did not|haven't) (take|taken|need) (any|anything|a pill|medicine|meds)|no (medicine|meds|medication|pills)|without (medicine|meds)/.test(t)) v.meds = [];
  const REL = [
    [0, /(?:didn't|did not|doesn't|not|hasn't|isn't|ain't) (?:really |even )?(?:help\w*|work\w*|do (?:anything|squat|a thing|much)|touch\w*)|(?:did|does|doing|done) (?:absolutely |basically )?nothing(?! today)|no relief|no help|useless/g],
    [1, /help\w* (?:just |only |maybe )*(?:a little|a bit|some|little)|a little (?:help\w*|worked|better)|(?:a little|some) relief|(?:edge|corner) off|little better|barely (?:help\w*|touched)|help\w* for (?:a (?:little )?(?:while|bit)|an hour|\d+ hours?)/g],
    [2, /help\w* (?:mostly|a lot|good|pretty)|mostly (?:gone|helped|worked)|(?<!a little )\b(?:helped|worked|kicked in)\b(?! (?:out|all|late|from|today|a |just|only|some|little|mostly|on|with|at|in the))|down to (?:about |maybe )?(?:an? )?[12]\b/g],
    [3, /(?:migraine|headache|pain|it)(?:'s| is| was| got)? ?(?:finally |completely |all |just )*(?:gone|went away|stopped)|(?:completely|totally|all|finally) gone|knocked (?:it|that)(?: right| completely| clean)? out|(?:finally )?(?:killed|kicked) it\b|good as new|finally went away/g]];
  let at = -1; for (const [n, re] of REL) for (const x of t.matchAll(re)) if (x.index >= at && !(v.relief === 3 && n === 2 && /^(helped|worked)$/.test(x[0]))) { if (x.index > at || n < v.relief) v.relief = n; at = x.index; }
  // "did not help" about snoring is not about a pill
  if (v.relief != null && !(v.meds && v.meds.length) && !/\b(that|pill|pills|medicine|meds|one|it)( really| still| only| just)? (didn't|helped|worked|took the|knocked|did nothing|does|kicked in|is not touching)/.test(t)) delete v.relief;

  if (v.meds && v.meds.length || v.relief != null) {
    let back2 = 0; // "it came back" alone does not say whether it was gone by 2 hours, so that stays open
    if (/(?:gone|went away|stopped|pain free|knocked it out|cleared(?: up)?)\b[^.]{0,50}(?:came (?:right |straight )?back|returned|was back)/.test(t)) back2 = 1;
    if ((v.relief >= 2 || back2) && (m = t.match(/(?:gone|pain free|went away|stopped|cleared(?: up)?|knocked (?:it|that) out)\b[^.]{0,20}? (?:in|within|after)(?: (?:about|around|maybe|like|under))* (\d+(?:\.\d+)?|half an|an?) (min|hour|hr)/))) { v.pf = (m[1] === 'half an' ? .5 : /^an?$/.test(m[1]) ? 1 : +m[1]) * (m[2][0] === 'm' ? 1 / 60 : 1) <= 2 ? back2 ? 2 : 1 : 0; if (v.dur != null && !/last/.test(t)) delete v.dur; } // "gone in an hour" after a pill is about the pill
    if (back2) v.relief = 2;
  }
  if (kind === 'n') {
    if (/(stayed|was|been|stuck|lay|laid)( [a-z]+)? in bed|in bed all day|lost the (whole )?(day|afternoon|morning)|missed (both|all)( my)? classes|left work|missed (class|my shift|the whole)|couldn't (get up|function|do anything)|(missed|left|called off|called in|went home from) (work|school|sick|church)|missed (my |the |our |a )?([a-z]+ ){0,2}(party|wedding|game|recital|concert|event|appointment|dinner with|shift|meeting|trip|work)\b|missed (the |my |most of the |a )?(morning|afternoon|day|half the day)|in bed (most|half|much|the rest) of the day|(couldn't|could not|didn't) do (much|anything)|called in sick/.test(t)) v.dis = 3;
    else if (/had to (lie|lay|stop|cancel|miss|leave|pull over)|canceled|cancelled|struggled/.test(t)) v.dis = 2;
    else if (/pushed through|slowed me|got through it|(laid|lay|lied) down/.test(t)) v.dis = 1;
    else if (v.kind && v.kind !== 'none' && /didn't (stop|slow|bother) me|(nothing|didn't|did not|never)( really)? (got|get) in (the|my) way/.test(t)) v.dis = 0;
    const M = '(?:a |any |my |the )?(?:meals?|breakfast|lunch|dinner|supper)';
    if (new RegExp("(didn't|did not|never) (skip\\b|miss (any |a )?(meals?|breakfast|lunch|dinner))|\\b(ate|eaten) (all (?!day|night|the)|3|regular|normal|my normal)|had (all|3|regular|normal) (my )?meals|3 meals|ate (well|normal\\w*|regular\\w*|fine|on time)|(meals|eating) (were |was )?(fine|good|normal|regular|ok|okay)").test(t)) v.skip = 0;
    else if (new RegExp('(skipped|missed|skipping|missing) ' + M + "|(didn't|did not|never|forgot to) (eat|have|get)( to eat)? ?(anything|much|breakfast|lunch|dinner|until|all day)|(yes|yeah) i skipped (?!work|school|church|the gym|gym|practice|my (?:pill|med)|period)|(\\bate|lunch was|dinner was|breakfast was)( really| very)? late|no (breakfast|lunch|dinner)").test(t)) v.skip = 1;
    if (/water[^.]{0,12} (not|didn't|did not)( [a-z]+){0,2} (much|enough|a lot|lots|any)|water (too |very |a )?(little|low|none|bad|no(?= ?[.,]|$))|too little water|(not|didn't|did not)( [a-z]+){0,2} (much|enough|a lot of|lots of)( [a-z]+)? water|dehydrated|forgot to drink|hardly any water|(barely|hardly) (any |drank|drunk)/.test(t)) v.water = 1;
    else if (/(lots|plenty|a lot|tons|a ton) of water|water (was |is )?(good|great|plenty|lots|a lot)/.test(t)) v.water = 3;
    else if ((m = ounces(t)) != null) v.water = m < 32 ? 1 : m < 56 ? 2 : 3;
    else if (/some water|water (was |is |intake )*(fine|ok|okay|good|normal|average)/.test(t)) v.water = 2;
  }
  let c = 0, seen = 0;
  if (kind !== 'a') {
    const cp = (cust || []).filter(c => c.cls === 'p' && c.name).map(c => c.name.toLowerCase().replace(/[^a-z0-9 ]/g, '.'));
    const pr = find(t, new RegExp(PREV.source + '|preventive|preventative|(?:daily|nightly|regular|morning) (?:medicine|meds|medication|pills?)|(?:took|take|taken|taking) (?:all )?(?:my|the new) (?!pain|migraine|rescue|last)(?:[a-z]+ ){0,2}(?:pills?|medicine|meds|medication|blood thinner|tablet)|all my (?:medicine|meds|medication|pills)' + (cp.length ? '|' + cp.join('|') : '')));
    if (pr && !(kind === 'm' && pr === -1 && /\byet\b/.test(t)) && !new RegExp('(?:' + PREV.source + '|pill|meds)[^.]{0,12} yesterday').test(raw)) v.prev = pr === 1 && !/(forgot|missed|skipped)( to take)? (my|the)( [a-z]+)? ?(medicine|meds|medication|pills?|preventive|preventative)/.test(t) && !new RegExp('(forgot|missed|skipped)( to take)?( my| the)? (' + PREV.source + ')').test(t) && !/(no|forgot (my|the)) pills? (today|this morning|last night)|(pill|pills|meds|it)[^.]{0,12} forgot it/.test(t) ? 1 : 0;
    if (!pr && /no (daily )?pills? (today|this morning|last night)[^.]* forgot/.test(t)) v.prev = 0;
    t = t.replace(/(?:\d+ |an? )?(?:cups? of )?(?:coffees? )?decaf\w*(?: coffees?| only| tea)?/g, ' no caffeine '); const CF = '(?:iced |cold |sweet |hot |green )?(?:coffees?|cold brews?|espressos?|lattes?|teas?)|sodas?|cokes?|colas?|pepsis?|mountain dews?|energy drinks?|celsius|monsters?(?: energy)?|red ?bulls?|alanis?(?: nu)?|cappuccinos?';
    t = t.replace(new RegExp('\\b(' + CF + ') (\\d+) (' + CF + ') (\\d+)', 'g'), '$2 $1 and $4 $3').replace(/\bsecond (cups? of )?coffee/g, '2 coffees').replace(new RegExp('\\b(' + CF + ') (?:was |had |about )?(\\d+)(?= ?[.,]| and| no\\b| water|$)', 'g'), '$2 $1');
    for (const x of t.matchAll(new RegExp('(?:(\\d+)|\\b(a|an|my|another|some|had|drank))(?: (?:cups?|cans?|glass|glasses|small|big|large|tall|usual|morning|iced|diet|black|gas station|bottles?|of|more)){0,3} (?:' + CF + ')\\b', 'g'))) { seen = 1; if (!neg(t, x.index)) c += x[1] ? +x[1] : 1; }
    if (seen && new RegExp('(?:' + CF + ')[^.]{0,25} another (?:one|cup)').test(t)) c++;
    if (seen) v.caf = c; else if (find(t, new RegExp(CF + '|caffeine')) === -1) v.caf = 0;
  }
  if (kind === 'n') {
    c = 0; seen = 0; const AL = '(?:red |white )?wines?|beers?|cocktails?|margaritas?|whiske?ys?|shots?|alcoholic drinks?|white claws?|seltzers?|vodka(?: \\w+)?|tequila|booze';
    for (const x of t.matchAll(new RegExp('(?:(\\d+)|\\b(a|an|some|had|drank))(?: (?:glass|glasses|cans?|bottles?|of|small|big|cold|light)){0,3} (?:' + AL + ')\\b', 'g'))) { seen = 1; if (!neg(t, x.index)) c += x[1] ? +x[1] : 1; }
    if (seen) v.alc = c; else if (find(t, new RegExp(AL + '|alcohol|drinking|(?<=no )drinks?(?! of)')) === -1 || /alcohol (none|no(?= ?[.,]|$)|not today)/.test(t)) v.alc = 0;
    const mv = find(t, /worked out|work ?out|gym|exercis\w*|went for a (?:run|walk|bike)|(?:took|had|did) a (?:long |short |little |quick )?(?:walk|run|hike|bike ride)|yoga|jogg\w*|went running|walked|swam/); if (mv) v.move = mv === 1 && !/exercis\w* (was |is )?(too little|very little|little|none|not (much|really|today|any)|no(?= ?[.,]|$))|(too|very) little exercise/.test(t) ? 1 : 0;
    const pd = /period (none|no(?= ?[.,]|$)|not)/.test(t) ? -1 : find(t, /period|menstruat\w*|time of the month/); if (pd) v.period = pd === 1 && !/period (ended|is over|is (basically |almost |pretty much )?(done|over)|finished|stopped)/.test(t) ? 1 : 0;
    const ex = pick(t, EXPO), fd = pick(t, FOOD); const denied = l => l.some(x => find(t, x[2]) === -1); if (ex.length || denied(EXPO) || /\bno (?:real |other )?triggers?\b|nothing (?:around me|out of the ordinary|set it off|unusual around)/.test(t)) v.expo = ex; if (fd.length || denied(FOOD)) v.food = fd;
  }
  return v;
}
// A short reply to the question on screen: "six", "no", "pretty bad"
function answer(text, q, cust) {
  const t = norm(text).replace(/[,!?]|\.(?!\d)/g, '').trim(), w = t.split(' ').length;
  if (w > 6 || !q) return undefined;
  const no = /^(no|nope|nah|none|nothing|not really|not today|zero|0|no i didn't|no i did not|i didn't)\b/.test(t), yes = /^(yes|yeah|yep|yup|i did|i am|sure|a little)\b/.test(t);
  if (q.t === 'num') { const m = t.match(/\d+(\.\d+)?/); if (m) return +m[0]; if (/^one\b/.test(t)) return 1; return no ? 0 : undefined; }
  if (q.t === 'multi') { if (q.id === 'meds' && no) return []; return no || q.id === 'sym' && (BODYOK.test(t) || new RegExp("^(?:it |i |it's |i'm |was |is |felt |feels |feel |just |pretty |all |totally |everything |everything's )*" + FN + "(?: today| thanks)?$").test(t)) ? [] : undefined; }
  if (q.id === 'water') { const m = t.match(/(\d+(?:\.\d+)?) ?(ounces?|oz|bottles?|liters?|gallons?)?/); if (m) { const z = m[1] * ({ o: 1, b: 17, l: 34, g: 128 }[(m[2] || '')[0]] || 8); return z < 32 ? 1 : z < 56 ? 2 : 3; } }
  if (q.id === 'prev' && /not yet|later|tonight|at night/.test(t)) return undefined;
  if (q.o === YN) return no ? 0 : yes ? 1 : undefined;
  const words = {
    sq: [[1, /bad|poor|terrible|awful|rough|horrible|not (good|great|well)/], [2, /ok|okay|fine|alright|so so|average|fair/], [3, /well|good|great/]],
    kind: [['none', /^(no|nope|nah|none|nothing)\b/], ['body', /body|without|no head/], ['mig', /migraine|both|^yes|^yeah/], ['head', /headache/]],
    start: [['night', /night|woke|sleep/], ['am', /morning/], ['pm', /noon|lunch/], ['eve', /evening|tonight|dinner/]],
    relief: [[0, /^no|not/], [1, /little|bit|some/], [3, /gone|stopped|complete|total/], [2, /most|lot|yes|yeah/]],
    dis: [[3, /stopped|everything|bed|whole/], [2, /lot|very|really/], [1, /little|bit|some/], [0, /^no|not/]],
    prev: [[2, /don't have/], [0, /^no|missed|forgot/], [1, /yes|yeah|did|took/]],
    stress: [[1, /low|^no|not|little|calm|easy/], [2, /medium|moderate|some|normal|average|kind of|ok/], [3, /high|very|really|lot|yes|super|stress/]],
    water: [[1, /not|little|low|^no/], [3, /plenty|lot|lots|good/], [2, /some|ok|normal|average/]]
  }[q.id] || [];
  const h = words.find(x => x[1].test(t)); return h ? h[0] : undefined;
}
// Things that should not wait for a journal. Returns the signs heard; 'numb', 'speech' and 'vision' can be a known aura, the rest never are.
const SIGNS = [
  ['worst', /worst (headache|migraine|pain|head)\b(?! of (her|his|their))(?!( [a-z]+){0,4} (was back|back when|back in|years ago|when i was|in \d+))|thunderclap/],
  ['droop', /(face|mouth)(?:(?!\bnot\b|n't)[^.]){0,50} (?:hanging down|drooping|on one side is down)|(face|mouth|smile|eyelid)(?:'?s)?( (?!not\b|isn't\b|never\b|no\b)[a-z']+){0,4} (droop\w*|sagg\w*|hanging|hangs|slid\w* down|going down|pulled down|went down|crooked|uneven|lopsided)|droop\w* (face|mouth)/],
  ['speech', /(talk\w*|speak\w*|sound\w*) (really |so |all |very )?(strange|slurred|garbled|jumbled)|(talking|speaking) (really |so |all )?(funny|weird|wrong)|slurr\w*|garbled|gibberish|(can't|couldn't|trouble|hard to|hard time|difficulty) (talk|speak)\w*|words (are|were|came out|come out|keep coming out|are coming out|is coming out|coming out)( [a-z]+)? (hard|wrong|jumbled|gone|funny|garbled|not coming)|mixing up (my )?words|(can't|couldn't) (find|get) (my |the )?words/],
  ['numb', /(arm|leg|side|face|hand)s?(?:'?s)?( (?!not\b|isn't\b|never\b|no\b)[a-z']+){0,4} (numb(?!er)|tingl)\w*|(numb|tingl)\w* (on|in|down) (one|my|the)( [a-z]+)? (side|arm|leg|face|hand)/],
  ['weak', /(arm|leg|side|face|hand)s?(?:'?s)?( (?!not\b|isn't\b|never\b|no\b)[a-z']+){0,4} (weak|limp|dead|heavy|won't (move|work|listen)|not (listening|working|moving|obeying)|stopped working)|weakness|weak (on|in|down) (one|my|the)( [a-z]+)? (side|arm|leg|face|hand)|(can't|couldn't) (hardly |even |barely )?(lift|move|feel|raise|grip) (my|the|one)|can't hardly lift/],
  ['faint', /passed out|passing out|blacked out|fainted|seizure|unconscious/],
  ['vision', /lost (my )?(vision|sight)|(can't|couldn't) see|went blind|seeing double|double vision/],
  ['chest', /chest( [a-z']+){0,3} (pain|hurt\w*|tight\w*|pressure|heavy|squeez\w*)|chest pains?|(sitting |pressure |pain |tightness )(on|in) my chest|(can't|couldn't|trouble|hard to|hard time) (breath\w*|catch my breath|get (my|a) breath)|short of breath/]];
function redFlag(text, meds) {
  const raw = norm(text);
  // a limb that has an everyday reason is left alone; a face or a whole side never is
  const t = scrub(raw).replace(/\b(arm|leg|hand|foot)s?(?:'?s)?( (?!face|side)[a-z']+){0,3} (numb|dead|heavy|limp|weak|tingl\w*)( [a-z]+){0,1} (from|because|cause)( i| of| my)?( [a-z]+){0,1} (hammer\w*|slept|sleep\w*|laid|laying|lying|sitting|sat|lifting|leaning|carrying|digging|shoveling)\b/g, ' . '), out = SIGNS.filter(x => find(t, x[1]) === 1).map(x => x[0]);
  if (find(t, /fever/) === 1 && find(t, /neck/) === 1) out.push('fever');
  if (/\b(hit|bumped|banged|smacked|cracked|knocked|landed on) my head|hit( [a-z]+){0,3} on (the |my )?head/.test(t) && /thinner|warfarin|coumadin|eliquis|apixaban|xarelto|rivaroxaban|pradaxa|plavix|clopidogrel/.test(raw + ' ' + (meds || []).map(m => m.name).join(' ').toLowerCase())) out.push('bump');
  if (out.some(x => ['numb', 'speech', 'vision'].includes(x)) && /all of a sudden|sudden|never (had|happened|felt)|not (my|like my) (usual|other|normal)|whole (left |right )?side/.test(t)) out.push('sudden');
  if (/(want|wanna|ready|rather)( to)? (die|be dead)|kill(ing)? myself|end (my life|it all)|(don't|do not)( really| even)? want to (live|be here|be alive|wake up(?! (with|at|early|late|in|to|feeling|before|\d)))|suicid|better off (dead|without me)|(hope|wish|better if|better)( that)? i (just |could |would )*(don't|didn't|never|do not|did not|won't|couldn't|would not|could not|not) (just |ever )*wake up(?! (with|at|early|late|in|to|feeling|sick|tired|before|during|every|\d))|(no reason|don't see (the|any) point)( [a-z]+){0,2} (liv\w*|go on|going on|be here)|(hurt|harm|cut)(ing)? myself (on purpose|again|tonight)|(want|going) to (hurt|harm) myself/.test(raw)) out.push('crisis');
  return out;
}

const SIGNL = { worst: 'worst or sudden headache', droop: 'drooping face', speech: 'trouble speaking', numb: 'numbness or tingling', weak: 'weakness in a limb or side', faint: 'fainting or seizure', vision: 'vision loss', chest: 'chest pain or trouble breathing', fever: 'fever with stiff neck', bump: 'head injury on a blood thinner' };
function urgentDays(recs, days, meds) { // days with warning signs or a hospital visit, newest first. Words about suicide stay out: that is hers to raise
  return days.filter(d => recs[d]).map(d => { const t = [recs[d].m, recs[d].a, recs[d].n].filter(Boolean).map(x => x.text || ''), s = [...new Set(t.flatMap(x => redFlag(x, meds)))].map(x => SIGNL[x]).filter(Boolean); if (t.some(x => find(scrub(norm(x)), /(went|was|been|kept me|home|back|took me|trip|trips)( [a-z]+){0,4} (?:er|emergency room|hospital)\b/) === 1)) s.push('went to the hospital or ER'); return { d, s }; }).filter(x => x.s.length).reverse();
}

// Where she felt it, side included: "my left arm hurt" -> left arm. Read from the saved words, so older check-ins count too
const PART = '(upper arm|forearm|arm|hand|fingers?|elbow|wrist|shoulder|leg|thigh|calf|foot|feet|hip|knee|jaw|eye|ear|temple|face|cheek|neck|back|side)s?', FEEL = "(?:hurt\\w*|ach(?:e|es|ed|ing|y)|pain\\w*|sore|throb\\w*|pound\\w*|numb(?!er)\\w*|tingl\\w*|weak\\w*|heavy|stiff\\w*|burn\\w*|cramp\\w*|tight\\w*)", MIDW = "(?: (?!not\\b|no\\b|never\\b|but\\b|without\\b)(?![a-z]+n't)[a-z']+){0,4}?";
function spots(text) {
  const t = scrub(norm(text)).replace(THEIRS, ' . ').replace(/\b(arm|hand|shoulder|leg|foot|hip|knee|jaw|eye|ear|temple|face|neck) on (?:the|my) (left|right)(?: side)?\b/g, '$2 $1').replace(/\b(left|right) side of (?:my |the )?(head|face|neck|body|back|jaw)\b/g, (m, a, b) => b === 'body' ? a + ' side' : a + ' ' + b), P = PART.replace('(upper', '(head|upper'), out = [];
  const add = (sd, x, i) => { if (neg(t, i)) return; x = { feet: 'foot', finger: 'fingers' }[x] || x; if (x === 'head' && !sd || x === 'side' && !sd) return; for (const y of sd === 'both' ? ['left', 'right'] : [sd]) out.push((y ? y + ' ' : '') + x); };
  for (const m of t.matchAll(new RegExp('\\b(?:(left|right|both) )?(?:of )?(?:my )?' + P + "(?:'s)?" + MIDW + ' ' + FEEL, 'g'))) add(m[1], m[2], m.index);
  for (const m of t.matchAll(new RegExp('\\b' + FEEL + '(?: (?:in|on|down|behind|all|up|around|is|was|feeling|mostly|just|and|a|bad|really)){0,4}(?: (?:my|the|one))? (?:(left|right|both) )?(?:my )?' + P + '\\b', 'g'))) add(m[1], m[2], m.index);
  const u = [...new Set(out)]; return u.filter(x => / /.test(x) || !u.some(y => y.endsWith(' ' + x))); // "left arm" replaces a bare "arm"
}
function where(recs, D) { // how often each place came up, on migraine days and on clear days
  const M = {}, n = [0, 0]; for (const x of D) { const r = recs[x.d]; if (!r || x.att == null) continue; const k = x.att ? 0 : 1; n[k]++; for (const p of new Set([r.m, r.a, r.n].filter(Boolean).flatMap(z => spots(z.text || '')))) (M[p] = M[p] || [0, 0])[k]++; }
  return { n, list: Object.entries(M).map(([name, c]) => ({ name, a: c[0], b: c[1] })).filter(x => x.a + x.b > 1).sort((x, y) => y.a - x.a || y.b - x.b).slice(0, 5) }; // a one-off stays in the diary, not on this list
}

/* ---------- days ---------- */
const pad = n => String(n).padStart(2, '0');
const ymd = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const addDay = (s, n) => { const [y, m, d] = s.split('-').map(Number); return ymd(new Date(y, m - 1, d + n)); };
const logDate = now => { const d = new Date(now); if (d.getHours() < 4) d.setDate(d.getDate() - 1); return ymd(d); }; // 1 a.m. still belongs to yesterday
const clock = t => { const [h, m] = t.split(':'); return `${+h % 12 || 12}:${m} ${+h < 12 ? 'AM' : 'PM'}`; };
// Ticked medicines for one day: { log: [[name, "08:05", dose]], skip: [name] }. prev and meds are worked out so the rest of the app needs no special case
const daily = meds => (meds || []).filter(m => m.name && m.cls === 'p' && m.per !== 0);
function settle(med, meds) {
  const o = { log: med.log || [], skip: med.skip || [] }, P = daily(meds), n = m => o.log.filter(l => l[0] === m.name).length, pn = new Set((meds || []).filter(m => m.cls === 'p').map(m => m.name)), rs = [...new Set(o.log.map(l => l[0]).filter(x => !pn.has(x)))];
  if (P.some(m => o.skip.includes(m.name))) o.prev = 0; else if (P.length && P.every(m => n(m) >= (m.per || 1))) o.prev = 1;
  if (rs.length) o.meds = rs; return o.log.length || o.skip.length ? o : null;
}
function merge(r) { // one flat day out of its check-ins
  const o = { d: r.d, any: !!(r.m || r.n || r.a || r.med) }, parts = [r.m, r.a, r.n, r.med].filter(Boolean); // ticked medicines come last, so a tick beats a guess from speech
  for (const p of parts) for (const k in p) {
    if (k === 'log' || k === 'skip' && p === r.med || k === 'text' || k === 't' || k === 'sk' || k === 'fx' || p[k] == null || p[k] === 'other' && k !== 'kind') continue; // an answer in her own words is kept, but never counted as a yes or no
    if (k === 'note') { o.note = { ...o.note, ...p.note }; continue; }
    if (k === 'kind') { if (o.kind == null || RANK[p.kind] > RANK[o.kind]) o.kind = p.kind; }
    else if (k === 'pain') o.pain = Math.max(o.pain || 0, p.pain);
    else if (k === 'start') o.start = o.start || p.start;
    else if (Array.isArray(p[k])) o[k] = [...new Set([...(o[k] || []), ...p[k]])];
    else o[k] = p[k];
  }
  if (r.w) o.drop = r.w.drop;
  if (r.med && r.med.log && r.med.log.length) o.log = r.med.log.map(l => `${l[0]}${l[2] ? ' ' + l[2] : ''}${l[1] ? ' ' + clock(l[1]) : ''}`);
  o.early = r.m && (!r.m.kind || r.m.kind === 'none') ? r.m.sym || [] : null; // felt before anything started
  o.att = o.kind == null || o.kind === 'other' ? null : o.kind === 'mig' || o.kind === 'body';
  return o;
}
function range(recs, end, n) { const a = []; for (let i = n - 1; i >= 0; i--) { const d = addDay(end, -i); a.push(recs[d] ? merge(recs[d]) : { d, any: false, att: null }); } return a; }

/* ---------- statistics ---------- */
const LF = [0]; const lf = n => { for (let i = LF.length; i <= n; i++) LF[i] = LF[i - 1] + Math.log(i); return LF[n]; };
function fisher(a, b, c, d) { // two-sided exact test
  const r1 = a + b, r2 = c + d, c1 = a + c, n = r1 + r2, k = lf(r1) + lf(r2) + lf(c1) + lf(n - c1) - lf(n);
  const p = x => Math.exp(k - lf(x) - lf(r1 - x) - lf(c1 - x) - lf(r2 - c1 + x)), p0 = p(a); let s = 0;
  for (let x = Math.max(0, c1 - r2); x <= Math.min(r1, c1); x++) if (p(x) <= p0 * (1 + 1e-7)) s += p(x);
  return Math.min(1, s);
}
// Look back through everything she said for words that keep turning up on the day a migraine starts or the day before, and rarely otherwise
const DULL = new Set(("about above after again all almost already also although always and any anything anyway are around away back bad been before being best better between big both but came can cant come could day days did didnt does doesnt doing dont done down each else even ever every everything feel feeling feels felt few fine first for from gave get gets getting give gone good got great had half hard has have having head headache her here him his home hour hours how into its just keep kept kind knew know last least left less let life like little long look lot made make many maybe mean might migraine mind minute minutes more morning most much myself need never new next night none normal nothing now off okay once one only other our out over pain part pretty probably put quite really right said same saw say see seem should since slept sleep some something soon started start still stopped stop such sure take taken taking talk tell than thank that thats the their them then there these they thing things think this those though thought through time tired today together told tomorrow tonight too took try trying under until very wait wake walk want wanted was way week well went were what when where which while who why will with without woke work worked worse worst would yeah year yes yesterday yet you your zero hurt hurts hurting ache aching medicine pill pills meds helped help attack coming two three four five six seven eight nine ten dark laid lying rest throbbing pounding water drink drank drinks ate eat eaten breakfast lunch dinner meal meals skipped stress stressed stressful glass glasses exercise period side sided left eyes behind arms hand hands legs foot feet face neck shoulder shoulders body stomach lines doctor hospital couch room quiet call called worth hours ounces coffee sodas").split(' '));
const stem = w => w.length > 4 ? w.replace(/(?:ers|ing|ed|er|es|s)$/, '') : w;
function stands(recs, D) {
  const KNOWN = [...SYM, ...FOOD, ...EXPO].map(x => x[2]).concat(MEDS.map(x => x[2]), PREV), seen = {}, W = D.map(x => {
    const r = recs[x.d], m = new Map(); if (r) for (const w of scrub(' ' + [r.m, r.a, r.n].filter(Boolean).map(z => z.text || '').join('. ').toLowerCase().replace(/[\u2018\u2019']/g, '') + ' ').match(/[a-z\u00c0-\u024f]{4,}/g) || []) if (!DULL.has(w) && !KNOWN.some(k => k.test(w))) m.set(stem(w), w); return m; });
  const P = [], Z = []; for (let i = 1; i < D.length; i++) { if (D[i].att == null || D[i - 1].att === true) continue; const k = new Map([...W[i - 1], ...W[i]]); (D[i].att ? P : Z).push(k); }
  if (P.length < 4 || Z.length < 8) return [];
  const all = {}; for (const k of [...P, ...Z]) for (const [x, w] of k) { (all[x] = all[x] || { n: 0, f: {} }).n++; all[x].f[w] = (all[x].f[w] || 0) + 1; }
  const L = Object.entries(all).filter(([, v]) => v.n >= 3); // the more words compared, the stricter the bar
  return L.map(([x, v]) => { const a = P.filter(k => k.has(x)).length, c = v.n - a; return { name: Object.entries(v.f).sort((y, z) => z[1] - y[1])[0][0], a, n1: P.length, c, n0: Z.length, p: fisher(a, P.length - a, c, Z.length - c) }; }).filter(x => x.a >= 3 && x.a / x.n1 > x.c / x.n0 && x.p * L.length < .1).sort((x, y) => x.p - y.p).slice(0, 5);
}
const med = a => { a = a.filter(x => x != null).sort((x, y) => x - y); return a.length ? a[a.length >> 1] : null; };
function factors(D, own) {
  const caf = med(D.map(x => x.caf)), Y = i => D[i - 1] || {}, is = (x, f) => x == null ? null : !!f(x), slept = (i, x, f) => is(x, f); // counted even when the migraine was there on waking; test() reports how many, since pain can cut sleep short too
  const starts = D.map((x, i) => x.period === 1 && !(D[i - 1] && D[i - 1].period === 1) && !(D[i - 2] && D[i - 2].period === 1)), cyc = D.some(x => x.period === 1);
  const F = [
    ['Short sleep (under 6½ h)', i => slept(i, D[i].sleep, x => x < 6.5)], ['Long sleep (over 9 h)', i => slept(i, D[i].sleep, x => x > 9)],
    ['Bad sleep', i => slept(i, D[i].sq, x => x === 1)], ['High stress the day before', i => is(Y(i).stress, x => x === 3)],
    ['Stress easing off', i => D[i - 2] && D[i - 2].stress != null && Y(i).stress != null ? D[i - 2].stress === 3 && Y(i).stress < 3 : null],
    ['Skipped or late meal', i => is(Y(i).skip, x => x === 1)], ['Little water', i => is(Y(i).water, x => x === 1)],
    ['Alcohol', i => is(Y(i).alc, x => x > 0)], ['3 or more caffeine drinks', i => is(Y(i).caf, x => x >= 3)],
    ['Less caffeine than usual', i => caf >= 1 ? is(Y(i).caf, x => x < caf) : null], ['Exercise the day before', i => is(Y(i).move, x => x === 1)],
    ['Missed daily medicine', i => Y(i).prev === 2 ? null : is(Y(i).prev, x => x === 0)],
    ['Around the start of a period', i => cyc && D[i].any ? [-3, -2, -1, 0, 1, 2].some(k => starts[i - k] && k <= 2 && k >= -2) : null],
    ['Air pressure fell', i => is(D[i].drop, x => x >= 5)]
  ];
  for (const [k, l] of EXPO) F.push([l, i => Y(i).stress == null && !Y(i).expo ? null : (Y(i).expo || []).includes(k)]);
  for (const [k, l] of FOOD) F.push([l, i => Y(i).stress == null && !Y(i).food ? null : (Y(i).food || []).includes(k)]);
  for (const k of own && own.expo || []) F.push([k, i => Y(i).stress == null && !Y(i).expo ? null : (Y(i).expo || []).includes(k)]);
  for (const k of own && own.food || []) F.push([k, i => Y(i).stress == null && !Y(i).food ? null : (Y(i).food || []).includes(k)]);
  return F;
}
function test(D, list) { // attack starts only; days that follow an attack day are left out, so the attack cannot explain itself
  const out = [];
  for (const [name, f] of list) {
    let a = 0, b = 0, c = 0, d = 0, wk = 0; const zz = /sleep/i.test(name);
    for (let i = 1; i < D.length; i++) {
      if (D[i].att == null || D[i - 1].att === true) continue;
      const e = f(i); if (e == null) continue;
      e ? D[i].att ? a++ : b++ : D[i].att ? c++ : d++; if (zz && e && D[i].att && D[i].start === 'night') wk++;
    }
    if (a + b < 5 || c + d < 5 || a + c < 4) { if (a + b) out.push({ name, a, n1: a + b, c, n0: c + d, thin: true }); continue; }
    const p = fisher(a, b, c, d), r1 = a / (a + b), r0 = c / (c + d);
    out.push({ name, a, n1: a + b, c, n0: c + d, r1, r0, p, level: p < .002 ? 2 : p < .015 ? 1 : 0, hint: p >= .015 && p < .1 && a >= 3 && r1 >= .5 && r1 >= 2 * r0, up: r1 > r0, wk });
  }
  return out.sort((x, y) => !!x.thin - !!y.thin || (y.up ? y.level : -y.level) - (x.up ? x.level : -x.level) || (y.r1 - y.r0) - (x.r1 - x.r0));
}
const triggers = (D, own) => test(D, factors(D, own));
const warnings = (D, own) => test(D, SYM.concat((own && own.sym || []).map(k => [k, k])).map(([k, l]) => [l, i => { const p = D[i - 1], e = D[i].early; if ((!p || !p.any) && !e) return null; return !!(p && p.sym && p.sym.includes(k) || e && e.includes(k)); }]));
function rescue(D, cust) { // rescue-medicine days in the last 30
  const L = D.slice(-30), cls = Object.fromEntries(medList(cust)); let any = 0, t = 0, s = 0, free = 0; const by = {};
  for (const x of L) { const m = (x.meds || []).filter(n => cls[n] !== 'p'); if (!m.length) continue; const c = m.map(n => cls[n] || 's'); if (c.some(y => y !== 'o')) any++; else free++; if (c.includes('t')) t++; if (c.includes('s')) s++; m.forEach(n => by[n] = (by[n] || 0) + 1); }
  const lim = t ? 10 : 15; return { any, t, s, free, by, lim, over: any >= lim, near: any >= lim - 3 };
}
function trend(D) { // last 30 days against the 30 before, per logged day
  const f = L => { const k = L.filter(x => x.att != null), a = k.filter(x => x.att).length; return { n: k.length, a, r: k.length ? a / k.length : 0 }; };
  const now = f(D.slice(-30)), was = f(D.slice(-60, -30)); return { now, was, ok: now.n >= 15 && was.n >= 15, p: fisher(now.a, now.n - now.a, was.a, was.n - was.a), diff: Math.round((now.r - was.r) * 30) };
}
function helped(D) { const o = {}; for (const x of D) if (x.relief != null && x.meds) { const m = x.meds.slice().sort().join(' with '); if (m) (o[m] = o[m] || []).push(x.relief); } return Object.entries(o).map(([m, a]) => ({ m, n: a.length, good: a.filter(r => r >= 2).length })).sort((a, b) => b.n - a.n); }
function demo(end, n) { // made-up example days, clearly labelled in the app and never saved
  let s = 42; const R = () => (s = (s * 16807) % 2147483647) / 2147483647, recs = {}; let pr = 0, prev = null, last = false;
  for (let i = n - 1; i >= 0; i--) {
    const d = addDay(end, -i); if (R() < .05) { prev = null; last = false; continue; }
    const age = n - i, sleep = Math.round((5 + R() * 4) * 2) / 2, stress = R() < .3 ? 3 : R() < .5 ? 2 : 1, skip = R() < .28 ? 1 : 0, per = (age % 28) < 4 ? 1 : 0;
    let p = .05 + age / n * .1; if (sleep < 6.5) p += .42; if (prev && prev.skip) p += .45; if (per && age % 28 < 3) p += .25; if (last) p *= .5;
    const at = R() < p, body = at && R() < .35, m = { t: 0, sleep, sq: sleep < 6 ? 1 : sleep < 7.5 ? 2 : 3, kind: 'none', sym: [] };
    const N = { t: 0, kind: at ? body ? 'body' : 'mig' : R() < .08 ? 'head' : 'none', sym: [], stress, skip, water: R() < .3 ? 1 : 2, caf: Math.floor(R() * 4), alc: R() < .15 ? 1 : 0, move: R() < .4 ? 1 : 0, period: per, prev: R() < .1 ? 0 : 1, expo: R() < .12 ? ['bright'] : [], food: R() < .2 ? ['choc'] : [] };
    if (at) { if (R() < .55) m.sym.push('neck'); if (R() < .35) m.sym.push('yawn'); N.sym = body ? ['dizzy', 'nausea', 'tired'] : ['nausea', 'light', 'neck']; if (R() < .4) N.sym.push('fog'); N.pain = body ? 2 : 5 + Math.floor(R() * 5); N.start = R() < .5 ? 'am' : 'pm'; N.dis = body ? 2 : 1 + Math.floor(R() * 3); if (R() < .75) { N.meds = [R() < .6 ? 'Sumatriptan (Imitrex)' : 'Ibuprofen (Advil)']; N.relief = N.meds[0][0] === 'S' ? 1 + Math.floor(R() * 3) : Math.floor(R() * 3); } else N.meds = []; }
    else { if (R() < .1) m.sym.push('neck'); if (R() < .1) m.sym.push('yawn'); if (N.kind === 'head') { N.pain = 3; N.start = 'pm'; N.meds = R() < .5 ? ['Ibuprofen (Advil)'] : []; } }
    recs[d] = { d, m, n: N }; prev = N; last = at;
  }
  return recs;
}
const symL = k => (SYM.find(s => s[0] === k) || [k, k])[1];
const said = (text, word) => find(norm(text), new RegExp(norm(word).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b')) === 1;
const busy = D => { const k = D.slice(-90).filter(x => x.att != null); return k.length >= 20 && k.filter(x => x.att).length / k.length >= .45; }; // too few clear days for a fair comparison
// Asked once. Red flags are from the SNNOOP10 list doctors use to decide who needs a closer look
const BG = [
  ['est', 'Birth control or hormones that contain estrogen?', 'Pills, a patch or a ring. Not sure is fine.'],
  ['old', 'Did the headaches first start after age 50?'],
  ['chg', 'Have they clearly changed in the last few months?', 'New type of pain, or steadily getting worse.'],
  ['pos', 'Do they come on or change a lot when you stand up or lie down?'],
  ['cgh', 'Are they set off by coughing, sneezing, straining or exercise?'],
  ['ill', 'Any history of cancer or a weak immune system?'],
  ['prg', 'Pregnant, or had a baby in the last 3 months?'],
  ['plan', 'Could you become pregnant, or are you planning to?', 'Some preventive medicines can harm a baby.'],
  ['hrt', 'Ever had heart disease, a stroke, a mini-stroke or high blood pressure?', 'Some migraine medicines are not safe with these.'],
  ['risk', 'Do you smoke, or have diabetes or high cholesterol?'],
  ['fam', 'Did a parent, brother or sister have a stroke or heart attack before age 60?']];
// In her own words, once. All optional
const BGT = [['age', 'Age', 'Like 44', 3], ['beg', 'Age your headaches or migraines began', 'Like 22', 20], ['bef', 'Headache days in a usual month, just before you started this journal', 'A rough number', 40], ['tried', 'Migraine medicines you tried before, and why you stopped', 'Like propranolol, made me dizzy', 400], ['oth', 'Other medicines and vitamins you take', 'Anything not on your list above', 400], ['cond', 'Other health conditions', 'Like asthma or anxiety', 300], ['bp', 'Last blood pressure, if you know it', 'Like 122 over 78', 40]];
const FLAGS = { old: 'Headaches first started after age 50', chg: 'Headaches have clearly changed in the last few months', pos: 'Headaches change with standing up or lying down', cgh: 'Headaches set off by coughing, straining or exercise', ill: 'History of cancer or a weak immune system', prg: 'Pregnant or recently had a baby', hrt: 'History of heart disease, stroke, mini-stroke or high blood pressure' };
// Counts over the last 3 months, in the way the MIDAS questionnaire adds them up
const MID = ['Days you missed work or school', 'Other days when you got half or less done at work or school', 'Days you did no housework', 'Other days when you got half or less of the housework done', 'Days you missed family, social or fun plans'];
const grade = n => n <= 5 ? 'little or no disability' : n <= 10 ? 'mild disability' : n <= 20 ? 'moderate disability' : 'severe disability';
// The two-hour test doctors use for rescue medicine. "Not at all" and "a little" already answer it
function twoHour(D) { const a = D.filter(x => x.meds && x.meds.length && (x.pf != null || x.relief != null && x.relief < 2)); return { n: a.length, free: a.filter(x => x.pf >= 1).length, back: a.filter(x => x.pf === 2).length }; }
/* ---------- medicine changes, and the week in short ---------- */
const PNAMES = [['Propranolol', /propranolol|propranalol|propane? all|propanol\w*/], ['Topiramate (Topamax)', /top(?:a|era|ira) ?mate?|top ?a max|topiramate|topamax|to pyramid?/], ['Amitriptyline', /ami ?trip ?t\w+|amy ?trip ?t\w+|amitriptyline/], ['Nortriptyline', /nortriptyline/], ['Metoprolol', /metoprolol/], ['Ajovy', /a ?jovy/], ['Aimovig', /aimovig/], ['Emgality', /emgality/], ['Qulipta', /qulipta/], ['Vyepti', /vyepti/], ['Candesartan', /candesartan/], ['Valproate (Depakote)', /valproate|depakote/], ['Venlafaxine', /venlafaxine/], ['Botox', /botox/]];
function medChange(text, meds) { // "started Topamax today". Only daily or preventive medicines: starting a pain pill is just taking it
  const t = scrub(norm(text).replace(/\b(?:he|she|they|we)(?: has| have| had| just)? (started|switched|put|took|increased|raised|upped|doubled|lowered|decreased|cut|stopped) (me|my)\b/g, 'i $1 $2')), own = (meds || []).filter(m => m.cls === 'p' && m.name).map(m => [m.name, new RegExp(m.name.toLowerCase().split(/[ (]/)[0].replace(/[^a-z0-9]/g, '.'))]);
  const fill = '(?: (?:taking|on|my|the|a|new|daily|using|me|to|dose|of|back|this|with))*? ';
  for (const [name, re] of [...own, ...PNAMES]) for (const [what, vb] of [['stop', 'stopped|quit|came off|went off|got off|took me off|done with'], ['dose', 'increased|raised|upped|doubled|lowered|decreased|cut'], ['start', 'started|began|switched|put']]) {
    const m = new RegExp('\\b(?:' + vb + ')' + fill + '(?:' + re.source + ')').exec(t); if (m && !neg(t, m.index) && !new RegExp('\\b' + WHO + '(?: \\w+)?(?: has| had| is| was| just)? $').test(t.slice(0, m.index))) return { name, what };
  }
  return null;
}
function medEffect(recs, log, today) { // migraine days per 30 logged days on each side of a change, with nothing else changing in between
  const C = (log || []).filter(e => e.what !== 'side').slice().sort((a, b) => a.d < b.d ? -1 : 1), cnt = (from, to) => { let a = 0, n = 0; for (const d in recs) if (d >= from && d <= to) { const x = merge(recs[d]); if (x.att != null) { n++; if (x.att) a++; } } return { a, n, r: n ? a / n * 30 : 0 }; };
  return C.map(e => { const p = C.filter(x => x.d < e.d).pop(), q = C.find(x => x.d > e.d), lo = addDay(e.d, -90), hi = addDay(e.d, 89), b = cnt(p && p.d > lo ? p.d : lo, addDay(e.d, -1)), end = q ? addDay(q.d, -1) : today, a = cnt(e.d, end < hi ? end : hi); return { ...e, b, a, ok: a.n >= 14 && b.n >= 14 }; });
}
function week(D, own) { // D ends today and is at least 30 days long
  const L = D.length, W = D.slice(-7), P = D.slice(-14, -7), sm = S => { const k = S.filter(x => x.att != null), z = S.map(x => x.sleep).filter(x => x != null); return { days: S.filter(x => x.any).length, n: k.length, a: k.filter(x => x.att).length, sleep: z.length >= 3 ? z.reduce((x, y) => x + y) / z.length : null, meds: S.filter(x => x.meds && x.meds.length).length }; };
  const st = []; for (let i = Math.max(1, L - 7); i < L; i++) if (D[i].att && D[i - 1].att !== true) st.push(i);
  let same = []; if (st.length > 1) for (const [name, f] of factors(D, own)) { if (!st.every(i => f(i) === true)) continue; let y = 0, n = 0; for (let i = Math.max(1, L - 30); i < L; i++) if (D[i].att === false) { const v = f(i); if (v != null) { n++; if (v) y++; } } if (n >= 5 && y / n < .4) same.push([name, y / n]); } // skip what is true on most clear days too
  same = same.sort((a, b) => a[1] - b[1]).slice(0, 2).map(x => x[0]);
  return { now: sm(W), was: sm(P), starts: st.length, same };
}
function knownMed(name) { // "imitrex" -> its list name and type, so a tick and a spoken name count as the same medicine
  const t = String(name).toLowerCase(); for (const m of MEDS) if (new RegExp(m[2].source).test(t)) return { name: m[0], cls: m[1] }; for (const [n, re] of PNAMES) if (re.test(t)) return { name: n, cls: 'p' }; return null;
}
/* ---------- the report ----------
   One list of sections, shown on the phone, printed, and copied as text, so all three always say the same thing.
   Rules learned from review: headache days come first, no-headache days are counted apart, an unlogged day is never a zero, and one-sided body symptoms go at the very top. */
const MO = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], sd = d => MO[+d.slice(5, 7) - 1] + ' ' + +d.slice(8), pl = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const dates = L => { let o = '', mo = ''; for (const d of L) { const m = d.slice(5, 7); o += (o ? ', ' : '') + (m === mo ? +d.slice(8) : sd(d)); mo = m; } return o; };
const LIMB = '(?:upper arm|forearm|arm|hand|fingers|leg|thigh|calf|foot|face|cheek)', SENSE = { hurt: /^(hurt|ach|pain|sore|throb|pound|burn|cramp|tight|stiff)/, 'numb or tingling': /^(numb|tingl)/, 'weak or heavy': /^(weak|heavy)/ };
function limbs(text) { // one-sided arm, leg or face, and the kind of feeling she named: [["left arm", "hurt"]]
  const t = scrub(norm(text)).replace(/ [a-z]+ing /g, x => x); return spots(text).filter(x => new RegExp('^(left|right) ' + LIMB + '$').test(x)).map(x => {
    const p = x.split(' ').slice(1).join(' '), i = t.search(new RegExp('\\b' + p)), near = t.slice(Math.max(0, i - 28), i + p.length + 28).split(' '); const w = near.filter(z => new RegExp('^(?:' + FEEL + ')$').test(z)), k = Object.keys(SENSE).filter(n => w.some(z => SENSE[n].test(z))); return [x, k.join(', ')]; });
}
function attacks(D) { // days in a row count as one attack
  const A = []; let c = null; for (const x of D) { if (x.kind && !['none', 'other'].includes(x.kind)) { c ? c.push(x) : A.push(c = [x]); } else c = null; } return A;
}
function report(recs, set, today) {
  const at = d => [recs[d].m, recs[d].a, recs[d].n].filter(Boolean).map(x => x.text || '').join('. '), lgd = Object.keys(recs).filter(d => d <= today && d > addDay(today, -90)).sort().filter(d => merge(recs[d]).any); if (!lgd.length) return null;
  const from = lgd[0], to = recs[today] && merge(recs[today]).any ? today : addDay(today, -1), n = Math.round((new Date(to + 'T12:00') - new Date(from + 'T12:00')) / 864e5) + 1, D = range(recs, to, Math.max(1, n)), S = [], ans = D.filter(x => x.att != null), hd = D.filter(x => x.kind === 'mig' || x.kind === 'head'), body = D.filter(x => x.kind === 'body'), bad = D.filter(x => x.kind && !['none', 'other'].includes(x.kind)), cls = Object.fromEntries(medList(set.meds)), rm = x => (x.meds || []).filter(m => cls[m] !== 'p'), rd = D.filter(x => rm(x).length);
  const add = (id, title, o) => S.push({ id, title, ...o }), b = set.bg || {}, log = set.log || [];
  const isH = x => x.kind === 'mig' || x.kind === 'head', names0 = [...new Set(rd.flatMap(rm))], lim = rd.some(x => rm(x).some(m => cls[m] === 't')) ? 10 : 15, ov = s => s.filter(x => rm(x).some(m => cls[m] !== 'o')).length;
  // 1. what a doctor must not miss
  const evt = ds => { const X = ds.map(d => D.find(x => x.d === d)), c = (k, l) => l.map((w, i) => [w, X.filter(x => x[k] === i + 1).length]).filter(x => x[1]).map(x => `${x[0]}${ds.length > 1 ? ` (${x[1]})` : ''}`).join(', '), a = c('ev', ['under 5 minutes', '5 to 60 minutes', 'over an hour', 'still there when recorded']), z = c('evs', ['all at once', 'over minutes', 'not sure']); return (a ? ` Lasted ${a}.` : ' Length not recorded.') + (z ? ` Came on ${z}.` : ''); };
  const wth = ds => { const X = ds.map(d => D.find(x => x.d === d)).filter(x => x.evw), c = WITH.map(([k, l]) => [l.toLowerCase().replace(', like stairs', ''), X.filter(x => x.evw.includes(k)).length]).filter(x => x[1]); return !X.length ? ' Chest pain, breathlessness and sweating: not recorded.' : ` Along with it, answered on ${X.length} of ${ds.length}: ${c.length ? c.map(x => `${x[0]} (${x[1]})`).join(', ') : 'nothing else'}.${X.some(x => x.evw.some(k => ['chest', 'breath', 'sweat'].includes(k))) ? '' : ' No chest pain, breathlessness or sweating on those.'}`; };
  const top = [], L = {}; for (const x of D) if (x.any) for (const [p, f] of limbs(at(x.d))) { const e = L[p] = L[p] || { d: [], f: new Set(), nh: 0 }; e.d.push(x.d); f && f.split(', ').forEach(z => e.f.add(z)); if (x.kind === 'body' || x.kind === 'none') e.nh++; }
  for (const p in L) { const e = L[p], N = e.d.length; top.push(`${p[0].toUpperCase() + p.slice(1)} ${[...e.f].join(', ') || 'symptoms'} on ${pl(N, 'day')}: ${dates(e.d)}.${e.nh === N ? ' No headache on ' + (N === 1 ? 'that day.' : 'those days.') : e.nh ? ` No headache on ${e.nh} of them.` : ''}${(nx => nx.length ? ` Headache the day after: ${dates(nx)}.` : '')(e.d.map(d => addDay(d, 1)).filter(d => !e.d.includes(d) && D.some(x => x.d === d && isH(x))))}${evt(e.d)}${wth(e.d)}`); }
  const tri = names0.filter(m => /triptan/i.test(m)), flagged = new Set(Object.values(L).flatMap(e => e.d)), how1 = d => { const x = D.find(z => z.d === d); return isH(x) ? 'with headache' : x.kind === 'none' || x.kind === 'body' ? 'no headache' : 'headache not recorded'; };
  if (Object.keys(L).length) { const ds = [...flagged], r = ds.filter(d => rm(D.find(x => x.d === d)).length), called = ds.filter(d => D.find(x => x.d === d).att).length; top.push(`${called ? `The patient called ${called === ds.length ? (ds.length === 1 ? 'that day' : 'those days') : `${called} of those days`} migraine. The cause is not known. ` : ''}${r.length ? `Rescue medicine was taken on ${dates(r)}.` : 'No rescue medicine recorded ' + (ds.length === 1 ? 'that day.' : 'on those days.')}${tri.length ? ` Takes a triptan at other times: ${tri.join(', ')}.`.replace(' at other times', r.length ? '' : ' at other times') : ''}`); }
  const U = {}; for (const x of urgentDays(recs, D.map(x => x.d), set.meds).reverse()) for (const s of x.s) { if (Object.values(L).some(e => e.d.includes(x.d)) && /numb|weakness/.test(s)) continue; (U[s] = U[s] || []).push(x.d); flagged.add(x.d); }
  for (const s in U) top.push(`${s[0].toUpperCase() + s.slice(1)} on ${pl(U[s].length, 'day')}: ${U[s].map(d => `${sd(d)} (${how1(d)})`).join(', ')}.${/speaking|numb|weak|vision|face/.test(s) ? evt(U[s]) : ''}`);
  const sy = k => D.filter(x => (x.sym || []).includes(k)), au = sy('aura'), nu = sy('numb').filter(x => !flagged.has(x.d)), nl = log.find(e => e.what === 'side' && /numb|tingl/i.test(e.note || ''));
  if (au.length) top.push(`Zigzags, flashing lights or blind spots on ${pl(au.length, 'day')}: ${dates(au.map(x => x.d))}. Possible aura.${evt(au.map(x => x.d))}`);
  au.concat(nu).forEach(x => flagged.add(x.d));
  if (nu.length) top.push(`Numbness or tingling on ${pl(nu.length, 'day')}: ${dates(nu.map(x => x.d))}.${nl ? ` The patient logged this as a side effect of ${nl.name}.` : ''}`);
  { const o = ov(D.slice(-30)); if (o >= lim) top.push(`${lim === 10 ? 'Triptans or combination painkillers' : 'Painkillers'} on ${o} of the last 30 days. ${lim} or more days a month, for over 3 months, can itself cause headaches.`); }
  if (D.some(x => x.dur === 5)) top.push(`An attack lasted more than 3 days: ${dates(D.filter(x => x.dur === 5).map(x => x.d))}.`);
  for (const k in FLAGS) if (b[k] === 1) top.push(FLAGS[k] + (k === 'chg' && b.chgt ? ': ' + b.chgt : '') + '.');
  if (b.est === 1) top.push('Uses birth control or hormones with estrogen.' + (au.length ? ' Possible aura is listed above.' : ''));
  if (top.length) add('top', 'Look at this first', { list: top, strong: 1, note: 'Taken from the patient\'s own words.' });
  // 2. the numbers. A month needs 10 answered days to get a column
  const seg = [[60, 89], [30, 59], [0, 29]].map(([a, z]) => D.filter(x => x.d <= addDay(to, -a) && x.d >= addDay(to, -z))), use = seg.map((s, i) => [s, ['61 to 90 days ago', '31 to 60 days ago', 'Last 30 days'][i]]).filter(([s]) => s.filter(x => x.att != null).length >= 10); const cols = use.length > 1 ? use : [[D, `${sd(from)} to ${sd(to)}`]];
  const avg = s => { const p = s.filter(x => isH(x) && x.pain != null).map(x => x.pain); return p.length ? `${(p.reduce((x, y) => x + y) / p.length).toFixed(1)} of 10 (${pl(p.length, 'day')})` : 'not given'; };
  add('sum', 'In short', { head: ['', ...cols.map(c => c[1])], rows: [['Days answered', s => `${s.filter(x => x.att != null).length} of ${s.length}`], ['Headache or migraine days, total', s => s.filter(x => x.kind && !['none', 'other'].includes(x.kind)).length], ['Headache days', s => s.filter(isH).length], ['Days called migraine, no headache', s => s.filter(x => x.kind === 'body').length], ['Separate attacks', s => attacks(s).length], ['Worst pain on headache days, average', avg], ['Days stopped or badly limited', s => s.filter(x => x.dis >= 2 && x.kind && x.kind !== 'none').length], ['Rescue medicine days', s => s.filter(x => rm(x).length).length], [lim === 10 ? 'Triptan or painkiller days (overuse risk starts at 10 a month)' : 'Painkiller days (overuse risk starts at 15 a month)', ov]].map(([l, f]) => [l, ...cols.map(c => String(f(c[0])))]) });
  const pv = (set.meds || []).filter(m => m.cls === 'p' && m.name).map(m => m.name), miss = D.filter(x => x.prev === 0), pvl = []; for (const m of (set.meds || []).filter(m => m.cls === 'p' && m.name)) {
    const dz = log.filter(e => e.name === m.name && e.what === 'dose' && e.d >= from && e.d <= to), nm = m.name + (m.dose ? ` (${dz.length ? 'now ' : ''}${m.dose})` : ''), per = m.per == null ? 1 : m.per, K = { t: [], p: [], x: [], u: [] };
    for (const x of D) { const g = recs[x.d] && recs[x.d].med || {}, c = (g.log || []).filter(l => l[0] === m.name).length; if (per === 0) { if (c) K.t.push(x.d); continue; } if ((g.skip || []).includes(m.name)) K.x.push(x.d); else if (c >= per) K.t.push(x.d); else if (c) K.p.push(x.d); else if (g.prev == null && x.prev === 1) K.t.push(x.d); else if (g.prev == null && x.prev === 0) K.x.push(x.d); else if (!m.since || x.d >= m.since) K.u.push(x.d); }
    pvl.push(per === 0 ? `${nm}, not daily: ${K.t.length ? 'taken ' + dates(K.t) : 'none recorded in this period'}.` : `${nm}, ${['', 'once', 'twice', '3 times'][per]} a day: taken on ${pl(K.t.length, 'day')}${K.p.length ? `, only part of the day's doses on ${dates(K.p)}` : ''}, ${K.x.length ? `missed on ${K.x.length} (${dates(K.x)})` : 'none marked missed'}${K.u.length ? `, not recorded on ${K.u.length}` : ''}.`);
  }
  const E = medEffect(recs, log, to); for (const e of log.slice().sort((x, y) => x.d < y.d ? -1 : 1)) { const x = E.find(z => z.d === e.d && z.name === e.name && z.what === e.what), w = { start: 'Started', stop: 'Stopped', dose: 'Changed dose of', side: 'Side effect from' }[e.what]; pvl.push(`${sd(e.d)}: ${w.toLowerCase()} ${e.name}${e.note ? ', ' + e.note : ''}.${!x ? '' : x.ok ? ` Migraine days per 30 days: ${x.b.r.toFixed(1)} before, ${x.a.r.toFixed(1)} after (${x.b.n} and ${x.a.n} days answered).` : x.b.n < 14 ? ' Not enough diary from before then to compare.' : ' Too soon to compare before and after.'}`); }
  if (pvl.length) add('prev', 'Daily medicine and changes', { list: pvl, note: log.some(e => e.what !== 'side') ? 'Preventive medicines often need 2 to 3 months to show their effect.' : '' });
  const yn = (k, l) => b[k] == null ? '' : `${l}: ${['no', 'yes', 'not sure'][b[k]]}`, bl = [BGT.slice(0, 3).filter(x => b[x[0]]).map(x => `${x[1]}: ${b[x[0]]}`).join('. '), [yn('est', 'Estrogen in birth control or hormones'), yn('plan', 'Could become pregnant or planning to'), yn('hrt', 'Heart disease, stroke or high blood pressure'), yn('risk', 'Smoking, diabetes or high cholesterol'), yn('fam', 'Early stroke or heart attack in close family')].filter(Boolean).join('. '), ...BGT.slice(3).filter(x => b[x[0]]).map(x => `${{ tried: 'Migraine medicines tried before', oth: 'Other medicines and vitamins', cond: 'Other conditions', bp: 'Last blood pressure' }[x[0]]}: ${b[x[0]]}`)].filter(Boolean); if (bl.length) add('bg', 'Background', { list: bl.map(x => /[.!?]$/.test(x) ? x : x + '.') });
  // 3. one square per day
  add('cal', 'Day by day', { cal: D.map(x => ({ d: x.d, k: !x.any || x.att == null && !x.kind ? '' : isH(x) ? 'h' : x.kind === 'body' ? 'b' : 'c', p: isH(x) ? x.pain : null, m: rm(x).length > 0, per: x.period === 1, miss: x.prev === 0, fl: flagged.has(x.d) })) });
  // 4. medicine
  const names = names0, ds = n => { const m = (set.meds || []).find(x => x.name === n); return n + (m && m.dose ? ' ' + m.dose : ''); }, came = x => /came (right |straight )?back|returned|wore off/.test(at(x.d)), R = names.map(m => { const u = rd.filter(x => rm(x).includes(m)), solo = u.filter(x => rm(x).length === 1), w = solo.filter(x => x.relief != null), c = k => w.filter(x => x.relief === k).length, o = [[3, 'gone'], [2, 'mostly helped'], [1, 'helped a little'], [0, 'did nothing']].map(([k, l]) => c(k) ? `${l} ${c(k)}` : '').filter(Boolean), cb = solo.filter(came).length, un = solo.length - w.length;
    return [ds(m), String(u.length), [o.join(', '), cb ? `came back later ${cb}` : '', un ? `result not given ${un}` : '', u.length - solo.length ? `taken with another medicine ${u.length - solo.length}` : ''].filter(Boolean).join('; ')]; }).sort((x, y) => y[1] - x[1]);
  const two = rd.filter(x => x.pf != null || x.relief != null && x.relief < 2 && !came(x)), yes = two.filter(x => x.pf >= 1).length, notes = ['Counts of days, not doses. Numbers this small can\'t show which medicine is better.']; if (two.length) notes.unshift(`Two hours after medicine: an answer on ${two.length} of ${rd.length} medicine days, and symptom-free on ${yes} of those.`);
  const RL = ['did nothing', 'helped a little', 'mostly helped', 'gone'];
  if (R.length && rd.length <= 14) add('med', 'Rescue medicine', { head: ['Day', 'Taken', 'Result'], rows: rd.map(x => { const lg = ((recs[x.d].med || {}).log || []), first = m => (lg.find(z => z[0] === m) || [])[1] || '99', t = rm(x).slice().sort((a, b) => first(a) < first(b) ? -1 : 1).map(m => { const l = lg.filter(z => z[0] === m); return l.length ? `${m}${l[0][2] ? ' ' + l[0][2] : ''}, ${l.map(z => z[1] ? clock(z[1]) : 'no time').join(' and ')}` : ds(m); }); return [sd(x.d), t.join('; '), [x.relief != null ? RL[x.relief] : 'not given', came(x) ? 'came back later' : '', x.pf === 0 ? 'not clear at 2 hours' : x.pf >= 1 ? 'clear at 2 hours' : ''].filter(Boolean).join(', ')]; }), note: `Days taken: ${R.map(z => `${z[0]}, ${z[1]}`).join('; ')}. Too few to show which medicine works better.` });
  else if (R.length) add('med', 'Rescue medicine', { head: ['Medicine', 'Days', 'What happened'], rows: R, list: names.map(m => { const l = D.flatMap(x => ((recs[x.d] && recs[x.d].med || {}).log || []).filter(z => z[0] === m).map(z => `${sd(x.d)}${z[1] ? ' ' + clock(z[1]) : ''}${z[2] && !ds(m).endsWith(z[2]) ? ' (' + z[2] + ')' : ''}`)); return l.length ? `${ds(m)}, ${pl(l.length, 'dose')} ticked off: ${l.slice(-20).join(', ')}.` : ''; }).filter(Boolean), note: notes.join(' ') });
  // 5. what the attacks are like
  const how = [], A = attacks(D), many = A.filter(a => a.length > 1), fl = hd.filter(x => x.feel && x.feel.length), DN = ['', 'under 1 hour', '1 to 4 hours', '4 to 24 hours', '1 to 3 days', 'over 3 days'], one = A.filter(a => a.length === 1 && a[0].dur > 0), lc = [1, 2, 3, 4, 5].map(k => [one.filter(a => a[0].dur === k).length, DN[k]]).filter(x => x[0]);
  if (lc.length || many.length) how.push(`Length: ${[...lc.map(([c, l]) => `${l}, ${pl(c, 'attack')}`), ...(many.length ? [`spread over 2 or more days in a row, ${pl(many.length, 'attack')}`] : [])].join('; ')}.`);
  const wkd = bad.filter(x => x.start === 'night').length; if (wkd) how.push(`There on waking or overnight: ${wkd} of ${pl(bad.length, 'day')}.`);
  if (fl.length) how.push(`Head pain: ${FEELS.map(([k, l]) => [l.toLowerCase().replace(' i ', ' I '), fl.filter(x => x.feel.includes(k)).length]).filter(x => x[1]).map(x => `${x[0]}, ${x[1]}`).join('; ')} (of ${pl(hd.length, 'headache day')}).`);
  const lb = new Set(Object.values(L).flatMap(e => e.d)), cnt = SYM.map(([k, l]) => [l.toLowerCase(), bad.filter(x => (x.sym || []).includes(k) && !(k === 'ache' && lb.has(x.d)) && !['speech', 'aura', 'numb', 'weak'].includes(k)).length, k]).filter(x => x[1]).sort((x, y) => y[1] - x[1]).slice(0, 10); if (cnt.length) how.push(`Also mentioned: ${cnt.map(x => `${x[0]}, ${x[1]}`).join('; ')} (of ${pl(bad.length, 'bad day')}).`);
  { const dz = bad.filter(x => (x.sym || []).includes('dizzy')).map(x => x.d); if (dz.length > 2) how.push(`Dizzy or spinning on ${dates(dz)}.`); }
  if (how.length) add('how', 'What the attacks are like', { list: how, note: 'Symptoms in the box at the top are not repeated here. Only what was mentioned. Not listed means not mentioned, not that it was absent.' });
  // 6. what came before. Two weights: held up in the numbers, or only worth watching
  const T = range(recs, to, 120), tr = triggers(T, set.own), ln = x => `${x.name}: a migraine started after ${x.a} of ${x.n1}, against ${x.c} of ${x.n0} without it.${x.wk ? ` On ${x.wk} of these it was already there on waking, so pain may have cut the sleep short.` : ''}`, sure = x => x.level && x.up && !(x.wk && x.wk >= x.a / 2), hit = tr.filter(sure).slice(0, 5), hint = tr.filter(x => (x.hint || x.level) && x.up && !sure(x)).filter((x, i, a) => !/sleep/i.test(x.name) || a.findIndex(y => /sleep/i.test(y.name)) === i).slice(0, 3), W = warnings(T, set.own).filter(x => x.level && x.up).slice(0, 3), ws = stands(recs, T).slice(0, 3), st = D.filter((x, i) => x.period === 1 && !(D[i - 1] && D[i - 1].period === 1) && !(D[i - 2] && D[i - 2].period === 1)).map(x => x.d), cb = [...hit.map(ln), ...hint.map(x => 'Too early to tell. ' + ln(x)), ...W.map(x => `Felt beforehand, ${x.name.toLowerCase()}: a migraine followed ${x.a} of ${x.n1} times, against ${x.c} of ${x.n0}.`), ...ws.map(x => `Often said beforehand: "${x.name}", around ${x.a} of ${x.n1} attacks and ${x.c} of ${x.n0} other days.`)];
  if (st.length) { const near = A.map(a => a[0].d).filter(d => st.some(s => d >= addDay(s, -2) && d <= addDay(s, 3))); cb.push(`Period started ${dates(st)}. ${near.length ? `Attacks starting from 2 days before to 3 days after: ${dates(near)}.` : 'No attack started within 2 days before or 3 days after.'}`); }
  if (cb.length) add('pre', 'What tended to come before', { list: cb, note: 'Could be coincidence. Some patterns show up by chance, and migraine can itself cause poor sleep or cravings before the pain.' });
  const m0 = (set.mid || [])[0]; if (m0) { const t = m0.a.reduce((x, y) => x + y, 0); add('mid', '3-month impact', { list: [`About ${t} days lost or cut in half over 3 months, from memory, answered ${sd(m0.d)}. Added up the way the MIDAS questionnaire does, where 21 or more is the top band.`] }); }
  // 7. her questions. Suggestions only, and she picks
  const q = [], ch = log.filter(e => e.what === 'start' || e.what === 'dose').map(e => e.d).sort().pop(), young = ch && ch > addDay(to, -60);
  if (Object.keys(L).length) q.push(['limb', `What could be causing the ${Object.keys(L).slice(0, 2).join(' and ')} symptoms? Are my medicines safe with that?`]);
  if (ov(D.slice(-30)) >= lim - 3) q.push(['over', 'Am I taking rescue medicine too often? What is a safe way to cut back?']);
  if (body.length >= 2) q.push(['body', 'Are the days with no headache migraine, or something else?']);
  if (rd.filter(x => came(x) || x.relief != null && x.relief < 2).length >= 2) q.push(['resc', 'What should I do when the medicine doesn\'t work or the migraine comes back?']);
  const sf = log.filter(e => e.what === 'side'); if (sf.length) q.push(['side', `Are these side effects from ${sf[0].name} expected, and will they pass?`]);
  if (young) q.push(['wait', 'How long until we know if the new dose is working?']); else if (pv.length && bad.length >= 4) q.push(['prev', 'Is my daily medicine doing enough?']); else if (!pv.length && hd.length >= 4) q.push(['nopv', 'Would a daily preventive medicine help me?']);
  return { from, to, n, logged: ans.length, name: set.name || '', S, q };
}
const API = { BGT, settle, daily, clock, knownMed, report, limbs, attacks, medChange, medEffect, week, BG, FLAGS, MID, grade, FEELS, twoHour, busy, symL, said, Q, KIND, SYM, MEDS, FOOD, EXPO, medList, questions, parse, answer, redFlag, urgentDays, spots, where, stands, ymd, addDay, logDate, merge, range, fisher, triggers, warnings, rescue, trend, helped, demo };
if (typeof module !== 'undefined') module.exports = API; else root.MJ = API;
})(this);
