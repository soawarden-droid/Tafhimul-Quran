// Tafhimul Quran — premium group messenger. UI in English; people type in any language.
(function(){
'use strict';
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let token=localStorage.getItem('tq-token')||'',me=null,groups=[],cur=null,msgs=[],members=[],seenRows=[],lastId=0,since=null;
let pollT=null,listT=null,heartT=null,replyTo=null,editId=null,role='member',callInfo=null,searchQ='';
let rec=null,recChunks=[],recStart=0,recT=null,pendingFile=null;
let ownerInfo=null,dmPollT=null,dmThreadId=null,dmMsgs=[],dmOther=null,people=[],peopleT=null;
let dmMode='owner',dmSeen=[],dmReply=null,dmEdit=null,directs=[],activeText='tqText',recTarget='group',attachTarget='group';
let groupUnreadAtOpen=0,dmUnreadAtOpen=0;
let channel=null,homeError=false,chPosts=[],chAdmins=[],chPollT=null,chEdit=null,chPhoto=null,chOpenFlag=false;
const EMOJI_DATA=[["😀","grinning face","Smileys"],["😁","grinning face with smiling eyes","Smileys"],["😂","face with tears of joy","Smileys"],["😃","smiling face with open mouth","Smileys"],["😄","smiling face with open mouth and smiling eyes","Smileys"],["😅","smiling face with open mouth and cold sweat","Smileys"],["😆","smiling face with open mouth and tightly-closed eyes","Smileys"],["😇","smiling face with halo","Smileys"],["😈","smiling face with horns","Smileys"],["😉","winking face","Smileys"],["😊","smiling face with smiling eyes","Smileys"],["😋","face savouring delicious food","Smileys"],["😌","relieved face","Smileys"],["😍","smiling face with heart-shaped eyes","Smileys"],["😎","smiling face with sunglasses","Smileys"],["😏","smirking face","Smileys"],["😐","neutral face","Smileys"],["😑","expressionless face","Smileys"],["😒","unamused face","Smileys"],["😓","face with cold sweat","Smileys"],["😔","pensive face","Smileys"],["😕","confused face","Smileys"],["😖","confounded face","Smileys"],["😗","kissing face","Smileys"],["😘","face throwing a kiss","Smileys"],["😙","kissing face with smiling eyes","Smileys"],["😚","kissing face with closed eyes","Smileys"],["😛","face with stuck-out tongue","Smileys"],["😜","face with stuck-out tongue and winking eye","Smileys"],["😝","face with stuck-out tongue and tightly-closed eyes","Smileys"],["😞","disappointed face","Smileys"],["😟","worried face","Smileys"],["😠","angry face","Smileys"],["😡","pouting face","Smileys"],["😢","crying face","Smileys"],["😣","persevering face","Smileys"],["😤","face with look of triumph","Smileys"],["😥","disappointed but relieved face","Smileys"],["😦","frowning face with open mouth","Smileys"],["😧","anguished face","Smileys"],["😨","fearful face","Smileys"],["😩","weary face","Smileys"],["😪","sleepy face","Smileys"],["😫","tired face","Smileys"],["😬","grimacing face","Smileys"],["😭","loudly crying face","Smileys"],["😮","face with open mouth","Smileys"],["😯","hushed face","Smileys"],["😰","face with open mouth and cold sweat","Smileys"],["😱","face screaming in fear","Smileys"],["😲","astonished face","Smileys"],["😳","flushed face","Smileys"],["😴","sleeping face","Smileys"],["😵","dizzy face","Smileys"],["😶","face without mouth","Smileys"],["😷","face with medical mask","Smileys"],["😸","grinning cat face with smiling eyes","Smileys"],["😹","cat face with tears of joy","Smileys"],["😺","smiling cat face with open mouth","Smileys"],["😻","smiling cat face with heart-shaped eyes","Smileys"],["😼","cat face with wry smile","Smileys"],["😽","kissing cat face with closed eyes","Smileys"],["😾","pouting cat face","Smileys"],["😿","crying cat face","Smileys"],["🙀","weary cat face","Smileys"],["🙁","slightly frowning face","Smileys"],["🙂","slightly smiling face","Smileys"],["🙃","upside-down face","Smileys"],["🙄","face with rolling eyes","Smileys"],["🙅","face with no good gesture","Smileys"],["🙆","face with ok gesture","Smileys"],["🙇","person bowing deeply","Smileys"],["🙈","see-no-evil monkey","Smileys"],["🙉","hear-no-evil monkey","Smileys"],["🙊","speak-no-evil monkey","Smileys"],["🙋","happy person raising one hand","Smileys"],["🙌","person raising both hands in celebration","Smileys"],["🙍","person frowning","Smileys"],["🙎","person with pouting face","Smileys"],["🙏","person with folded hands","Smileys"],["🤐","zipper-mouth face","Smileys"],["🤑","money-mouth face","Smileys"],["🤒","face with thermometer","Smileys"],["🤓","nerd face","Smileys"],["🤔","thinking face","Smileys"],["🤕","face with head-bandage","Smileys"],["🤖","robot face","Smileys"],["🤗","hugging face","Smileys"],["🤘","sign of the horns","Smileys"],["🤙","call me hand","Smileys"],["🤚","raised back of hand","Smileys"],["🤛","left-facing fist","Smileys"],["🤜","right-facing fist","Smileys"],["🤝","handshake","Smileys"],["🤞","hand with index and middle fingers crossed","Smileys"],["🤟","i love you hand sign","Smileys"],["🤠","face with cowboy hat","Smileys"],["🤡","clown face","Smileys"],["🤢","nauseated face","Smileys"],["🤣","rolling on the floor laughing","Smileys"],["🤤","drooling face","Smileys"],["🤥","lying face","Smileys"],["🤦","face palm","Smileys"],["🤧","sneezing face","Smileys"],["🤨","face with one eyebrow raised","Smileys"],["🤩","grinning face with star eyes","Smileys"],["🤪","grinning face with one large and one small eye","Smileys"],["🤫","face with finger covering closed lips","Smileys"],["🤬","serious face with symbols covering mouth","Smileys"],["🤭","smiling face with smiling eyes and hand covering mouth","Smileys"],["🤮","face with open mouth vomiting","Smileys"],["🤯","shocked face with exploding head","Smileys"],["🥰","smiling face with smiling eyes and three hearts","Smileys"],["🥱","yawning face","Smileys"],["🥲","smiling face with tear","Smileys"],["🥳","face with party horn and party hat","Smileys"],["🥴","face with uneven eyes and wavy mouth","Smileys"],["🥵","overheated face","Smileys"],["🥶","freezing face","Smileys"],["🥸","disguised face","Smileys"],["🥹","face holding back tears","Smileys"],["🥺","face with pleading eyes","Smileys"],["🧐","face with monocle","Smileys"],["👋","waving hand sign","People"],["👌","ok hand sign","People"],["👍","thumbs up sign","People"],["👎","thumbs down sign","People"],["👏","clapping hands sign","People"],["👐","open hands sign","People"],["👦","boy","People"],["👧","girl","People"],["👨","man","People"],["👩","woman","People"],["👪","family","People"],["👫","man and woman holding hands","People"],["👬","two men holding hands","People"],["👭","two women holding hands","People"],["👮","police officer","People"],["👯","woman with bunny ears","People"],["👰","bride with veil","People"],["👱","person with blond hair","People"],["👲","man with gua pi mao","People"],["👳","man with turban","People"],["👴","older man","People"],["👵","older woman","People"],["👶","baby","People"],["👷","construction worker","People"],["👸","princess","People"],["👹","japanese ogre","People"],["👺","japanese goblin","People"],["👻","ghost","People"],["👼","baby angel","People"],["👽","extraterrestrial alien","People"],["👾","alien monster","People"],["👿","imp","People"],["💀","skull","People"],["💁","information desk person","People"],["💂","guardsman","People"],["💃","dancer","People"],["💄","lipstick","People"],["💅","nail polish","People"],["💆","face massage","People"],["💇","haircut","People"],["🧑","adult","People"],["🧒","child","People"],["🧓","older adult","People"],["🧔","bearded person","People"],["🧕","person with headscarf","People"],["🧖","person in steamy room","People"],["🧗","person climbing","People"],["🧘","person in lotus position","People"],["🧙","mage","People"],["🧚","fairy","People"],["🧛","vampire","People"],["🧜","merperson","People"],["🧝","elf","People"],["🕺","man dancing","People"],["❤","heavy black heart","Hearts"],["💛","yellow heart","Hearts"],["💜","purple heart","Hearts"],["💝","heart with ribbon","Hearts"],["💞","revolving hearts","Hearts"],["💟","heart decoration","Hearts"],["🖤","black heart","Hearts"],["🤍","white heart","Hearts"],["🤎","brown heart","Hearts"],["🧡","orange heart","Hearts"],["✨","sparkles","Hearts"],["⭐","white medium star","Hearts"],["🌟","glowing star","Hearts"],["🌠","shooting star","Hearts"],["🐀","rat","Animals"],["🐁","mouse","Animals"],["🐂","ox","Animals"],["🐃","water buffalo","Animals"],["🐄","cow","Animals"],["🐅","tiger","Animals"],["🐆","leopard","Animals"],["🐇","rabbit","Animals"],["🐈","cat","Animals"],["🐉","dragon","Animals"],["🐊","crocodile","Animals"],["🐋","whale","Animals"],["🐌","snail","Animals"],["🐍","snake","Animals"],["🐎","horse","Animals"],["🐏","ram","Animals"],["🐐","goat","Animals"],["🐑","sheep","Animals"],["🐒","monkey","Animals"],["🐓","rooster","Animals"],["🐔","chicken","Animals"],["🐕","dog","Animals"],["🐖","pig","Animals"],["🐗","boar","Animals"],["🐘","elephant","Animals"],["🐙","octopus","Animals"],["🐚","spiral shell","Animals"],["🐛","bug","Animals"],["🐜","ant","Animals"],["🐝","honeybee","Animals"],["🐞","lady beetle","Animals"],["🐟","fish","Animals"],["🐠","tropical fish","Animals"],["🐡","blowfish","Animals"],["🐢","turtle","Animals"],["🐣","hatching chick","Animals"],["🐤","baby chick","Animals"],["🐥","front-facing baby chick","Animals"],["🐦","bird","Animals"],["🐧","penguin","Animals"],["🐨","koala","Animals"],["🐩","poodle","Animals"],["🐪","dromedary camel","Animals"],["🐫","bactrian camel","Animals"],["🐬","dolphin","Animals"],["🐭","mouse face","Animals"],["🐮","cow face","Animals"],["🐯","tiger face","Animals"],["🐰","rabbit face","Animals"],["🐱","cat face","Animals"],["🐲","dragon face","Animals"],["🐳","spouting whale","Animals"],["🐴","horse face","Animals"],["🐵","monkey face","Animals"],["🐶","dog face","Animals"],["🐷","pig face","Animals"],["🐸","frog face","Animals"],["🐹","hamster face","Animals"],["🐺","wolf face","Animals"],["🐻","bear face","Animals"],["🐼","panda face","Animals"],["🐽","pig nose","Animals"],["🐾","paw prints","Animals"],["🦀","crab","Animals"],["🦁","lion face","Animals"],["🦂","scorpion","Animals"],["🦃","turkey","Animals"],["🦄","unicorn face","Animals"],["🦅","eagle","Animals"],["🦆","duck","Animals"],["🦇","bat","Animals"],["🦈","shark","Animals"],["🦉","owl","Animals"],["🦊","fox face","Animals"],["🦋","butterfly","Animals"],["🦌","deer","Animals"],["🦍","gorilla","Animals"],["🦎","lizard","Animals"],["🦏","rhinoceros","Animals"],["🦐","shrimp","Animals"],["🦑","squid","Animals"],["🦒","giraffe face","Animals"],["🦓","zebra face","Animals"],["🦔","hedgehog","Animals"],["🦕","sauropod","Animals"],["🦖","t-rex","Animals"],["🦗","cricket","Animals"],["🦘","kangaroo","Animals"],["🦙","llama","Animals"],["🦚","peacock","Animals"],["🦛","hippopotamus","Animals"],["🦜","parrot","Animals"],["🦝","raccoon","Animals"],["🦞","lobster","Animals"],["🦟","mosquito","Animals"],["🦠","microbe","Animals"],["🦡","badger","Animals"],["🦢","swan","Animals"],["🦣","mammoth","Animals"],["🦤","dodo","Animals"],["🦥","sloth","Animals"],["🦦","otter","Animals"],["🦧","orangutan","Animals"],["🦨","skunk","Animals"],["🦩","flamingo","Animals"],["🦪","oyster","Animals"],["🦫","beaver","Animals"],["🦬","bison","Animals"],["🦭","seal","Animals"],["🦮","guide dog","Animals"],["🌱","seedling","Animals"],["🌲","evergreen tree","Animals"],["🌳","deciduous tree","Animals"],["🌴","palm tree","Animals"],["🌵","cactus","Animals"],["🌶","hot pepper","Animals"],["🌷","tulip","Animals"],["🌸","cherry blossom","Animals"],["🌹","rose","Animals"],["🌺","hibiscus","Animals"],["🌻","sunflower","Animals"],["🌼","blossom","Animals"],["🌽","ear of maize","Animals"],["🌾","ear of rice","Animals"],["🌿","herb","Animals"],["🍀","four leaf clover","Animals"],["🍁","maple leaf","Animals"],["🍂","fallen leaf","Animals"],["🍃","leaf fluttering in wind","Animals"],["🍎","red apple","Food"],["🍏","green apple","Food"],["🍐","pear","Food"],["🍑","peach","Food"],["🍒","cherries","Food"],["🍓","strawberry","Food"],["🍔","hamburger","Food"],["🍕","slice of pizza","Food"],["🍖","meat on bone","Food"],["🍗","poultry leg","Food"],["🍘","rice cracker","Food"],["🍙","rice ball","Food"],["🍚","cooked rice","Food"],["🍛","curry and rice","Food"],["🍜","steaming bowl","Food"],["🍝","spaghetti","Food"],["🍞","bread","Food"],["🍟","french fries","Food"],["🍠","roasted sweet potato","Food"],["🍡","dango","Food"],["🍢","oden","Food"],["🍣","sushi","Food"],["🍤","fried shrimp","Food"],["🍥","fish cake with swirl design","Food"],["🍦","soft ice cream","Food"],["🍧","shaved ice","Food"],["🍨","ice cream","Food"],["🍩","doughnut","Food"],["🍪","cookie","Food"],["🍫","chocolate bar","Food"],["🍬","candy","Food"],["🍭","lollipop","Food"],["🍮","custard","Food"],["🍯","honey pot","Food"],["🍰","shortcake","Food"],["🍱","bento box","Food"],["🍲","pot of food","Food"],["🍳","cooking","Food"],["🍴","fork and knife","Food"],["🍵","teacup without handle","Food"],["🍶","sake bottle and cup","Food"],["🍷","wine glass","Food"],["🍸","cocktail glass","Food"],["🍹","tropical drink","Food"],["🍺","beer mug","Food"],["🍻","clinking beer mugs","Food"],["🍼","baby bottle","Food"],["🍽","fork and knife with plate","Food"],["🍾","bottle with popping cork","Food"],["🍿","popcorn","Food"],["🥐","croissant","Food"],["🥑","avocado","Food"],["🥒","cucumber","Food"],["🥓","bacon","Food"],["🥔","potato","Food"],["🥕","carrot","Food"],["🥖","baguette bread","Food"],["🥗","green salad","Food"],["🥘","shallow pan of food","Food"],["🥙","stuffed flatbread","Food"],["🥚","egg","Food"],["🥛","glass of milk","Food"],["🥜","peanuts","Food"],["🥝","kiwifruit","Food"],["🥞","pancakes","Food"],["🥟","dumpling","Food"],["🥠","fortune cookie","Food"],["🥡","takeout box","Food"],["🥢","chopsticks","Food"],["🥣","bowl with spoon","Food"],["🥤","cup with straw","Food"],["🥥","coconut","Food"],["🥦","broccoli","Food"],["🥧","pie","Food"],["🥨","pretzel","Food"],["🥩","cut of meat","Food"],["🥪","sandwich","Food"],["🥫","canned food","Food"],["🥬","leafy green","Food"],["🥭","mango","Food"],["🥮","moon cake","Food"],["🥯","bagel","Food"],["☕","hot beverage","Food"],["🚀","rocket","Travel"],["🚁","helicopter","Travel"],["🚂","steam locomotive","Travel"],["🚃","railway car","Travel"],["🚄","high-speed train","Travel"],["🚅","high-speed train with bullet nose","Travel"],["🚆","train","Travel"],["🚇","metro","Travel"],["🚈","light rail","Travel"],["🚉","station","Travel"],["🚊","tram","Travel"],["🚋","tram car","Travel"],["🚌","bus","Travel"],["🚍","oncoming bus","Travel"],["🚎","trolleybus","Travel"],["🚏","bus stop","Travel"],["🚐","minibus","Travel"],["🚑","ambulance","Travel"],["🚒","fire engine","Travel"],["🚓","police car","Travel"],["🚔","oncoming police car","Travel"],["🚕","taxi","Travel"],["🚖","oncoming taxi","Travel"],["🚗","automobile","Travel"],["🚘","oncoming automobile","Travel"],["🚙","recreational vehicle","Travel"],["🚚","delivery truck","Travel"],["🚛","articulated lorry","Travel"],["🚜","tractor","Travel"],["🚝","monorail","Travel"],["🚞","mountain railway","Travel"],["🚟","suspension railway","Travel"],["🚠","mountain cableway","Travel"],["🚡","aerial tramway","Travel"],["🚢","ship","Travel"],["🚣","rowboat","Travel"],["🚤","speedboat","Travel"],["🚥","horizontal traffic light","Travel"],["🚦","vertical traffic light","Travel"],["🚧","construction sign","Travel"],["🚨","police cars revolving light","Travel"],["🚩","triangular flag on post","Travel"],["🚪","door","Travel"],["🚫","no entry sign","Travel"],["🚬","smoking symbol","Travel"],["🚭","no smoking symbol","Travel"],["🚮","put litter in its place symbol","Travel"],["🚯","do not litter symbol","Travel"],["🚰","potable water symbol","Travel"],["🚱","non-potable water symbol","Travel"],["🚲","bicycle","Travel"],["🚳","no bicycles","Travel"],["🚴","bicyclist","Travel"],["🚵","mountain bicyclist","Travel"],["🚶","pedestrian","Travel"],["🚷","no pedestrians","Travel"],["🚸","children crossing","Travel"],["🚹","mens symbol","Travel"],["🚺","womens symbol","Travel"],["🚻","restroom","Travel"],["🚼","baby symbol","Travel"],["🚽","toilet","Travel"],["🚾","water closet","Travel"],["🚿","shower","Travel"],["🛀","bath","Travel"],["🛁","bathtub","Travel"],["🛂","passport control","Travel"],["🛃","customs","Travel"],["🛄","baggage claim","Travel"],["🛅","left luggage","Travel"],["🌍","earth globe europe-africa","Travel"],["🌎","earth globe americas","Travel"],["🌏","earth globe asia-australia","Travel"],["🌐","globe with meridians","Travel"],["🌙","crescent moon","Travel"],["🌚","new moon with face","Travel"],["🌛","first quarter moon with face","Travel"],["🌜","last quarter moon with face","Travel"],["☀","black sun with rays","Travel"],["☁","cloud","Travel"],["☂","umbrella","Travel"],["☃","snowman","Travel"],["☄","comet","Travel"],["⛅","sun behind cloud","Travel"],["🌈","rainbow","Travel"],["❄","snowflake","Travel"],["🔥","fire","Travel"],["💧","droplet","Travel"],["💡","electric light bulb","Things"],["💢","anger symbol","Things"],["💣","bomb","Things"],["💤","sleeping symbol","Things"],["💥","collision symbol","Things"],["💦","splashing sweat symbol","Things"],["💨","dash symbol","Things"],["💩","pile of poo","Things"],["💪","flexed biceps","Things"],["💫","dizzy symbol","Things"],["💬","speech balloon","Things"],["💭","thought balloon","Things"],["💮","white flower","Things"],["💯","hundred points symbol","Things"],["💰","money bag","Things"],["💱","currency exchange","Things"],["💲","heavy dollar sign","Things"],["💳","credit card","Things"],["💴","banknote with yen sign","Things"],["💵","banknote with dollar sign","Things"],["💶","banknote with euro sign","Things"],["💷","banknote with pound sign","Things"],["💸","money with wings","Things"],["💹","chart with upwards trend and yen sign","Things"],["💺","seat","Things"],["💻","personal computer","Things"],["💼","briefcase","Things"],["💽","minidisc","Things"],["💾","floppy disk","Things"],["💿","optical disc","Things"],["📀","dvd","Things"],["📁","file folder","Things"],["📂","open file folder","Things"],["📃","page with curl","Things"],["📄","page facing up","Things"],["📅","calendar","Things"],["📆","tear-off calendar","Things"],["📇","card index","Things"],["📈","chart with upwards trend","Things"],["📉","chart with downwards trend","Things"],["📊","bar chart","Things"],["📋","clipboard","Things"],["📌","pushpin","Things"],["📍","round pushpin","Things"],["📎","paperclip","Things"],["📏","straight ruler","Things"],["📐","triangular ruler","Things"],["📑","bookmark tabs","Things"],["📒","ledger","Things"],["📓","notebook","Things"],["📔","notebook with decorative cover","Things"],["📕","closed book","Things"],["📖","open book","Things"],["📗","green book","Things"],["📘","blue book","Things"],["📙","orange book","Things"],["📚","books","Things"],["📛","name badge","Things"],["📜","scroll","Things"],["📝","memo","Things"],["📞","telephone receiver","Things"],["📟","pager","Things"],["📠","fax machine","Things"],["📡","satellite antenna","Things"],["📢","public address loudspeaker","Things"],["📣","cheering megaphone","Things"],["📤","outbox tray","Things"],["📥","inbox tray","Things"],["📦","package","Things"],["📧","e-mail symbol","Things"],["📨","incoming envelope","Things"],["📩","envelope with downwards arrow above","Things"],["📪","closed mailbox with lowered flag","Things"],["📫","closed mailbox with raised flag","Things"],["📬","open mailbox with raised flag","Things"],["📭","open mailbox with lowered flag","Things"],["📮","postbox","Things"],["📯","postal horn","Things"],["📰","newspaper","Things"],["📱","mobile phone","Things"],["📲","mobile phone with rightwards arrow at left","Things"],["📳","vibration mode","Things"],["📴","mobile phone off","Things"],["📵","no mobile phones","Things"],["📶","antenna with bars","Things"],["📷","camera","Things"],["📸","camera with flash","Things"],["📹","video camera","Things"],["📺","television","Things"],["📻","radio","Things"],["📼","videocassette","Things"],["📽","film projector","Things"],["📾","portable stereo","Things"],["📿","prayer beads","Things"],["🔑","key","Things"],["🏠","house building","Things"],["🏡","house with garden","Things"],["🕌","mosque","Things"],["🕍","synagogue","Things"],["☪","star and crescent","Things"],["🛐","place of worship","Things"],["✅","white heavy check mark","Symbols"],["❌","cross mark","Symbols"],["⚠","warning sign","Symbols"],["ℹ","information source","Symbols"],["➕","heavy plus sign","Symbols"],["➖","heavy minus sign","Symbols"],["➗","heavy division sign","Symbols"],["❓","black question mark ornament","Symbols"],["❔","white question mark ornament","Symbols"],["❕","white exclamation mark ornament","Symbols"],["‼","double exclamation mark","Symbols"],["🎉","party popper","Symbols"],["🎊","confetti ball","Symbols"],["🏆","trophy","Symbols"],["👑","crown","Symbols"],["💎","gem stone","Symbols"],["🤲","palms up together dua prayer","People"],["🕋","kaaba mecca","Things"],["☪️","islam crescent","Symbols"]];
const EMOJI_CATS=['Recent','Smileys','People','Hearts','Animals','Food','Travel','Things','Symbols'];
async function api(action,data={},timeoutMs=12000){const ctl=('AbortController' in window)?new AbortController():null;
 const timer=ctl?setTimeout(()=>ctl.abort(),timeoutMs):null;let r;
 try{r=await fetch('api/group',{method:'POST',headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify({action,...data}),signal:ctl?ctl.signal:undefined});}
 catch(e){if(timer)clearTimeout(timer);throw Object.assign(new Error('timeout'),{status:0,timeout:true});}
 if(timer)clearTimeout(timer);
 const j=await r.json().catch(()=>({}));if(!r.ok)throw Object.assign(new Error(j.error||('http'+r.status)),{j,status:r.status});return j;}
const MGR_NAME='عزت الله متواضع';
function toast(t){document.querySelectorAll('.tq-toast').forEach(x=>x.remove());
 const raw=String(t||'');const icon=/✓|🎉|🌙/.test(raw)?'✓':/🔒|🕌/.test(raw)?'🔒':/could not|failed|wrong|not |No |Too |⚠/i.test(raw)?'!':'🌙';
 const clean=raw.replace(/^[✓🎉🌙🔒⚠️!\s]+/,'');
 const d=document.createElement('div');d.className='tq-toast';d.setAttribute('role','status');
 d.innerHTML=`<span class="tq-toast-ico">${icon}</span><span dir="auto">${esc(clean)}</span>`;
 document.body.appendChild(d);requestAnimationFrame(()=>d.classList.add('show'));
 setTimeout(()=>{d.classList.remove('show');setTimeout(()=>d.remove(),260);},3000);}
let lastErrToast=0;
function showChatError(){const now=Date.now();if(now-lastErrToast<4000)return;lastErrToast=now;
 try{toast('⚠️ یک مشکل پیش آمد — دوباره کوشش کنید');}catch(e){}}
addEventListener('error',e=>{if(e&&e.message&&!/ResizeObserver|Script error/.test(e.message))showChatError();});
addEventListener('unhandledrejection',()=>showChatError());
let popupCb=null;
function popup(o){popupCb=o.onOk||null;
 sheet(`<div class="tq-pop"><div class="tq-pop-ico ${o.danger?'danger':''}">${o.icon||'🌙'}</div>
 <h2 dir="auto">${esc(o.title||'')}</h2><p dir="auto">${esc(o.msg||'')}</p>
 <button class="tq-btn ${o.danger?'danger':''}" onclick="tqPopupOk()">${esc(o.ok||'OK')}</button>
 ${o.cancel?`<button class="tq-btn ghost" onclick="tqSheetClose()">${esc(o.cancel)}</button>`:''}</div>`);}
window.tqPopupOk=()=>{const cb=popupCb;popupCb=null;closeSheet();if(cb)cb();};
function friendly(e,fallback){const m=(e&&e.message)||'';
 return {'timeout':'No internet — check connection and try again','blocked':'You cannot write here','big':'Too big — maximum about 500 KB','photo-big':'Photo too big — maximum 200 KB','invite':'Invite code is not correct','name':'Write a group name','no-user':'No person with that @username'}[m]||fallback||'Something went wrong — try again';}
const initials=n=>String(n||'?').trim().split(/\s+/).slice(0,2).map(x=>x[0]).join('').toUpperCase()||'?';
const hue=n=>{let h=0;for(const c of String(n||''))h=(h*31+c.charCodeAt(0))%360;return h;};
function avatar(name,photo,size,online){return `<span class="tq-avw" style="--s:${size||44}px">${photo?`<img class="tq-ava" src="${photo}" alt="">`:`<span class="tq-ava tq-ini" style="background:linear-gradient(135deg,hsl(${hue(name)},55%,38%),hsl(${(hue(name)+50)%360},60%,26%))">${esc(initials(name))}</span>`}${online?'<i class="tq-dot"></i>':''}</span>`;}
const isOnline=u=>u&&u.last_seen&&(Date.now()-new Date(u.last_seen))<45000;
function lastSeen(u){if(!u||!u.last_seen)return 'last seen recently';const d=new Date(u.last_seen),s=(Date.now()-d)/1000;
 if(s<45)return 'online';if(s<3600)return 'last seen '+Math.max(1,Math.round(s/60))+' min ago';
 if(d.toDateString()===new Date().toDateString())return 'last seen today '+d.toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});
 return 'last seen '+d.toLocaleDateString([],{day:'numeric',month:'short'})+' '+d.toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});}
const clock=t=>new Date(t).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});
function dayLabel(t){const d=new Date(t),n=new Date();if(d.toDateString()===n.toDateString())return 'Today';
 const y=new Date(n-864e5);if(d.toDateString()===y.toDateString())return 'Yesterday';
 return d.toLocaleDateString([],{weekday:'long',day:'numeric',month:'long'});}
function preview(g){if(!g.last_body&&!g.last_kind)return 'No messages yet';
 const who=g.last_sender?g.last_sender.split(' ')[0]+': ':'';
 if(g.last_kind==='system')return String(g.last_body||'').slice(0,80);
 if(g.last_kind==='photo')return who+'📷 Photo';if(g.last_kind==='voice')return who+'🎤 Voice message';
 if(g.last_kind==='video')return who+'🎬 Video';if(g.last_kind==='file')return who+'📎 File';
 return who+String(g.last_body||'').slice(0,80);}
function injectCss(){if($('tq-css'))return;const st=document.createElement('style');st.id='tq-css';st.textContent=`
.tqapp{position:fixed;inset:0;z-index:60;background:#071a14;color:#f3efe4;font-family:system-ui,'Segoe UI',Tahoma,sans-serif;display:flex;flex-direction:column;direction:ltr;text-align:left}
.tqapp *{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
.tq-top{display:flex;align-items:center;gap:10px;padding:calc(10px + env(safe-area-inset-top)) 14px 10px;background:linear-gradient(180deg,#0b2b20,#09231a);border-bottom:1px solid #c9a45c33;box-shadow:0 6px 24px #0007;z-index:5}
.tq-top h1{font-size:20px;margin:0;color:#f6e7bd;letter-spacing:.2px}.tq-top .sub{font-size:12.5px;color:#a9bfa9;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tq-icon{width:42px;height:42px;flex:0 0 42px;border-radius:50%;border:0;background:#ffffff12;color:#f3efe4;font-size:19px;cursor:pointer;display:grid;place-items:center}
.tq-icon:active{background:#ffffff26}.tq-grow{flex:1;min-width:0}
.tq-search{margin:12px 14px 4px;display:flex;align-items:center;gap:8px;background:#0d2d21;border:1px solid #ffffff1c;border-radius:99px;padding:0 16px}
.tq-search input{flex:1;background:none;border:0;outline:0;color:#fff;font:inherit;padding:13px 0}
.tq-list{flex:1;overflow:auto;padding:8px 8px calc(20px + env(safe-area-inset-bottom))}
.tq-row{display:flex;gap:13px;align-items:center;width:100%;text-align:left;background:none;border:0;color:inherit;font:inherit;padding:12px 10px;border-radius:20px;cursor:pointer}
.tq-row:active{background:#ffffff10}.tq-row .nm{font-weight:700;font-size:16.5px;display:flex;gap:8px;align-items:center}
.tq-row .pv{color:#a9bfa9;font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:2px}
.tq-row .tm{color:#8fa58f;font-size:12px;white-space:nowrap}.tq-unread{background:#c9a45c;color:#122a1e;font-weight:800;font-size:12px;min-width:23px;height:23px;border-radius:99px;display:grid;place-items:center;padding:0 7px;margin-top:5px}
.tq-avw{position:relative;display:inline-grid;flex:0 0 auto}.tq-ava{width:var(--s);height:var(--s);border-radius:50%;object-fit:cover;display:grid;place-items:center}
.tq-ini{color:#fff;font-weight:800;font-size:calc(var(--s)*.36)}.tq-dot{position:absolute;right:1px;bottom:1px;width:13px;height:13px;border-radius:50%;background:#35d07f;border:2.5px solid #09231a}
.tq-fab{position:absolute;right:20px;bottom:calc(24px + env(safe-area-inset-bottom));width:60px;height:60px;border-radius:20px;border:0;background:linear-gradient(145deg,#e3c47c,#b98f3e);color:#122a1e;font-size:28px;box-shadow:0 14px 34px #000a;cursor:pointer;z-index:6}
.tq-auth{flex:1;overflow:auto;display:grid;place-items:center;padding:22px;background:radial-gradient(700px 420px at 50% -10%,#14532d88,transparent),#071a14}
.tq-card{width:min(430px,100%);background:#0b2b20e8;border:1px solid #c9a45c44;border-radius:28px;padding:28px 24px;box-shadow:0 24px 60px #0009}
.tq-card h1{margin:6px 0 4px;color:#f6e7bd;font-size:27px}.tq-card p{color:#a9bfa9;line-height:1.65}
.tq-field{width:100%;background:#071a14;border:1px solid #ffffff24;border-radius:16px;color:#fff;font:inherit;padding:15px 16px;margin:7px 0;outline:0}
.tq-field:focus{border-color:#c9a45c}.tq-btn{width:100%;border:0;border-radius:16px;padding:15px;font:inherit;font-weight:800;background:linear-gradient(145deg,#e3c47c,#b98f3e);color:#122a1e;cursor:pointer;margin-top:9px}
.tq-btn.ghost{background:#ffffff12;color:#f3efe4}.tq-btn.danger{background:#5a1f1f;color:#ffd7d7}
.tq-tabs{display:flex;background:#071a14;border-radius:16px;padding:4px;margin:16px 0 8px}.tq-tabs button{flex:1;border:0;background:none;color:#a9bfa9;font:inherit;font-weight:700;padding:11px;border-radius:12px;cursor:pointer}
.tq-tabs button.on{background:#c9a45c;color:#122a1e}
.tq-msgs{flex:1;overflow:auto;padding:16px 12px 10px;display:flex;flex-direction:column;gap:3px;background:radial-gradient(600px 300px at 85% 0%,#14532d55,transparent),radial-gradient(500px 260px at 0% 100%,#c9a45c18,transparent),#071a14}
.tq-day{align-self:center;background:#0d2d21d9;border:1px solid #ffffff1a;color:#cfe0d2;font-size:12px;font-weight:700;padding:5px 14px;border-radius:99px;margin:14px 0 8px}
.tq-line{display:flex;gap:8px;align-items:flex-end;max-width:100%}.tq-line.mine{justify-content:flex-end}
.tq-b{-webkit-user-select:text;user-select:text;-webkit-touch-callout:default;position:relative;max-width:min(78%,520px);background:#123528;border:1px solid #ffffff14;border-radius:20px 20px 20px 7px;padding:9px 13px 7px;box-shadow:0 5px 16px #0006;word-break:break-word;line-height:1.55}
.tq-line.mine .tq-b{background:linear-gradient(150deg,#1d5c3a,#17492e);border-color:#c9a45c33;border-radius:20px 20px 7px 20px}
.tq-b .who{font-size:12.5px;font-weight:800;margin-bottom:2px}.tq-b .txt{unicode-bidi:plaintext;white-space:pre-wrap;font-size:15.5px}
.tq-meta{float:right;font-size:11px;color:#9db8a2;margin:8px 0 0 12px;white-space:nowrap}.tq-tick{color:#7dd3fc;font-weight:900;letter-spacing:-2px}
.tq-quote{border-left:3px solid #c9a45c;background:#00000033;border-radius:10px;padding:6px 10px;margin-bottom:7px;font-size:13.5px;color:#d8e4d2;cursor:pointer}
.tq-fwd{font-size:11.5px;color:#c9a45c;font-style:italic;margin-bottom:3px}
.tq-photo{max-width:100%;width:320px;border-radius:15px;display:block;cursor:pointer}.tq-video{max-width:100%;width:320px;border-radius:15px;display:block;background:#000}
.tq-file{display:flex;gap:11px;align-items:center;color:#f3efe4;text-decoration:none;background:#00000030;border-radius:14px;padding:11px}
.tq-voice{display:flex;gap:10px;align-items:center;min-width:210px}.tq-voice audio{width:190px;height:38px}
.tq-reacts{display:flex;gap:4px;margin-top:6px;flex-wrap:wrap}.tq-reacts span{background:#071a14;border:1px solid #c9a45c55;border-radius:99px;padding:1px 8px;font-size:13px}
.tq-menu-btn{position:absolute;top:2px;right:4px;border:0;background:none;color:#cfe0d2;opacity:.55;font-size:15px;cursor:pointer;padding:4px}
.tq-sys{align-self:center;background:#0d2d21b8;border:1px solid #c9a45c33;color:#d8e6d8;font-size:12.5px;font-weight:600;padding:6px 16px;border-radius:99px;margin:10px 0 6px;text-align:center;max-width:88%}
.tq-line{position:relative}.tq-b{touch-action:pan-y;will-change:transform}
.tq-swipe-ico{position:absolute;top:50%;transform:translateY(-50%);width:34px;height:34px;border-radius:50%;background:#c9a45c;color:#122a1e;display:grid;place-items:center;font-size:17px;opacity:0;pointer-events:none;z-index:2}
.tq-unread-pv{color:#f3efe4!important;font-weight:700}.tq-unread-tm{color:#e3c47c!important;font-weight:800}
.tq-flash{animation:tqflash 1.4s}@keyframes tqflash{0%,60%{box-shadow:0 0 0 3px #c9a45c}100%{box-shadow:none}}
.tq-pinbar{display:flex;gap:10px;align-items:center;background:#0d2d21;border-bottom:1px solid #c9a45c33;padding:8px 16px;font-size:13.5px;cursor:pointer}
.tq-callbar{display:flex;gap:10px;align-items:center;background:linear-gradient(90deg,#14532d,#0d2d21);padding:10px 16px;font-size:14px}
.tq-callbar button{margin-left:auto;border:0;border-radius:99px;background:#35d07f;color:#06281a;font:inherit;font-weight:800;padding:9px 18px;cursor:pointer}
.tqapp .tq-compose{position:relative;left:auto;right:auto;bottom:auto;width:100%;max-width:none;margin:0;display:block;padding:8px 10px calc(10px + env(safe-area-inset-bottom));background:#09231a;border:0;border-top:1px solid #ffffff14;border-radius:0}
.tqapp .tq-msgs{max-height:none}
.tq-replybar{display:flex;gap:10px;align-items:center;background:#0d2d21;border-radius:14px;padding:8px 12px;margin-bottom:8px;font-size:13.5px;color:#cfe0d2}
.tq-bar{display:flex;gap:7px;align-items:flex-end;width:100%;max-width:100%;direction:ltr}
.tq-input{flex:1 1 auto;min-width:0;width:auto;background:#0d2d21;border:1px solid #ffffff1e;border-radius:24px;color:#fff;font:inherit;font-size:16px;line-height:1.45;padding:13px 17px;resize:none;outline:0;max-height:130px}
.tq-send{width:50px;height:50px;flex:0 0 50px;border-radius:50%;border:0;background:linear-gradient(145deg,#e3c47c,#b98f3e);color:#122a1e;font-size:21px;cursor:pointer;display:grid;place-items:center}
.tq-emoji{display:none;width:100%;height:min(320px,46dvh);max-height:46dvh;overflow-y:auto;overflow-x:hidden;background:#0b2b20;border-radius:20px;padding:10px;margin-bottom:8px;direction:ltr;text-align:left;overscroll-behavior:contain}
.tq-emoji.open{display:block}.tq-emoji h4{margin:10px 4px 4px;color:#a9bfa9;font-size:12px;text-transform:uppercase;letter-spacing:1px;direction:ltr;text-align:left}
.tq-emoji-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(44px,1fr));gap:2px;direction:ltr}
.tq-emoji button{width:100%;height:46px;border:0;background:none;font-size:26px;line-height:1;padding:0;cursor:pointer;border-radius:12px;display:grid;place-items:center}.tq-emoji button:active{background:#ffffff1c}
@media(max-width:430px){.tqapp .tq-compose{padding-left:7px;padding-right:7px}.tq-bar{gap:5px}.tq-bar .tq-icon{width:40px;height:40px;flex-basis:40px}.tq-send{width:46px;height:46px;flex-basis:46px}.tq-input{padding:12px 14px}}
.tq-rec{display:flex;align-items:center;gap:12px;background:#3a1414;border-radius:20px;padding:12px 16px}
.tq-rec .pulse{width:13px;height:13px;border-radius:50%;background:#ff5252;animation:tqp 1s infinite}@keyframes tqp{50%{opacity:.25}}
.tq-sheetwrap{position:fixed;inset:0;z-index:80;background:#000a;backdrop-filter:blur(3px);display:flex;align-items:flex-end;justify-content:center}
.tq-sheet{width:min(560px,100%);max-height:88dvh;overflow:auto;background:#0b2b20;border:1px solid #c9a45c44;border-bottom:0;border-radius:28px 28px 0 0;padding:14px 20px calc(22px + env(safe-area-inset-bottom));box-shadow:0 -18px 50px #000c;animation:tqup .22s}
@keyframes tqup{from{transform:translateY(40px);opacity:.4}}
.tq-grab{width:46px;height:5px;border-radius:99px;background:#ffffff33;margin:0 auto 14px}
.tq-sheet h2{margin:4px 0 12px;color:#f6e7bd;font-size:21px}
.tq-act{display:flex;gap:14px;align-items:center;width:100%;background:none;border:0;color:#f3efe4;font:inherit;font-size:16px;text-align:left;padding:14px 8px;border-radius:16px;cursor:pointer}
.tq-act:active{background:#ffffff12}.tq-act.danger{color:#ff9c9c}
.tq-quick{display:flex;justify-content:space-between;background:#071a14;border-radius:99px;padding:7px 12px;margin-bottom:8px}
.tq-quick button{border:0;background:none;font-size:27px;cursor:pointer;padding:3px}
.tq-member{display:flex;gap:12px;align-items:center;padding:11px 4px}.tq-member .nm{font-weight:700}.tq-member .sub{color:#a9bfa9;font-size:13px}
.tq-hint{color:#8fa58f;font-size:12.5px;margin:2px 4px 6px;line-height:1.5}.tq-user{color:#c9a45c;font-weight:700}.tq-sect{color:#a9bfa9;font-size:12px;font-weight:800;letter-spacing:1px;text-transform:uppercase;margin:16px 12px 4px}.tq-badge{background:#c9a45c;color:#122a1e;font-size:11px;font-weight:800;border-radius:99px;padding:2px 9px}
.tq-empty{text-align:center;color:#a9bfa9;padding:60px 30px;line-height:1.7}.tq-empty .big{font-size:56px}
.tq-call{position:fixed;inset:0;z-index:90;background:radial-gradient(700px 500px at 50% 0%,#1d5c3a,#051612 70%);display:flex;flex-direction:column;align-items:center;padding:calc(26px + env(safe-area-inset-top)) 20px calc(26px + env(safe-area-inset-bottom));color:#f3efe4;text-align:center}
.tq-call h2{color:#f6e7bd;margin:10px 0 2px}.tq-call .st{color:#a9bfa9}
.tq-tiles{display:flex;flex-wrap:wrap;gap:16px;justify-content:center;margin:auto 0}
.tq-tile{background:#ffffff10;border:1px solid #ffffff22;border-radius:24px;padding:20px 16px;width:132px}
.tq-tile .nm{font-weight:700;margin-top:10px;word-break:break-word}.tq-tile .lv{font-size:12px;color:#a9bfa9}
.tq-callbtns{display:flex;gap:18px}.tq-callbtns button{width:64px;height:64px;border-radius:50%;border:0;font-size:25px;background:#ffffff1c;color:#fff;cursor:pointer}
.tq-callbtns button.on{background:#c9a45c;color:#122a1e}.tq-callbtns button.end{background:#d33;color:#fff;transform:rotate(135deg)}
.tq-toast{position:fixed;bottom:110px;left:50%;transform:translateX(-50%);background:#f6e7bd;color:#122a1e;padding:12px 20px;border-radius:99px;font-weight:700;z-index:120;box-shadow:0 12px 34px #000a;max-width:92vw;text-align:center}
@media(min-width:760px){.tqapp{left:50%;right:auto;width:min(760px,100%);transform:translateX(-50%);border-left:1px solid #c9a45c33;border-right:1px solid #c9a45c33}}
/* ===== 2040 glass layer ===== */
.tqapp{background:radial-gradient(900px 520px at 85% -10%,#10b98133,transparent 60%),radial-gradient(760px 480px at -10% 105%,#c9a45c2b,transparent 60%),radial-gradient(560px 380px at 50% 45%,#0ea5e914,transparent 65%),linear-gradient(180deg,#04120d,#071a14 45%,#04100b)}
.tq-top{background:linear-gradient(180deg,#0b2b20cc,#09231ab8);backdrop-filter:blur(18px) saturate(1.4);-webkit-backdrop-filter:blur(18px) saturate(1.4);border-bottom:1px solid #ffffff1f}
.tq-icon{background:#ffffff14;border:1px solid #ffffff1c;backdrop-filter:blur(10px);transition:transform .15s,background .15s}.tq-icon:active{transform:scale(.92);background:#c9a45c33}
.tq-search{background:#ffffff10;border:1px solid #ffffff22;backdrop-filter:blur(14px);box-shadow:inset 0 1px 0 #ffffff14,0 10px 28px #0006}
.tq-row{border:1px solid transparent;transition:background .15s,border-color .15s}.tq-row:active{background:#ffffff12;border-color:#c9a45c44}
.tq-card{background:linear-gradient(160deg,#0e3527e6,#081f16e6);backdrop-filter:blur(20px) saturate(1.3);border:1px solid #c9a45c55;box-shadow:0 30px 80px #000b,inset 0 1px 0 #ffffff1c}
.tq-field{background:#04120db3;border:1px solid #ffffff26}.tq-field:focus{border-color:#e3c47c;box-shadow:0 0 0 3px #c9a45c33}
.tq-btn{box-shadow:0 12px 30px #c9a45c33,inset 0 1px 0 #ffffff66}.tq-btn:active{transform:scale(.985)}
.tq-msgs{background:radial-gradient(640px 320px at 88% -5%,#10b9812e,transparent),radial-gradient(520px 280px at -5% 100%,#c9a45c1f,transparent),transparent}
.tq-b{background:linear-gradient(160deg,#163d2bd9,#0f2f21d9);backdrop-filter:blur(12px);border:1px solid #ffffff1f;border-radius:22px 22px 22px 8px;box-shadow:0 10px 26px #0007,inset 0 1px 0 #ffffff14}
.tq-line.mine .tq-b{background:linear-gradient(150deg,#1f7a4a,#14532d 70%);border-color:#e3c47c55;border-radius:22px 22px 8px 22px;box-shadow:0 12px 30px #0008,0 0 0 1px #c9a45c22,inset 0 1px 0 #ffffff2b}
.tq-day{background:#0d2d21b8;backdrop-filter:blur(10px)}
.tqapp .tq-compose{background:linear-gradient(180deg,#09231ab8,#061a12e0);backdrop-filter:blur(18px) saturate(1.4);-webkit-backdrop-filter:blur(18px) saturate(1.4);border-top:1px solid #ffffff1c}
.tq-input{background:#ffffff10;border:1px solid #ffffff24;backdrop-filter:blur(12px)}.tq-input:focus{border-color:#c9a45c88;box-shadow:0 0 0 3px #c9a45c26}
.tq-send{background:linear-gradient(145deg,#f0d48a,#b98f3e);box-shadow:0 10px 26px #c9a45c44,inset 0 1px 0 #ffffff88;transition:transform .15s}.tq-send:active{transform:scale(.9)}
.tq-fab{border-radius:22px;box-shadow:0 18px 40px #c9a45c44}
.tq-sheet{background:linear-gradient(170deg,#0e3527f2,#081f16f2);backdrop-filter:blur(22px) saturate(1.3);border:1px solid #c9a45c55}
.tq-emoji{background:#0a271cf0;backdrop-filter:blur(18px);border:1px solid #ffffff1c;height:min(360px,52dvh);max-height:52dvh}
.tq-emoji-search{width:100%;background:#ffffff10;border:1px solid #ffffff24;border-radius:99px;color:#fff;font:inherit;padding:11px 16px;outline:0;margin-bottom:6px}
.tq-emoji-cats{display:flex;gap:6px;overflow-x:auto;padding:4px 2px 8px;scrollbar-width:none}.tq-emoji-cats::-webkit-scrollbar{display:none}
.tq-emoji-cats button{flex:0 0 auto;width:auto;height:auto;border:1px solid #ffffff22;background:#ffffff0d;color:#cfe0d2;font-size:13px;font-weight:700;padding:7px 13px;border-radius:99px}
.tq-emoji-cats button.on{background:#c9a45c;color:#122a1e;border-color:#c9a45c}
.tq-ava{box-shadow:0 6px 18px #0007,inset 0 1px 0 #ffffff33}
.tq-ownerlink{display:block;margin:18px auto 0;background:none;border:0;color:#5f7a66;font:inherit;font-size:12px;letter-spacing:2px;text-transform:uppercase;cursor:pointer;padding:8px 14px}
.tq-scrolldown{position:absolute;right:16px;bottom:96px;z-index:7;width:46px;height:46px;border-radius:50%;border:1px solid #c9a45c66;background:#0d2d21ee;color:#f6e7bd;font-size:20px;box-shadow:0 12px 30px #000a;cursor:pointer;display:none}
.tq-scrolldown.show{display:grid;place-items:center}.tq-scrolldown .n{position:absolute;top:-7px;right:-7px;background:#c9a45c;color:#122a1e;font-size:11px;font-weight:900;min-width:20px;height:20px;border-radius:99px;display:grid;place-items:center;padding:0 5px}
.tq-unread-div{display:flex;align-items:center;gap:10px;color:#e3c47c;font-size:12px;font-weight:800;margin:14px 4px 8px}.tq-unread-div:before,.tq-unread-div:after{content:'';flex:1;height:1px;background:#c9a45c66}
.tq-pending{opacity:.65}.tq-failed{color:#ff9c9c;font-weight:800;cursor:pointer}
.tq-sugg{display:flex;gap:7px;flex-wrap:wrap;margin:6px 0}.tq-sugg button{border:1px solid #c9a45c77;background:#c9a45c1c;color:#f6e7bd;border-radius:99px;padding:7px 13px;font:inherit;font-size:13.5px;cursor:pointer}
.tq-tap{cursor:pointer}.tq-prof-bio{color:#d8e6d8;line-height:1.65;white-space:pre-wrap;word-break:break-word}
.tq-chpost{align-self:stretch;max-width:640px;width:100%;margin:0 auto;background:linear-gradient(160deg,#163d2bd9,#0f2f21d9);border:1px solid #ffffff1f;border-radius:22px;padding:13px 15px 10px;box-shadow:0 10px 26px #0007}
.tq-chpost .chname{font-weight:800;color:#f6e7bd;font-size:14px}
.tq-chpost img{width:100%;border-radius:16px;margin:8px 0;display:block}
.tq-chfoot{display:flex;align-items:center;gap:7px;margin-top:9px;flex-wrap:wrap}
.tq-chreact{border:1px solid #c9a45c55;background:#071a14;color:#f3efe4;border-radius:99px;padding:5px 12px;font:inherit;font-size:14px;cursor:pointer}
.tq-chreact.mine{background:#c9a45c;color:#122a1e;font-weight:800}
.tq-chviews{margin-left:auto;color:#8fa58f;font-size:12.5px}
.tq-joinbar{display:flex;gap:10px;padding:12px 14px calc(12px + env(safe-area-inset-bottom));background:#09231a;border-top:1px solid #ffffff14}
.tq-joinbar button{flex:1;border:0;border-radius:16px;padding:15px;font:inherit;font-weight:800;cursor:pointer;background:linear-gradient(145deg,#e3c47c,#b98f3e);color:#122a1e}
.tq-joinbar button.ghost{background:#ffffff12;color:#f3efe4}
.tq-voiceplayer{display:flex;gap:10px;align-items:center;min-width:220px}.tq-voiceplayer audio{width:180px;height:38px}
.tq-toast{display:flex;gap:11px;align-items:center;background:linear-gradient(160deg,#123d2bee,#0a271cf2);backdrop-filter:blur(18px);color:#f3efe4;border:1px solid #c9a45c66;padding:13px 18px 13px 13px;border-radius:22px;font-weight:700;font-size:14.5px;box-shadow:0 18px 44px #000c;opacity:0;transform:translate(-50%,16px);transition:opacity .25s,transform .25s}
.tq-toast{pointer-events:none}.tq-toast.show{opacity:1;transform:translate(-50%,0)}
.tq-toast-ico{flex:0 0 34px;width:34px;height:34px;border-radius:50%;background:linear-gradient(145deg,#e3c47c,#b98f3e);color:#122a1e;display:grid;place-items:center;font-size:16px;font-weight:900}
.tq-pop{text-align:center;padding:6px 4px 2px}.tq-pop-ico{width:72px;height:72px;margin:4px auto 12px;border-radius:50%;display:grid;place-items:center;font-size:34px;background:radial-gradient(circle at 35% 30%,#1d5c3a,#0d2d21);border:1px solid #c9a45c66;box-shadow:0 14px 34px #0008}
.tq-pop-ico.danger{background:radial-gradient(circle at 35% 30%,#6b2323,#331010);border-color:#ff9c9c55}
.tq-pop h2{margin:0 0 8px}.tq-pop p{color:#a9bfa9;line-height:1.7;margin:0 0 14px}
.tq-mgrcard{background:linear-gradient(135deg,#14532d88,#0d2d21);border:1px solid #c9a45c77;box-shadow:0 14px 34px #0007}
.tq-mgrcard{direction:rtl;text-align:right;display:grid;grid-template-columns:56px minmax(0,1fr) auto;gap:12px;align-items:center}
.tq-mgrcard .tq-mgrtitle{display:block;font-weight:800;font-size:16.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tq-mgrcard .tq-mgrsub{display:block;color:#a9bfa9;font-size:13px;margin-top:3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tq-signout{position:relative;z-index:6;pointer-events:auto;flex:0 0 auto;background:#6b232355;border:1px solid #ff9c9c66;color:#ffd7d7;border-radius:99px;padding:9px 14px;font:inherit;font-size:13.5px;font-weight:800;cursor:pointer}
.tq-mgrcta{flex:0 0 auto;background:linear-gradient(145deg,#e3c47c,#b98f3e);color:#122a1e;font-weight:900;font-size:13px;border-radius:99px;padding:9px 15px}

.tq-label{display:block;text-align:left;color:#f6e7bd;font-weight:800;font-size:14px;margin:14px 2px 2px}
.tq-label span{color:#8fa58f;font-weight:600;font-size:12.5px}
.tq-err{color:#ff9c9c;font-size:13px;margin:2px 4px 4px;text-align:left;min-height:0;line-height:1.5}
.tq-err.ok{color:#7ee2a8}
.tq-fieldwrap{position:relative}.tq-fieldwrap .ic{position:absolute;left:15px;top:50%;transform:translateY(-50%);opacity:.75;font-size:16px;pointer-events:none}
.tq-fieldwrap .tq-field{padding-left:44px}
.tq-avpick{position:relative;width:104px;height:104px;margin:6px auto 2px;cursor:pointer;display:block}
.tq-avpick .tq-ava{width:104px;height:104px;font-size:36px}
.tq-avpick .cam{position:absolute;right:0;bottom:0;width:34px;height:34px;border-radius:50%;background:linear-gradient(145deg,#e3c47c,#b98f3e);color:#122a1e;display:grid;place-items:center;font-size:16px;border:3px solid #0b2b20;box-shadow:0 6px 16px #0009}
.tq-toast{top:calc(14px + env(safe-area-inset-top));bottom:auto!important}
.tq-auth{place-items:start center;padding-top:18px}
@media(max-height:640px){.tq-auth{place-items:start center}}
/* v48 compact professional auth/profile — Telegram-calm, small, no crowd */
.tq-auth{place-items:center;padding:24px 18px}
.tq-auth .tq-card{width:min(340px,100%);padding:22px 20px 18px;border-radius:20px}
.tq-auth h1{font-size:19px!important}
.tq-auth .tq-logo{width:52px;height:52px;border-radius:50%;border:1.5px solid #c9a45c88;object-fit:cover;background:#fff}
.tq-auth .tq-sub{color:#8fa58f;font-size:12.5px;margin-top:3px}
.tq-auth .tq-label{font-size:12.5px;margin:12px 2px 0}
.tq-auth .tq-field,.tq-sheet .tq-field{padding:11px 13px;font-size:15px;border-radius:12px}
.tq-auth .tq-fieldwrap .tq-field{padding-left:38px}
.tq-auth .tq-btn,.tq-sheet .tq-btn{padding:12px;font-size:15px;border-radius:12px;margin-top:14px}
.tq-switch{display:block;margin:14px auto 0;background:none;border:0;color:#c9a45c;font:inherit;font-size:13.5px;cursor:pointer;padding:6px}
.tq-backlink{position:absolute;top:14px;left:14px}
.tq-avpick{width:76px;height:76px}.tq-avpick .tq-ava{width:76px;height:76px;font-size:27px}
.tq-avpick .cam{width:27px;height:27px;font-size:13px}
.tq-sheet h2{font-size:17px}
.tq-rolebox{border:1px solid #c9a45c55;border-radius:14px;padding:12px 14px;margin-top:14px;background:#c9a45c10;font-size:13.5px;line-height:1.7;color:#d8e6d8}
`;document.head.appendChild(st);}
function shell(html){injectCss();$('reader').innerHTML=`<div class="tqapp" dir="ltr" lang="en">${html}</div>`;}
let chatOpenFlag=false;
function closeChatDom(){chatOpenFlag=false;clearInterval(pollT);clearInterval(listT);clearInterval(heartT);clearInterval(dmPollT);clearInterval(chPollT);chOpenFlag=false;cur=null;document.title='دارالحفاظ تفهیم القرآن';
 if(window.tqNavTop&&tqNavTop()&&tqNavTop().name==='reader')tqNavClose('reader');
 document.getElementById('reader').innerHTML='';if(window.render)render();}
function closeChat(){if(!(window.tqNavBack&&tqNavBack('chat')))closeChatDom();}
function offlineView(){clearInterval(pollT);clearInterval(listT);clearInterval(heartT);
 shell(`<div class="tq-auth"><div class="tq-card" style="text-align:center">
 <button class="tq-icon" onclick="tqClose()" aria-label="Back" style="float:left">←</button>
 <div style="font-size:46px">📴</div><h1>No internet</h1>
 <p>Chat needs an internet connection. Your lessons still work offline — today, past days, Aqeedah and the exam.</p>
 <button class="tq-btn" onclick="openChat()">Try again</button>
 <button class="tq-btn ghost" onclick="tqClose()">Back to lessons 📚</button></div></div>`);}
let chatOpening=false;
window.openChat=async function(){if(chatOpening)return;chatOpening=true;injectCss();
 if(window.tqCheckVersion){try{await tqCheckVersion(true);}catch(e){}}
 if(!chatOpenFlag){chatOpenFlag=true;if(window.tqNavPush)tqNavPush('chat',closeChatDom);}
 try{
 if(!navigator.onLine)return offlineView();
 // Instant: cached list paints now, one 'home' trip refreshes behind it.
 if(token&&readCacheHome()){renderList();startHeart();
  try{await loadHome();renderList();startListPoll();tqMaybeChannelLink();return;}
  catch(e){if(e.status===401){token='';me=null;groups=[];directs=[];ownerInfo=null;channel=null;cur=null;msgs=[];localStorage.removeItem('tq-token');localStorage.removeItem('tq-home');authView();}return;}}
 shell('<div class="tq-empty"><div class="big">💬</div>Opening chats…</div>');
 if(token){try{await loadHome();startHeart();renderList();startListPoll();tqMaybeChannelLink();return;}
  catch(e){if(e.status===401){token='';localStorage.removeItem('tq-token');}
   else return offlineView();}}
 authView();
 }catch(e){offlineView();}finally{chatOpening=false;}};
if(window.__tqChatPending){window.__tqChatPending=false;setTimeout(()=>window.openChat(),0);}
window.tqMaybeChannelLink=()=>{const u=new URLSearchParams(location.search);
 if(u.get('channel')!==null||u.get('post'))setTimeout(()=>{if(me)tqChannelOpen(+u.get('post')||null);},450);};
function startHeart(){clearInterval(heartT);const beat=()=>api('heartbeat').catch(()=>{});beat();heartT=setInterval(beat,20000);}
let authMode='register';
function authView(){clearInterval(pollT);clearInterval(listT);clearInterval(heartT);clearInterval(dmPollT);clearInterval(chPollT);
 const reg=authMode==='register';
 shell(`<div class="tq-auth"><div class="tq-card">
 <button class="tq-icon tq-backlink" onclick="tqClose()" aria-label="Back">←</button>
 <div style="text-align:center"><img class="tq-logo" src="assets/logo.png" alt="">
 <h1 style="margin:8px 0 0">دارالحفاظ تفهیم القرآن</h1>
 <div class="tq-sub">${reg?'حساب تازه بسازید · Create account':'خوش آمدید · Sign in'}</div></div>
 ${reg?`
 <label class="tq-label" for="cName">نام شما <span>· Your name</span></label>
 <div class="tq-fieldwrap"><span class="ic">👤</span><input class="tq-field" id="cName" placeholder="مثال: گل" autocomplete="off" dir="auto" onfocus="tqFieldFocus(this)"></div>
 <div class="tq-err" id="cNameErr"></div>
 <label class="tq-label" for="cUser">نام کاربری <span>· @username — مردم شما را با این پیدا می‌کنند</span></label>
 <div class="tq-fieldwrap"><span class="ic">@</span><input class="tq-field" id="cUser" placeholder="flower123" autocomplete="off" autocapitalize="none" spellcheck="false" dir="ltr" oninput="tqCheckUser(this.value)" onfocus="tqFieldFocus(this)"></div>
 <div class="tq-hint">مثال: <b dir="ltr">@flower123</b> — فقط حرف انگلیسی، عدد و _ (ایمیل نیست)</div>
 <div class="tq-sugg" id="cUserSugg"></div><div class="tq-err" id="cUserHint"></div>`
 :`
 <label class="tq-label" for="cIdent">نام کاربری <span>· @username</span></label>
 <div class="tq-fieldwrap"><span class="ic">@</span><input class="tq-field" id="cIdent" placeholder="flower123" autocomplete="username" autocapitalize="none" spellcheck="false" dir="ltr" onfocus="tqFieldFocus(this)"></div>
 <div class="tq-err" id="cIdentErr"></div>`}
 <label class="tq-label" for="cPass">رمز عبور <span>· Password — حداقل ۸ حرف</span></label>
 <div class="tq-fieldwrap"><span class="ic">🔒</span><input class="tq-field" id="cPass" type="password" placeholder="••••••••" autocomplete="${reg?'new-password':'current-password'}" dir="ltr" onfocus="tqFieldFocus(this)"></div>
 <div class="tq-err" id="cPassErr"></div>
 <button class="tq-btn" id="cGo" onclick="tqAuth()">${reg?'ساختن حساب من ✓':'ورود ✓'}</button>
 <button class="tq-switch" onclick="tqAuthMode('${reg?'login':'register'}')">${reg?'حساب دارید؟ ورود · Sign in':'حساب ندارید؟ حساب تازه · Create account'}</button>
 </div></div>`);}
window.tqFieldFocus=el=>{setTimeout(()=>{try{el.scrollIntoView({block:'center',behavior:'smooth'});}catch(e){}},250);};
function tqInlineErr(id,msg,ok){const e=$(id);if(e){e.textContent=msg||'';e.className='tq-err'+(ok?' ok':'');}}
window.tqClose=closeChat;
window.tqAuthMode=m=>{authMode=m;authView();};
let checkT=null;
window.tqCheckUser=v=>{clearTimeout(checkT);const h=$('cUserHint');if(!h)return;
 const raw=String(v||'').trim();
 const sg=$('cUserSugg');
 if(raw.includes('@')&&raw.indexOf('@')>0){ // email typed in username field
  const local=raw.split('@')[0].toLowerCase().replace(/[^a-z0-9_]/g,'_').replace(/^[^a-z]+/,'').slice(0,20);
  tqInlineErr('cUserHint','این ایمیل است — نام کاربری ایمیل نیست. این را بگیرید:');
  if(sg&&local.length>=3)sg.innerHTML=`<button type="button" onclick="document.getElementById('cUser').value='${local}';tqCheckUser('${local}')">@${local} ✓ استفاده کن</button>`;
  return;}
 const u=raw.replace(/^@/,'').toLowerCase();
 if(!u){tqInlineErr('cUserHint','');if(sg)sg.innerHTML='';return;}
 if(u.length<3){tqInlineErr('cUserHint','حداقل ۳ حرف، با حرف انگلیسی شروع شود. مثال: @flower123');return;}
 if(!/^[a-z][a-z0-9_]{2,19}$/.test(u)){tqInlineErr('cUserHint','فقط حرف انگلیسی، عدد و _ — مثال: @flower123');return;}
 tqInlineErr('cUserHint','در حال بررسی @'+u+'…',true);
 checkT=setTimeout(async()=>{try{const j=await api('check_username',{username:u});
  tqInlineErr('cUserHint',j.ok?'✓ @'+u+' آزاد است — مال شما می‌شود':({'username-exists':'✕ @'+u+' گرفته شده — یکی دیگر انتخاب کنید','username-reserved':'✕ این نام کاربری برای مدرسه است','bad-username':'✕ فقط حرف انگلیسی، عدد و _'}[j.reason]||'✕ آزاد نیست'),j.ok);
  if(sg)sg.innerHTML=(j.suggestions||[]).map(x=>`<button type="button" onclick="document.getElementById('cUser').value='${x}';tqCheckUser('${x}')">@${x}</button>`).join('');
 }catch(e){tqInlineErr('cUserHint','');}},400);};
function shrinkImage(file,maxPx,quality){return new Promise((res,rej)=>{const img=new Image(),url=URL.createObjectURL(file);
 img.onload=()=>{const s=Math.min(1,maxPx/Math.max(img.width,img.height));const c=document.createElement('canvas');
  c.width=Math.round(img.width*s);c.height=Math.round(img.height*s);c.getContext('2d').drawImage(img,0,0,c.width,c.height);
  URL.revokeObjectURL(url);res(c.toDataURL('image/jpeg',quality));};
 img.onerror=rej;img.src=url;});}
async function shrinkAvatar(file){for(const q of [.82,.68,.52,.38]){const d=await shrinkImage(file,256,q);
  if(d.length*3/4<=60000||q===.38)return d;} }
function fileData(f,max){return new Promise((res,rej)=>{if(!f)return res('');if(f.size>max)return rej(new Error('big'));
 const r=new FileReader();r.onload=()=>res(r.result);r.onerror=rej;r.readAsDataURL(f);});}
window.tqAuth=async function(){const btn=$('cGo');const reg=authMode==='register';
 // inline validation first — errors under the field, never a covering popup
 if(reg){
  if(!$('cName').value.trim()){tqInlineErr('cNameErr','نام خود را بنویسید');$('cName').focus();return;}tqInlineErr('cNameErr','');
  const rawU=$('cUser').value.trim();
  if(rawU.includes('@')&&rawU.indexOf('@')>0){tqCheckUser(rawU);$('cUser').focus();return;}
  const u=rawU.replace(/^@/,'').toLowerCase();
  if(!/^[a-z][a-z0-9_]{2,19}$/.test(u)){tqInlineErr('cUserHint','فقط حرف انگلیسی، عدد و _ — مثال: @flower123');$('cUser').focus();return;}
 }else{
  if(!$('cIdent').value.trim()){tqInlineErr('cIdentErr','نام کاربری خود را بنویسید — مثال: @flower123');$('cIdent').focus();return;}tqInlineErr('cIdentErr','');
 }
 if($('cPass').value.length<8){tqInlineErr('cPassErr','رمز عبور حداقل ۸ حرف باشد');$('cPass').focus();return;}tqInlineErr('cPassErr','');
 btn.disabled=true;btn.textContent='لطفاً صبر کنید…';
 try{
  const j=await api(authMode,reg?{name:$('cName').value,username:$('cUser').value,password:$('cPass').value}:{identifier:$('cIdent').value,password:$('cPass').value});
  token=j.token;me=j.user;localStorage.setItem('tq-token',token);dispatchEvent(new Event('tq-auth'));startHeart();toast('خوش آمدید، '+me.name+' 🌙');groupList();
  const inv=new URLSearchParams(location.search).get('join');if(inv)setTimeout(()=>joinSheet(inv),350);}
 catch(e){btn.disabled=false;btn.textContent=reg?'ساختن حساب من ✓':'ورود ✓';
  const m=e.message;
  if(m==='username-exists'||m==='username-reserved'||m==='bad-username'){tqInlineErr('cUserHint',m==='username-exists'?'✕ این نام کاربری گرفته شده — یکی دیگر انتخاب کنید':m==='username-reserved'?'✕ این نام کاربری برای مدرسه است':'✕ فقط حرف انگلیسی، عدد و _ — مثال: @flower123');
   const sg=$('cUserSugg');const sug=(e.j&&e.j.suggestions)||[];if(sg&&sug.length)sg.innerHTML=sug.map(x=>`<button type="button" onclick="document.getElementById('cUser').value='${x}';tqCheckUser('${x}')">@${x}</button>`).join('');
   $('cUser').focus();}
  else if(m==='bad-pass'){tqInlineErr('cPassErr','رمز عبور حداقل ۸ حرف باشد');$('cPass').focus();}
  else if(m==='wrong'){tqInlineErr('cPassErr','نام کاربری یا رمز عبور اشتباه است');$('cPass').focus();}
  else if(m==='name'){tqInlineErr('cNameErr','نام خود را بنویسید');$('cName').focus();}
  else if(m==='slow')tqInlineErr('cPassErr','کوشش زیاد شد — کمی صبر کنید');
  else tqInlineErr('cPassErr','انترنت نیست یا سرور مشکل دارد — دوباره کوشش کنید');}};
function emojiRecent(){try{return JSON.parse(localStorage.getItem('tq-emoji-recent')||'[]');}catch(e){return [];}}
function emojiPanelHtml(){return `<div class="tq-emoji" id="tqEmoji" dir="ltr">
 <input class="tq-emoji-search" id="tqEmojiSearch" placeholder="Search emoji — smile, heart, dua…" oninput="tqEmojiSearch(this.value)" autocomplete="off">
 <div class="tq-emoji-cats" id="tqEmojiCats">${EMOJI_CATS.map((c,i)=>`<button type="button" class="${i===1?'on':''}" onclick="tqEmojiCat('${c}',this)">${c==='Recent'?'🕘 Recent':c}</button>`).join('')}</div>
 <div id="tqEmojiBody"></div></div>`;}
function emojiGrid(list){return list.length?`<div class="tq-emoji-grid" dir="ltr">${list.map(e=>`<button type="button" title="${esc(e[1])}" onclick="tqEmojiPick('${e[0]}')">${e[0]}</button>`).join('')}</div>`:'<p style="color:#a9bfa9;padding:14px">No emoji found.</p>';}
window.tqEmojiCat=(cat,btn)=>{document.querySelectorAll('#tqEmojiCats button').forEach(b=>b.classList.toggle('on',b===btn));
 const body=$('tqEmojiBody');if(!body)return;
 if(cat==='Recent'){const r=emojiRecent();body.innerHTML=r.length?emojiGrid(r.map(e=>[e,'recent'])):'<p style="color:#a9bfa9;padding:14px">Your recent emoji will appear here.</p>';return;}
 body.innerHTML=emojiGrid(EMOJI_DATA.filter(e=>e[2]===cat));};
window.tqEmojiSearch=q=>{q=String(q||'').trim().toLowerCase();const body=$('tqEmojiBody');if(!body)return;
 if(!q){const on=document.querySelector('#tqEmojiCats button.on');if(on)on.click();return;}
 body.innerHTML=emojiGrid(EMOJI_DATA.filter(e=>e[1].includes(q)).slice(0,120));};
function emojiInit(){const b=$('tqEmojiBody');if(b&&!b.innerHTML)b.innerHTML=emojiGrid(EMOJI_DATA.filter(e=>e[2]==='Smileys'));}
function cacheHome(){try{const strip=o=>JSON.parse(JSON.stringify(o,(k,v)=>(k==='avatar'||k==='photo')&&typeof v==='string'&&v.length>300?null:v));
 localStorage.setItem('tq-home',JSON.stringify(strip({me,groups,ownerInfo,directs,channel})));}catch(e){}}
function readCacheHome(){try{const c=JSON.parse(localStorage.getItem('tq-home')||'null');
 if(c&&c.me){me=c.me;groups=c.groups||[];ownerInfo=c.ownerInfo||null;directs=c.directs||[];channel=c.channel||null;return true;}}catch(e){}return false;}
async function loadHome(){const j=await api('home');homeError=false;me=j.user;groups=j.groups||[];ownerInfo=j.owner;directs=j.directs||[];channel=j.channel||null;cacheHome();return j;}
async function groupList(keep){if(window.tqNavClose)tqNavClose('thread');
 clearInterval(pollT);clearInterval(dmPollT);clearInterval(chPollT);chOpenFlag=false;cur=null;dmThreadId=null;
 try{await loadHome();}catch(e){homeError=true;if(!keep)toast('Chats could not load');}
 renderList();startListPoll();}

function channelRowHtml(){
 const ch=channel||{name:'دارالحفاظ تفهیم القرآن',handle:'tafhimul_quran',subscribers:0,joined:false,can_post:false,last_body:'',unread:0};
 const state=ch.can_post?'You can post 📣':ch.joined?'Joined ✓':'Tap to join';
 return `<div class="tq-sect">Channel</div><button class="tq-row" onclick="tqChannelOpen()" style="background:linear-gradient(135deg,#3a2c0d66,#0d2d21);border:1px solid #c9a45c66">
  <span class="tq-avw" style="--s:54px"><span class="tq-ava tq-ini" style="background:linear-gradient(135deg,#c9a45c,#8a6d2f)">📣</span></span>
  <span class="tq-grow"><span class="nm">📣 ${esc(ch.name)} <span class="tq-badge">@${esc(ch.handle||'tafhimul_quran')}</span></span>
  <span class="pv" style="display:block" dir="auto">${esc(String(ch.last_body||'').slice(0,80))||'Announcements and short lessons'}</span>
  <span class="pv" style="display:block">${ch.subscribers||0} subscribers · ${state}${ch.muted?' · muted 🔕':''}</span></span>
  <span style="text-align:right"><span class="tm">${ch.last_at?clock(ch.last_at):''}</span>
  ${+ch.unread?`<span class="tq-unread">${ch.unread}</span>`:''}</span></button>`;}
function renderList(){
 const totalUnread=groups.reduce((a,g)=>a+(+g.unread||0),0)+directs.reduce((a,t)=>a+(+t.unread||0),0)+(+((ownerInfo||{}).unread)||0)+((channel&&!channel.muted)?+channel.unread||0:0);
 document.title=(totalUnread?'('+totalUnread+') ':'')+'Tafhimul Quran Chat';
 const q=searchQ.toLowerCase(),shown=groups.filter(g=>!q||g.name.toLowerCase().includes(q)||preview(g).toLowerCase().includes(q));
 shell(`<div class="tq-top"><button class="tq-icon" onclick="tqClose()" aria-label="Back">←</button>
 <div class="tq-grow"><h1>Chats</h1><div class="sub">${esc(me.name)}${me.username?' · <span class="tq-user">@'+esc(me.username)+'</span>':' · set your @username in profile 👤'} · online</div></div>
 <button class="tq-icon" onclick="tqNotify()" aria-label="Notifications">${Notification&&Notification.permission==='granted'?'🔔':'🔕'}</button>
 <button class="tq-icon" onclick="tqProfile()" aria-label="Profile">${me.avatar?`<img class="tq-ava" style="--s:34px" src="${me.avatar}">`:'👤'}</button>
 <button class="tq-signout" onclick="tqLogout()" aria-label="Sign out">خروج</button></div>
 <div class="tq-search">🔍<input id="tqSearch" placeholder="Search @username or chats — try @tafhimulquran" value="${esc(searchQ)}" oninput="tqSearchChats(this.value)" autocapitalize="none" spellcheck="false"></div>
 <div class="tq-list">${people.length?`<div class="tq-sect">People</div>`+people.map(u=>`<button class="tq-row" onclick="tqPersonById(${u.id})">
  ${avatar(u.name,u.avatar,54,isOnline(u))}
  <span class="tq-grow"><span class="nm">${esc(u.name)} ${u.is_owner?'<span class="tq-badge">مدیر مدرسه 🕌</span>':''}</span>
  <span class="pv" style="display:block"><span class="tq-user">@${esc(u.username||'')}</span>${u.bio?' · '+esc(u.bio):''} · ${lastSeen(u)}</span></span>
  ${u.is_owner?'<span class="tq-badge">Message privately</span>':''}</button>`).join(''):''}
 ${ownerInfo?`<div class="tq-sect">مدیر مدرسه</div><button class="tq-row tq-mgrcard" dir="rtl" onclick="tqAskOwner()">
  <span class="tq-avw" style="--s:56px"><span class="tq-ava tq-ini" style="background:linear-gradient(135deg,#c9a45c,#8a6d2f)">🕌</span>${ownerInfo.owner&&isOnline(ownerInfo.owner)?'<i class="tq-dot"></i>':''}</span>
  <span class="tq-grow"><span class="tq-mgrtitle">${ownerInfo.is_owner?'📥 صندوق مدیر مدرسه':'پیام به مدیر مدرسه'}</span>
  <span class="tq-mgrsub">مدیر مدرسه · عزت الله متواضع</span></span>
  ${+ownerInfo.unread?`<span class="tq-unread">${ownerInfo.unread}</span>`:ownerInfo.is_owner?'':'<span class="tq-mgrcta">پیام بفرستید</span>'}</button>`:''}
 ${homeError?`<div class="tq-empty" style="padding:14px"><b>⚠️ Chats could not load</b><br>Check internet, then tap retry.<br><button class="tq-btn" onclick="groupList()">Retry</button></div>`:''}
 ${channelRowHtml()}
 ${directs.filter(t=>!q||(t.other&&t.other.name.toLowerCase().includes(q))||String(t.last_body||'').toLowerCase().includes(q)).length?`<div class="tq-sect">Private chats</div>`+directs.filter(t=>!q||(t.other&&t.other.name.toLowerCase().includes(q))||String(t.last_body||'').toLowerCase().includes(q)).map(t=>`<button class="tq-row" onclick="tqP2pOpen(${t.id})">
  <span class="tq-tap" onclick="event.stopPropagation();tqPersonById(${t.other?t.other.id:0})">${avatar(t.other?t.other.name:'?',t.other&&t.other.avatar,54,t.other&&isOnline(t.other))}</span>
  <span class="tq-grow"><span class="nm">${esc(t.other?t.other.name:'Person')} ${t.other&&t.other.username?'<span class="tq-user">@'+esc(t.other.username)+'</span>':''}</span>
  <span class="pv ${+t.unread?'tq-unread-pv':''}" style="display:block" dir="auto">${+t.last_sender===+me.id?'You: ':''}${esc(t.last_kind&&t.last_kind!=='text'?({photo:'📷 Photo',voice:'🎤 Voice message',video:'🎬 Video',file:'📎 File'}[t.last_kind]||t.last_kind):String(t.last_body||'').slice(0,80))}</span></span>
  <span style="text-align:right"><span class="tm">${t.last_at?clock(t.last_at):''}</span>
  ${+t.unread?`<span class="tq-unread">${t.unread}</span>`:''}</span></button>`).join(''):''}
 ${shown.length?'<div class="tq-sect">Groups</div>':''}
 ${shown.map(g=>`<button class="tq-row" onclick="tqOpen(${g.id})">
  ${avatar(g.name,g.photo,54,(+g.online_count)>1)}
  <span class="tq-grow"><span class="nm">${esc(g.name)} ${g.active_call_id?'📞':''}</span>
  <span class="pv" style="display:block">${esc(preview(g))}</span></span>
  <span style="text-align:right"><span class="tm">${g.last_at?clock(g.last_at):''}</span>
  ${+g.unread?`<span class="tq-unread">${g.unread}</span>`:''}</span></button>`).join('')
  ||(directs.length?'':`<div class="tq-empty"><div class="big">🌙</div><b>No chats yet</b><br>Search a @username above, create a group, or join with an invite code.<br>Tap the gold ＋ button.</div>`)}</div>
 <button class="tq-fab" onclick="tqNewSheet()" aria-label="New group">＋</button>`);
 const si=$('tqSearch');if(si&&document.activeElement!==si&&searchQ){si.focus();si.setSelectionRange(si.value.length,si.value.length);}
}
function startListPoll(){clearInterval(listT);listT=setInterval(async()=>{if(cur||document.hidden)return;
  const before=groups.reduce((a,g)=>a+(+g.unread||0),0)+directs.reduce((a,t)=>a+(+t.unread||0),0)+(+((ownerInfo||{}).unread)||0);
  const sig0=JSON.stringify([groups.map(g=>[g.id,g.last_at,g.unread]),directs.map(t=>[t.id,t.last_at,t.unread]),ownerInfo&&ownerInfo.unread,ownerInfo&&ownerInfo.is_owner,ownerInfo&&ownerInfo.claimed,channel&&channel.last_post_id,channel&&channel.unread,channel&&channel.subscribers]);
  try{await loadHome();
   const after=groups.reduce((a,g)=>a+(+g.unread||0),0)+directs.reduce((a,t)=>a+(+t.unread||0),0)+(+((ownerInfo||{}).unread)||0);
   const sig1=JSON.stringify([groups.map(g=>[g.id,g.last_at,g.unread]),directs.map(t=>[t.id,t.last_at,t.unread]),ownerInfo&&ownerInfo.unread,ownerInfo&&ownerInfo.is_owner,ownerInfo&&ownerInfo.claimed,channel&&channel.last_post_id,channel&&channel.unread,channel&&channel.subscribers]);
   if(after>before)notify('New message in Tafhimul Quran Chat','Open Chat to read it privately');
   if(sig1!==sig0&&!document.querySelector('.tq-sheetwrap')&&document.activeElement?.id!=='tqSearch')renderList();
  }catch(e){}},9000);}
window.tqSearchChats=v=>{searchQ=v;clearTimeout(peopleT);
 const q=v.trim().replace(/^@/,'');
 if(q.length>=2){peopleT=setTimeout(async()=>{try{people=(await api('search_users',{q})).users||[];}catch(e){people=[];}renderList();},350);}
 else people=[];
 renderList();};
window.tqPerson=(id,isOwner)=>{if(isOwner)return tqAskOwner();
 const u=people.find(x=>x.id==id);if(!u)return;
 sheet(`<div style="text-align:center">${avatar(u.name,u.avatar,92,isOnline(u))}
 <h2 style="margin:10px 0 0">${esc(u.name)}</h2>
 <div class="tq-user">@${esc(u.username||'')}</div>
 <p style="color:#a9bfa9">${esc(u.bio||'')}<br>${lastSeen(u)}</p>
 <p class="tq-hint">🔒 Email and phone are private and never shown.</p></div>
 ${+u.id===+me.id?'':`<button class="tq-btn" onclick="tqP2pStart(${u.id})">💬 Message privately</button>`}
 <button class="tq-btn ghost" onclick="tqSheetClose()">Close</button>`);};
function profileSheet(u,common){if(!u)return;const own=+u.id===+me.id;
 sheet(`<div style="text-align:center">${avatar(u.name,u.avatar,104,isOnline(u))}
 <h2 style="margin:12px 0 0">${esc(u.name)} ${u.is_owner?'<span class="tq-badge">مدیر مدرسه · عزت الله متواضع 🕌</span>':''}${u.role==='admin'?'<span class="tq-badge">admin ⭐</span>':''}${u.role==='owner'?'<span class="tq-badge">👑 مدیر گروه</span>':''}</h2>
 ${u.username?`<div class="tq-user" style="font-size:16px">@${esc(u.username)}</div>`:''}
 <div style="color:#a9bfa9;font-size:13.5px;margin-top:4px">${lastSeen(u)}${u.created_at?' · joined '+new Date(u.created_at).toLocaleDateString([],{month:'long',year:'numeric'}):''}</div>
 ${u.bio?`<p class="tq-prof-bio">${esc(u.bio)}</p>`:'<p style="color:#8fa58f">No bio yet.</p>'}
 <p class="tq-hint">🔒 Email and phone are private and never shown.</p></div>
 ${common&&common.length?`<div class="tq-sect">Groups together</div>`+common.map(g=>`<button class="tq-act" onclick="tqSheetClose();tqOpen(${g.id})">👥 ${esc(g.name)}</button>`).join(''):''}
 ${own?'<button class="tq-btn" onclick="tqProfile()">✏️ Edit my profile</button>'
   :u.is_owner?'<button class="tq-btn" onclick="tqSheetClose();tqAskOwner()">🕌 پیام به مدیر مدرسه</button>'
   :`<button class="tq-btn" onclick="tqP2pStart(${u.id})">💬 Message privately</button>`}
 <button class="tq-btn ghost" onclick="tqSheetClose()">Close</button>`);}
window.tqPersonById=async id=>{let u=[me,...people,...members,...directs.map(t=>t.other),dmOther].find(x=>x&&+x.id===+id);
 if(u)profileSheet(u);else sheet('<p style="color:#a9bfa9;padding:20px">Loading profile…</p>');
 try{const j=await api('get_profile',{user_id:id});profileSheet(j.user,j.common_groups);}catch(e){if(!u)toast('Profile could not load');}};
window.tqNotify=async()=>{if(!('Notification' in window))return toast('Notifications are not supported on this phone');
 const p=await Notification.requestPermission();toast(p==='granted'?'Notifications on while the app is open 🔔':'Notifications are off');groupList(true);};
function notify(title,body){if(document.visibilityState==='visible'&&cur)return;
 if('Notification' in window&&Notification.permission==='granted'){try{new Notification(title,{body,icon:'assets/icon-192.png'});}catch(e){}}
 toast(title);}
function sheet(html){const replacing=!!$('tqSheet');closeSheetDom();if(!replacing&&window.tqNavPush)tqNavPush('sheet',closeSheetDom);const d=document.createElement('div');d.className='tq-sheetwrap';d.id='tqSheet';
 d.innerHTML=`<div class="tq-sheet"><div class="tq-grab"></div>${html}</div>`;
 d.onclick=e=>{if(e.target===d)closeSheet();};document.body.appendChild(d);}
function closeSheetDom(){$('tqSheet')?.remove();}
function closeSheet(){if(window.tqNavClose&&tqNavClose('sheet')){closeSheetDom();return;}closeSheetDom();}
window.tqSheetClose=closeSheet;
window.tqNewSheet=()=>sheet(`<h2>New group</h2>
 <input class="tq-field" id="gName" placeholder="Group name">
 <input class="tq-field" id="gDesc" placeholder="Description (optional)">
 <button class="tq-btn" onclick="tqCreate()">Create group</button>
 <h2 style="margin-top:26px">Join a group</h2>
 <input class="tq-field" id="gInvite" placeholder="Invite code">
 <button class="tq-btn ghost" onclick="tqJoinPreview()">Check invite code</button>`);
async function joinSheet(code){sheet(`<h2>Join group</h2><p style="color:#a9bfa9">Checking invite…</p>`);
 try{const j=await api('join_preview',{invite:code});const g=j.group;
  sheet(`<div style="text-align:center">${avatar(g.name,g.photo,92)}<h2>${esc(g.name)}</h2>
  <p style="color:#a9bfa9;margin:0">${esc(g.description||'Group chat')}</p>
  <p style="color:#a9bfa9">👥 ${g.members} member${g.members===1?'':'s'}</p></div>
  <input type="hidden" id="gInvite" value="${esc(code)}">
  ${g.already?`<button class="tq-btn" onclick="tqSheetClose();tqOpen(${g.id})">Open group — you are already a member ✓</button>`
  :`<button class="tq-btn" onclick="tqJoin()">Join group 🌙</button>`}
  <button class="tq-btn ghost" onclick="tqSheetClose()">Not now</button>`);}
 catch(e){sheet(`<h2>Join group</h2><p style="color:#ff9c9c">This invite link is not correct, or the code was changed.</p>
  <input class="tq-field" id="gInvite" value="${esc(code)}" placeholder="Invite code">
  <button class="tq-btn" onclick="tqJoinPreview()">Check code</button>`);}}
window.tqJoinPreview=()=>joinSheet($('gInvite').value.trim());
window.tqCreate=async()=>{try{const g=(await api('create_group',{name:$('gName').value})).group;
 if($('gDesc').value)await api('group_update',{group_id:g.id,name:g.name,description:$('gDesc').value}).catch(()=>{});
 closeSheet();groups=(await api('list_groups')).groups;toast('Group created 🎉');tqOpen(g.id);}
 catch(e){toast(e.message==='name'?'Write a group name':'Group could not be created');}};
window.tqJoin=async()=>{try{const j=await api('join',{invite:$('gInvite').value});const g=j.group;closeSheet();
 groups=(await api('list_groups')).groups;toast(j.joined===false?'You are already in '+g.name:'Welcome to '+g.name+' 🌙');tqOpen(g.id);}
 catch(e){toast(e.message==='invite'?'Invite code is not correct':'Could not join — try again');}};
window.tqProfile=()=>sheet(`<h2 style="text-align:center">پروفایل من · My profile</h2><label class="tq-avpick" for="pAvatar" title="Change photo"><span id="pAvPreview">${avatar(me.name,me.avatar,76,true)}</span><span class="cam">📷</span></label>
 <div class="tq-hint" style="text-align:center">عکس پروفایل · Profile photo — برای بدل کردن بزنید</div>
 <input id="pAvatar" type="file" accept="image/*" hidden onchange="tqAvatarPreview(this)">
 
 <label class="tq-label" for="pName">نام شما <span>· Your name</span></label>
 <input class="tq-field" id="pName" value="${esc(me.name)}" placeholder="Your name">
 <input class="tq-field" id="pUser" value="${esc(me.username||'')}" placeholder="@username — people find you by this" autocapitalize="none" spellcheck="false" oninput="tqCheckUser(this.value)" ${ownerInfo&&ownerInfo.is_owner?'disabled':''}>
 <div class="tq-sugg" id="cUserSugg"></div><div class="tq-hint" id="cUserHint"></div>
 <div class="tq-hint">${ownerInfo&&ownerInfo.is_owner?'نام کاربری مدیر مدرسه ثابت است: @tafhimulquran 🕌':'English letters, numbers and _ · 3–20 characters'}</div>
 <textarea class="tq-field" id="pBio" maxlength="160" rows="2" placeholder="Bio — a few words about you" oninput="document.getElementById('pBioN').textContent=this.value.length+'/160'">${esc(me.bio||'')}</textarea>
 <div class="tq-hint" id="pBioN">${(me.bio||'').length}/160</div>
 <input class="tq-field" id="pEmail" type="email" value="${esc(me.email||'')}" placeholder="Email (optional, private — never shown)">
 <div class="tq-hint">🔒 Only you see your email. It is never shown to other people.</div>
 <button class="tq-btn" onclick="tqSaveProfile(event)">ذخیره · Save</button>
 <div class="tq-rolebox" id="tqRoleBox">${ownerInfo&&ownerInfo.is_owner?'🕌 شما <b>مدیر مدرسه</b> هستید':ownerInfo&&ownerInfo.is_admin?'⭐ شما <b>ادمین</b> هستید':'<b>من مدیر مدرسه هستم</b><br>اولین نفر با کد مدیر، مدیر مدرسه می‌شود. دومین نفر با همان کد ادمین می‌شود. بعد از آن کد کار نمی‌کند.<input class="tq-field" id="mgrCode" placeholder="کد مدیر" autocomplete="off" autocapitalize="characters" spellcheck="false" style="margin-top:8px"><button class="tq-btn" onclick="tqManagerClaim()">ثبت نقش من</button>'}</div>
 ${ownerInfo&&ownerInfo.is_owner?'<div class="tq-rolebox"><b>ادمین‌ها</b><br>نام کاربری را بنویسید تا ادمین شود یا ادمین برداشته شود.<input class="tq-field" id="admUser" placeholder="@username" autocapitalize="none" spellcheck="false" style="margin-top:8px"><div style="display:flex;gap:8px"><button class="tq-btn" onclick="tqAdminRole(true)">ادمین کن ⭐</button><button class="tq-btn ghost" onclick="tqAdminRole(false)">بردار</button></div></div>':''}
 <div id="tqStatsSlot"></div>
 <p class="tq-hint">🔔 Notifications work while the app is open. Closed-app push is the next stage — not promised yet.</p><button class="tq-btn danger" onclick="tqLogout()">خروج از حساب · Sign out</button>
 <button class="tq-ownerlink" onclick="tqOwnerSheet()">مدیر مدرسه</button>`),tqStatsInProfile();
window.tqStatsInProfile=async()=>{try{const _h={Authorization:'Bearer '+token};const _u=localStorage.getItem('tq-stats-token');if(_u)_h['x-tq-stats-token']=_u;const r=await fetch('api/stats?probe=1',{headers:_h});
if(!r.ok)return;const d=await r.json();const slot=$('tqStatsSlot');if(!slot||!d.is_zain)return;
slot.innerHTML='<button class="tq-btn" onclick="tqSheetClose();openStats();document.getElementById(\'statsPanel\').scrollIntoView({behavior:\'smooth\'})">📊 آمار خصوصی</button>';}catch(e){}};
window.tqAvatarPreview=async inp=>{const f=inp.files&&inp.files[0];if(!f)return;try{const d=await shrinkAvatar(f);const p=$('pAvPreview');if(p)p.innerHTML=`<img class="tq-ava" style="width:104px;height:104px" src="${d}">`;}catch(e){toast('عکس خوانده نشد');}};
window.tqSaveProfile=async ev=>{const btn=ev&&ev.target;if(btn){btn.disabled=true;btn.textContent='ذخیره می‌شود…';}try{let avatar=me.avatar;const f=$('pAvatar').files[0];
 if(f)avatar=await shrinkAvatar(f);
  const j=await api('profile',{name:$('pName').value,username:$('pUser').value,bio:$('pBio').value,email:$('pEmail').value,avatar});me=j.user;closeSheet();toast('Profile saved ✓');groupList(true);}
 catch(e){if(btn){btn.disabled=false;btn.textContent='Save profile';}toast({'username-exists':'That @username is taken','username-reserved':'That @username is reserved','bad-username':'@username: 3–20 English letters/numbers/_','bad-email':'That email does not look correct','email-exists':'That email is used by another account','owner-username-locked':'نام کاربری مدیر مدرسه ثابت است: @tafhimulquran','username-cooldown':'@username can change once a week — try again in '+(e.j&&e.j.days||'a few')+' day(s)','avatar-big':'Photo is too big — choose a smaller photo'}[e.message]||'Profile could not be saved');}};
window.tqManagerClaim=async()=>{try{const j=await api('manager_claim',{code:$('mgrCode').value});
 toast(j.role==='manager'?'🕌 شما مدیر مدرسه شدید':'⭐ شما ادمین شدید');await loadHome();closeSheet();renderList();}
 catch(e){toast(e.message==='bad-code'?'کد مدیر درست نیست':e.message==='claims-full'?'مدیر و ادمین قبلاً ثبت شده‌اند':e.message==='locked'?'کوشش زیاد — یک ساعت صبر کنید':'نشد — دوباره کوشش کنید');}};
window.tqAdminRole=async add=>{try{const j=await api(add?'admin_promote':'admin_demote',{username:$('admUser').value});
 toast(add?'⭐ @'+j.user.username+' ادمین شد':'@'+j.user.username+' دیگر ادمین نیست');}
 catch(e){toast(e.message==='no-user'?'این نام کاربری پیدا نشد':'نشد — دوباره کوشش کنید');}};
window.tqOwnerSheet=()=>{if(ownerInfo&&ownerInfo.is_owner)
  return sheet(`<h2>📥 صندوق مدیر مدرسه ${esc(ownerInfo.handle)}</h2>
  <p style="color:#a9bfa9;font-size:14px">Private questions come only to you.</p>
  <div style="border:1px solid #c9a45c88;border-radius:16px;padding:14px;margin:14px 0;background:#c9a45c14">
  <h2 style="margin:0 0 6px">🕌 صندوق مدیر مدرسه را به برادرم بده</h2>
  <p style="color:#d8e6d8;font-size:14px">اگر صندوق مدیر مدرسه روی حساب اشتباه گرفته شده: پایین را بزنید. شما کاربر عادی با @username خودتان می‌شوید، پیام‌های خصوصی را دیگر نمی‌بینید، همهٔ پیام‌ها امن می‌ماند و یک <b>کد تازهٔ یک‌بارمصرف</b> می‌گیرید که فقط به برادرتان بدهید. او اول حساب خودش را می‌سازد، بعد Profile ← مدیر مدرسه ← کد را وارد می‌کند و @tafhimulquran می‌شود.</p>
  <input class="tq-field" id="relUser" placeholder="Your own new @username (example: flower123)" autocapitalize="none" spellcheck="false">
  <input class="tq-field" id="relPass" type="password" placeholder="Your account password" autocomplete="current-password">
  <button class="tq-btn" onclick="tqOwnerRelease()">به برادرم بده ← کد تازه</button>
  <div id="relOut"></div></div>
  <h2 style="margin-top:18px">🔑 تغییر کد مدیر مدرسه</h2>
  <p style="color:#a9bfa9;font-size:14px">Choose a new secret code only you know. The old code stops working at once. Nobody else can see or recover it — write it somewhere safe.</p>
  <input class="tq-field" id="ownCurPass" type="password" placeholder="Your account password" autocomplete="current-password">
  <input class="tq-field" id="ownNewCode" placeholder="کد تازهٔ مدیر مدرسه (حداقل ۸ حرف)" autocomplete="off" autocapitalize="characters" spellcheck="false">
  <button class="tq-btn" onclick="tqOwnerChangeCode()">ذخیرهٔ کد تازه</button>
  <h2 style="margin-top:22px">🔒 Change password</h2>
  <input class="tq-field" id="chCurPass" type="password" placeholder="Current password" autocomplete="current-password">
  <input class="tq-field" id="chNewPass" type="password" placeholder="New password (at least 8 characters)" autocomplete="new-password">
  <button class="tq-btn ghost" onclick="tqChangePassword()">Change password</button>
  <h2 style="margin-top:22px">Hand over the inbox</h2>
  <p style="color:#a9bfa9;font-size:14px">Write the new owner's @username and your password to confirm.</p>
  <input class="tq-field" id="ownTransfer" placeholder="@username مدیر تازه" autocapitalize="none" spellcheck="false">
  <input class="tq-field" id="ownTransferPass" type="password" placeholder="Your account password" autocomplete="current-password">
  <button class="tq-btn ghost" onclick="tqOwnerTransfer()">واگذاری صندوق مدیر مدرسه</button>`);
 if(ownerInfo&&ownerInfo.claimed)return sheet(`<h2>🕌 مدیر مدرسه · عزت الله متواضع</h2><p style="color:#a9bfa9">صندوق مدیر مدرسه آماده است. برای پیام خصوصی، دکمهٔ «پیام به مدیر مدرسه» را بزنید.</p>
  <button class="tq-btn ghost" onclick="tqSheetClose()">Close</button>`);
 sheet(`<h2>🕌 مدیر مدرسه · عزت الله متواضع</h2>
 <p style="color:#a9bfa9;font-size:14px">فقط برای مدیر مدرسه. کد یک‌بارمصرف را وارد کنید. Wrong tries lock this for one hour.</p>
 <input class="tq-field" id="ownCode" placeholder="کد مدیر مدرسه" autocomplete="off" autocapitalize="characters" spellcheck="false">
 <button class="tq-btn" onclick="tqOwnerClaim()">Continue</button>`);};
window.tqLogout=()=>{
 /* UI FIRST, instantly. Never await the server before changing the screen:
    on slow internet the old code waited up to 12s and the tap looked dead. */
 const oldToken=token;
 document.querySelectorAll('.tq-signout,button[onclick="tqLogout()"]').forEach(b=>{b.disabled=true;b.textContent='در حال خروج…';});
 clearInterval(pollT);clearInterval(listT);clearInterval(heartT);clearInterval(dmPollT);clearInterval(chPollT);
 token='';me=null;groups=[];directs=[];ownerInfo=null;channel=null;people=[];cur=null;msgs=[];
 try{localStorage.removeItem('tq-token');localStorage.removeItem('tq-home');sessionStorage.clear();}catch(e){}
 document.querySelectorAll('input[type=password]').forEach(i=>i.value='');
 closeSheetDom();
 if(window.tqNavClose)tqNavClose('sheet');
 authMode='register';authView();
 toast('خارج شدید ✓ حالا حساب تازه بسازید');
 try{dispatchEvent(new Event('tq-auth'));}catch(e){}
 /* Server logout after UI, fire-and-forget, 2s cap, old token only. */
 if(oldToken){const ctl=('AbortController' in window)?new AbortController():null;
  const timer=ctl?setTimeout(()=>ctl.abort(),2000):null;
  fetch('api/group',{method:'POST',keepalive:true,headers:{'Content-Type':'application/json',Authorization:'Bearer '+oldToken},
   body:JSON.stringify({action:'logout'}),signal:ctl?ctl.signal:undefined})
   .catch(()=>{}).finally(()=>{if(timer)clearTimeout(timer);});}};
window.tqOpen=async function(id){if(window.tqNavPush)tqNavPush('thread',()=>groupList());clearInterval(listT);cur=groups.find(g=>g.id==id)||{id,name:'Group'};groupUnreadAtOpen=+cur.unread||0;msgs=[];lastId=0;replyTo=null;editId=null;since=new Date().toISOString();
 shell(`<div class="tq-top"><button class="tq-icon" onclick="tqBack()" aria-label="Back">←</button>
 <button style="display:flex;gap:11px;align-items:center;background:none;border:0;color:inherit;font:inherit;text-align:left;flex:1;min-width:0;cursor:pointer" onclick="tqGroupInfo()">
 <span id="tqHeadAv">${avatar(cur.name,cur.photo,44)}</span>
 <span class="tq-grow"><span style="font-weight:800;font-size:17px;display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(cur.name)}</span>
 <span class="sub" id="tqSub">connecting…</span></span></button>
 <button class="tq-icon" onclick="tqStartCall()" aria-label="Voice call">📞</button>
 <button class="tq-icon" onclick="tqSearchSheet()" aria-label="Search">🔍</button></div>
 <div id="tqPin"></div><div id="tqCallBar"></div><button class="tq-scrolldown" id="tqDown" onclick="tqGoDown('tqMsgs','tqDown')" aria-label="Go to newest">↓</button>
 <div class="tq-msgs" id="tqMsgs" onscroll="tqScrollBtn(this,'tqDown')"><div class="tq-empty">Loading messages…</div></div>
 <div class="tq-compose"><div id="tqReply"></div>
 ${emojiPanelHtml()}
 <div id="tqRecBox"></div>
 <div class="tq-bar" id="tqBar">
 <button class="tq-icon" onclick="tqEmojiToggle()" aria-label="Emoji">😊</button>
 <textarea class="tq-input" id="tqText" rows="1" placeholder="Message" dir="auto"></textarea>
 <button class="tq-icon" onclick="tqAttachSheet()" aria-label="Attach">📎</button>
 <button class="tq-send" id="tqSendBtn" onclick="tqSendOrMic()" aria-label="Send">🎤</button></div></div>`);
 activeText='tqText';const ta=$('tqText');ta.addEventListener('input',()=>{ta.style.height='auto';ta.style.height=Math.min(130,ta.scrollHeight)+'px';
  $('tqSendBtn').textContent=ta.value.trim()?'➤':'🎤';tqTyping();});
 ta.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&matchMedia('(pointer:fine)').matches){e.preventDefault();tqSend();}});
 ta.addEventListener('focus',()=>$('tqEmoji').classList.remove('open'));
 try{const [h,m]=await Promise.all([api('history',{group_id:id}),api('members',{group_id:id})]);
  msgs=h.messages;lastId=msgs.at(-1)?.id||0;members=m.members;seenRows=m.seen;role=m.role;if(m.group)cur={...cur,...m.group};callInfo=m.call;
  renderHead();renderMsgs();api('seen',{group_id:id,last_id:lastId}).catch(()=>{});}
 catch(e){toast('Messages could not load');}
 clearInterval(pollT);pollT=setInterval(poll,2000);};
window.tqBack=()=>{if(!(window.tqNavBack&&tqNavBack('thread')))groupList();};
function renderHead(){const sub=$('tqSub');if(!sub)return;
 const typing=seenRows.filter(s=>s.user_id!=me.id&&s.typing_until&&new Date(s.typing_until)>new Date())
  .map(s=>members.find(m=>m.id==s.user_id)?.name?.split(' ')[0]).filter(Boolean);
 const online=members.filter(isOnline).length;
 sub.textContent=typing.length?typing.join(', ')+' is typing…':members.length+' members'+(online?' · '+online+' online':'');
 const pin=msgs.filter(m=>m.pinned&&!m.deleted).at(-1);
 $('tqPin').innerHTML=pin?`<div class="tq-pinbar" onclick="tqJump(${pin.id})">📌<span class="tq-grow"><b>Pinned message</b><br><span style="color:#a9bfa9">${esc(pin.kind==='text'?pin.body.slice(0,90):pin.kind)}</span></span>›</div>`:'';
 $('tqCallBar').innerHTML=callInfo&&!inCall?`<div class="tq-callbar">📞<span class="tq-grow"><b>Voice call is live</b><br><span style="color:#a9bfa9">${(callInfo.participants||[]).length} in the call</span></span><button onclick="tqStartCall()">Join</button></div>`:'';
 const ha=$('tqHeadAv');if(ha)ha.innerHTML=avatar(cur.name,cur.photo,44,online>1);}
async function poll(){if(!cur)return;try{const j=await api('poll',{group_id:cur.id,after:lastId,since});
 since=j.now||new Date().toISOString();seenRows=j.seen;if(j.members)members=j.members;callInfo=j.call;
 let changed=false;
 for(const c of j.changes||[]){const i=msgs.findIndex(m=>m.id==c.id);
  if(i>=0){msgs[i]={...msgs[i],...c,body:c.kind==='text'||c.deleted?c.body:msgs[i].body};changed=true;}}
 const fresh=j.messages.filter(m=>!msgs.some(x=>x.id===m.id||(m.cid&&x.cid===m.cid)));
 if(fresh.length){msgs.push(...fresh);msgs.sort((a,b)=>a.id-b.id);lastId=Math.max(lastId,...fresh.map(m=>m.id));changed=true;
  api('seen',{group_id:cur.id,last_id:lastId}).catch(()=>{});
  const other=fresh.filter(m=>m.sender!=me.id);
  if(other.length&&document.visibilityState!=='visible')notify(cur.name,other.at(-1).sender_name+': '+(other.at(-1).kind==='text'?other.at(-1).body.slice(0,80):other.at(-1).kind));}
 if(changed){const box=$('tqMsgs');const far=box&&box.scrollHeight-box.scrollTop-box.clientHeight>240;
  renderMsgs(true);if(far)markNewBelow('tqDown',fresh.filter(m=>m.sender!=me.id).length);}renderHead();}catch(e){}}
let typingAt=0;function tqTyping(){if(cur&&Date.now()-typingAt>4000){typingAt=Date.now();api('typing',{group_id:cur.id}).catch(()=>{});}}
function ticks(m){if(m.sender!=me.id)return '';
 const seenBy=seenRows.some(s=>s.user_id!=me.id&&+s.last_id>=+m.id);
 const delivered=members.some(u=>u.id!=me.id&&u.last_seen&&new Date(u.last_seen)>=new Date(m.created_at));
 if(seenBy)return ' <span class="tq-tick">✓✓</span>';if(delivered)return ' ✓✓';return ' ✓';}
function metaOf(m){try{return JSON.parse(m.meta||'{}');}catch(e){return {};}}
function bodyHtml(m){if(m.deleted)return '<i style="color:#a9bfa9">This message was deleted</i>';
 const meta=metaOf(m);
 if(m.kind==='photo')return `<img class="tq-photo" src="${m.body}" onclick="tqPhoto(this.src)" alt="Photo">`;
 if(m.kind==='video')return `<video class="tq-video" src="${m.body}" controls playsinline></video>`;
 if(m.kind==='voice')return `<span class="tq-voice"><span style="font-size:24px">🎤</span><audio controls src="${m.body}"></audio><span style="color:#a9bfa9;font-size:12px">${meta.dur?meta.dur+'s':''}</span></span>`;
 if(m.kind==='file')return `<a class="tq-file" href="${m.body}" download="${esc(meta.name||'file')}"><span style="font-size:28px">📄</span><span><b>${esc(meta.name||'File')}</b><br><small style="color:#a9bfa9">Tap to download</small></span></a>`;
 return `<span class="txt" dir="auto">${esc(m.body)}</span>`;}
window.tqPhoto=src=>sheet(`<img src="${src}" style="width:100%;border-radius:20px" alt="Photo">
 <a class="tq-btn" style="display:block;text-align:center;text-decoration:none" href="${src}" download="photo.jpg">Save photo</a>`);
function renderMsgs(keep){const box=$('tqMsgs');if(!box)return;
 const near=box.scrollHeight-box.scrollTop-box.clientHeight<180;let lastDay='',lastSender=null,lastTime=0;
 const unreadStart=groupUnreadAtOpen>0?msgs.filter(m=>m.sender!=me.id).slice(-groupUnreadAtOpen)[0]?.id:null;
 box.innerHTML=msgs.map(m=>{const mine=m.sender==me.id;const day=dayLabel(m.created_at);
  const divider=m.id===unreadStart?'<div class="tq-unread-div">Unread messages</div>':'';
  const head=day!==lastDay?`<div class="tq-day">${day}</div>`:'';lastDay=day;
  const grouped=lastSender==m.sender&&(new Date(m.created_at)-lastTime)<300000;lastSender=m.sender;lastTime=new Date(m.created_at);
  const rep=m.reply_to?msgs.find(x=>x.id==m.reply_to):null;
  const reacts={};(m.reactions||[]).forEach(r=>reacts[r.emoji]=(reacts[r.emoji]||0)+1);
  if(m.kind==='system')return head+divider+`<div class="tq-sys" id="tqm-${m.id}">${esc(m.body)} · ${clock(m.created_at)}</div>`;
  return head+divider+`<div class="tq-line ${mine?'mine':''}" id="tqm-${m.id}"><span class="tq-swipe-ico">↩</span>
  ${!mine?`<span class="tq-tap" style="width:32px;flex:0 0 32px" onclick="tqPersonById(${m.sender})">${grouped?'':avatar(m.sender_name,m.sender_avatar,32,isOnline(members.find(u=>u.id==m.sender)))}</span>`:''}
  <div class="tq-b" oncontextmenu="event.preventDefault();tqMenu(${m.id})">
  <button class="tq-menu-btn" onclick="tqMenu(${m.id})" aria-label="Message options">⌄</button>
  ${!mine&&!grouped?`<div class="who tq-tap" onclick="tqPersonById(${m.sender})" style="color:hsl(${hue(m.sender_name)},70%,72%)">${esc(m.sender_name)}</div>`:''}
  ${m.forwarded?'<div class="tq-fwd">Forwarded</div>':''}
  ${rep?`<div class="tq-quote" onclick="tqJump(${rep.id})"><b>${esc(rep.sender_name||'')}</b><br>${esc(rep.deleted?'Deleted message':rep.kind==='text'?rep.body.slice(0,90):rep.kind)}</div>`:''}
  ${bodyHtml(m)}<span class="tq-meta">${m.pinned?'📌 ':''}${m.edited?'edited · ':''}${clock(m.created_at)}${m.pending?' 🕐':m.failed?' <span class="tq-failed" onclick="tqRetry('+m.id+')">failed — tap retry</span>':ticks(m)}</span>
  ${Object.keys(reacts).length?`<div class="tq-reacts">${Object.entries(reacts).map(([e,n])=>`<span>${e}${n>1?' '+n:''}</span>`).join('')}</div>`:''}
  </div></div>`;}).join('')||'<div class="tq-empty"><div class="big">🌙</div><b>No messages yet</b><br>Write the first kind word.</div>';
 if(!keep||near)box.scrollTop=box.scrollHeight;renderHead();bindSwipe(box,'group');}
function bindSwipe(box,mode){box.querySelectorAll('.tq-line').forEach(line=>{
 const b=line.querySelector('.tq-b');if(!b||b._swipe)return;b._swipe=true;
 const id=+line.id.replace(/\D/g,'');const ico=line.querySelector('.tq-swipe-ico');
 let x0=0,y0=0,dx=0,drag=false,locked=false,fired=false;
 const start=(x,y)=>{x0=x;y0=y;dx=0;drag=true;locked=false;fired=false;b.style.transition='none';};
 const move=(x,y)=>{if(!drag)return;const mx=x-x0,my=y-y0;
  if(!locked){if(Math.abs(my)>Math.abs(mx)&&Math.abs(my)>10){drag=false;return;}if(Math.abs(mx)>8)locked=true;else return;}
  dx=Math.max(-90,Math.min(90,mx));b.style.transform='translateX('+dx+'px)';
  if(ico){ico.style.opacity=Math.min(1,Math.abs(dx)/55);ico.style.left=dx>0?'2px':'auto';ico.style.right=dx<0?'2px':'auto';}
  if(Math.abs(dx)>=55&&!fired){fired=true;try{navigator.vibrate&&navigator.vibrate(18);}catch(e){}}};
 const end=()=>{if(!drag)return;drag=false;b.style.transition='transform .22s';b.style.transform='';
  if(ico)ico.style.opacity=0;
  if(Math.abs(dx)>=55){if(mode==='group')tqReply(id);else tqDmReply(id);}dx=0;};
 b.addEventListener('touchstart',e=>start(e.touches[0].clientX,e.touches[0].clientY),{passive:true});
 b.addEventListener('touchmove',e=>move(e.touches[0].clientX,e.touches[0].clientY),{passive:true});
 b.addEventListener('touchend',end);b.addEventListener('touchcancel',end);
 b.addEventListener('mousedown',e=>{if(e.button===0)start(e.clientX,e.clientY);});
 b.addEventListener('mousemove',e=>move(e.clientX,e.clientY));
 b.addEventListener('mouseup',end);b.addEventListener('mouseleave',end);});}
window.tqScrollBtn=(box,btnId)=>{const b=$(btnId);if(!b||!box)return;
 const far=box.scrollHeight-box.scrollTop-box.clientHeight>240;b.classList.toggle('show',far);
 if(!far)b.innerHTML='↓';};
window.tqGoDown=(boxId,btnId)=>{const box=$(boxId);if(box)box.scrollTo({top:box.scrollHeight,behavior:'smooth'});
 const b=$(btnId);if(b){b.innerHTML='↓';setTimeout(()=>b.classList.remove('show'),350);}};
function markNewBelow(btnId,n){const b=$(btnId);if(b&&n>0){b.classList.add('show');b.innerHTML='↓<span class="n">'+n+'</span>';}}
window.tqJump=id=>{const el=$('tqm-'+id);if(!el)return toast('Message is not loaded');
 el.scrollIntoView({behavior:'smooth',block:'center'});el.querySelector('.tq-b')?.classList.add('tq-flash');};
window.tqEmojiToggle=()=>{const p=$('tqEmoji');p.classList.toggle('open');if(p.classList.contains('open'))emojiInit();};
window.tqEmojiPick=e=>{const ta=$(activeText)||$('tqText')||$('dmText');if(!ta)return;
 const a=ta.selectionStart??ta.value.length,b=ta.selectionEnd??a;
 ta.value=ta.value.slice(0,a)+e+ta.value.slice(b);ta.focus();
 try{ta.setSelectionRange(a+e.length,a+e.length);}catch(err){}
 ta.dispatchEvent(new Event('input'));
 let r=emojiRecent().filter(x=>x!==e);r.unshift(e);localStorage.setItem('tq-emoji-recent',JSON.stringify(r.slice(0,32)));};
window.tqSendOrMic=()=>{if($('tqText').value.trim())tqSend();else tqRecord();};
window.tqSend=async function(){const ta=$('tqText'),t=ta.value.trim();if(!t)return;ta.value='';ta.style.height='auto';$('tqSendBtn').textContent='🎤';
 if(editId){const id=editId;editId=null;try{await api('edit',{group_id:cur.id,id,body:t});
   const m=msgs.find(x=>x.id===id);if(m){m.body=t;m.edited=true;}renderMsgs(true);clearReply();}
  catch(e){ta.value=t;ta.dispatchEvent(new Event('input'));toast('Edit did not save — tap send again');}return;}
 const cid=(crypto.randomUUID?crypto.randomUUID():Date.now()+'-'+Math.random());
 const temp={id:-Date.now(),cid,sender:me.id,sender_name:me.name,sender_avatar:me.avatar,body:t,kind:'text',
  reply_to:replyTo,created_at:new Date().toISOString(),reactions:[],pending:true};
 msgs.push(temp);clearReply();renderMsgs();
 try{const j=await api('send',{group_id:cur.id,body:t,reply_to:temp.reply_to,cid});
  j.message.sender_name=me.name;j.message.sender_avatar=me.avatar;j.message.reactions=[];
  const i=msgs.findIndex(x=>x.cid===cid);if(i>=0)msgs[i]=j.message;
  else if(!msgs.some(x=>x.id===j.message.id))msgs.push(j.message);
  lastId=Math.max(lastId,j.message.id);renderMsgs(true);}
 catch(e){temp.pending=false;temp.failed=true;renderMsgs(true);toast('Message did not send — tap “failed” to retry');}};
window.tqRetry=async tempId=>{const m=msgs.find(x=>x.id===tempId);if(!m)return;m.failed=false;m.pending=true;renderMsgs(true);
 try{const j=await api('send',{group_id:cur.id,body:m.body,reply_to:m.reply_to,cid:m.cid});
  j.message.sender_name=me.name;j.message.sender_avatar=me.avatar;j.message.reactions=[];
  const i=msgs.findIndex(x=>x.cid===m.cid);if(i>=0)msgs[i]=j.message;lastId=Math.max(lastId,j.message.id);renderMsgs(true);}
 catch(e){m.pending=false;m.failed=true;renderMsgs(true);}};
function clearReply(){replyTo=null;editId=null;const r=$('tqReply');if(r)r.innerHTML='';}
window.tqClearReply=clearReply;
window.tqAttachSheet=(target)=>{attachTarget=target||'group';sheet(`<h2>Attach</h2>
 <button class="tq-act" onclick="tqPick('image/*','photo')">🖼️ Photo</button>
 <button class="tq-act" onclick="tqPick('video/*','video')">🎬 Video <small style="color:#a9bfa9">small, under 500 KB</small></button>
 <button class="tq-act" onclick="tqPick('*/*','file')">📎 File <small style="color:#a9bfa9">under 500 KB</small></button>
 <input id="tqFile" type="file" hidden>`);};
window.tqPick=(accept,kind)=>{const inp=$('tqFile');inp.accept=accept;inp.onchange=()=>tqAttach(inp,kind);inp.click();};
window.tqAttach=async function(inp,kind){const f=inp.files[0];if(!f)return;closeSheet();toast('Sending…');
 try{let data,meta={name:f.name};
  if(kind==='photo')data=await shrinkImage(f,1280,.82);
  else data=await fileData(f,500000);
  if(attachTarget==='dm'){await dmSendMedia(kind,data,JSON.stringify(meta));}
  else{const j=await api('send',{group_id:cur.id,body:data,kind,meta:JSON.stringify(meta),reply_to:replyTo,cid:Date.now()+'-'+Math.random()});
  j.message.sender_name=me.name;j.message.sender_avatar=me.avatar;j.message.reactions=[];
  msgs.push(j.message);lastId=Math.max(lastId,j.message.id);clearReply();renderMsgs();}}
 catch(e){toast(e.message==='big'?'Too big — maximum about 500 KB':'Could not send this file');}};
window.tqRecord=async function(target){if(rec)return;recTarget=target||'group';
 try{const stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true}});
  const mime=['audio/mp4','audio/webm;codecs=opus','audio/webm'].find(m=>window.MediaRecorder&&MediaRecorder.isTypeSupported(m));
  rec=new MediaRecorder(stream,mime?{mimeType:mime,audioBitsPerSecond:32000}:{audioBitsPerSecond:32000});
  recChunks=[];recStart=Date.now();
  rec.ondataavailable=e=>{if(e.data.size)recChunks.push(e.data);};
  rec.onstop=async()=>{stream.getTracks().forEach(t=>t.stop());const dur=Math.max(1,Math.round((Date.now()-recStart)/1000));
   const blob=new Blob(recChunks,{type:rec.mimeType||'audio/webm'});rec=null;const rb=$('tqRecBox');if(rb)rb.innerHTML='';const bar=$('tqBar');if(bar)bar.style.display='flex';
   if(dur<1||blob.size<800)return;
   if(blob.size>500000)return toast('Voice is too long — keep it under about 2 minutes');
   toast('Sending voice…');
   try{const data=await fileData(blob,500000);
    if(recTarget==='dm'){await dmSendMedia('voice',data,JSON.stringify({dur}));}
    else{const j=await api('send',{group_id:cur.id,body:data,kind:'voice',meta:JSON.stringify({dur}),reply_to:replyTo,cid:Date.now()+'-'+Math.random()});
    j.message.sender_name=me.name;j.message.sender_avatar=me.avatar;j.message.reactions=[];
    msgs.push(j.message);lastId=Math.max(lastId,j.message.id);clearReply();renderMsgs();}}
   catch(e){toast('Voice did not send');}};
  rec.start(250);const bar2=$('tqBar');if(bar2)bar2.style.display='none';
  $('tqRecBox').innerHTML=`<div class="tq-rec"><span class="pulse"></span><b id="tqRecTime">0:00</b><span style="color:#e8b4b4">Recording…</span>
  <span class="tq-grow"></span><button class="tq-icon" onclick="tqRecCancel()" aria-label="Cancel">🗑</button>
  <button class="tq-send" onclick="tqRecSend()" aria-label="Send voice">➤</button></div>`;
  clearInterval(recT);recT=setInterval(()=>{const s=Math.floor((Date.now()-recStart)/1000);
   const el=$('tqRecTime');if(el)el.textContent=Math.floor(s/60)+':'+String(s%60).padStart(2,'0');
   if(s>=120)tqRecSend();},250);}
 catch(e){toast('Microphone is not allowed — allow it in browser settings');}};
window.tqRecSend=()=>{clearInterval(recT);if(rec&&rec.state!=='inactive')rec.stop();};
window.tqRecCancel=()=>{clearInterval(recT);if(rec){rec.onstop=null;rec.stream?.getTracks().forEach(t=>t.stop());
 if(rec.state!=='inactive')rec.stop();rec=null;}const rb=$('tqRecBox');if(rb)rb.innerHTML='';const bar=$('tqBar');if(bar)bar.style.display='flex';};
window.tqMenu=function(id){const m=msgs.find(x=>x.id===id);if(!m||m.deleted)return;const mine=m.sender==me.id;
 sheet(`<div class="tq-quick">${['❤️','👍','😂','😮','😢','🤲'].map(e=>`<button onclick="tqReact(${id},'${e}')">${e}</button>`).join('')}</div>
 <button class="tq-act" onclick="tqReply(${id})">↩️ Reply</button>
 ${m.kind==='text'?`<button class="tq-act" onclick="tqCopy(${id})">📋 Copy text</button>`:''}
 <button class="tq-act" onclick="tqForwardSheet(${id})">➡️ Forward</button>
 ${role==='admin'?`<button class="tq-act" onclick="tqPin(${id},${m.pinned?'false':'true'})">📌 ${m.pinned?'Unpin':'Pin'} message</button>`:''}
 ${mine&&m.kind==='text'?`<button class="tq-act" onclick="tqEdit(${id})">✏️ Edit</button>`:''}
 <button class="tq-act" onclick="tqDeleteMe(${id})">🙈 Delete for me</button>
 ${mine||role==='admin'?`<button class="tq-act danger" onclick="tqDeleteAll(${id})">🗑 Delete for everyone</button>`:''}
 ${!mine?`<button class="tq-act" onclick="tqReport(${id})">🚩 Report</button>
 <button class="tq-act danger" onclick="tqBlock(${m.sender})">⛔ Block sender</button>`:''}`);};
window.tqReact=async(id,e)=>{closeSheet();try{await api('react',{group_id:cur.id,id,emoji:e});
 const m=msgs.find(x=>x.id===id);const had=(m.reactions||[]).some(r=>r.emoji===e&&r.user_id==me.id);
 m.reactions=(m.reactions||[]).filter(r=>r.user_id!=me.id);
 if(!had)m.reactions.push({emoji:e,user_id:me.id});
 renderMsgs(true);}catch(err){toast('Reaction did not save');}};
window.tqReply=id=>{closeSheet();replyTo=id;editId=null;const m=msgs.find(x=>x.id===id);
 $('tqReply').innerHTML=`<div class="tq-replybar">↩️<span class="tq-grow"><b>Reply to ${esc(m.sender_name||'')}</b><br>${esc(m.kind==='text'?m.body.slice(0,80):m.kind)}</span>
 <button class="tq-icon" onclick="tqClearReply()">✕</button></div>`;$('tqText').focus();};
window.tqCopy=async id=>{closeSheet();try{await navigator.clipboard.writeText(msgs.find(x=>x.id===id).body);toast('Copied ✓');}catch(e){toast('Copy is not allowed here');}};
window.tqEdit=id=>{closeSheet();editId=id;replyTo=null;const m=msgs.find(x=>x.id===id);const ta=$('tqText');
 ta.value=m.body;ta.dispatchEvent(new Event('input'));ta.focus();
 $('tqReply').innerHTML=`<div class="tq-replybar">✏️<span class="tq-grow"><b>Edit message</b></span><button class="tq-icon" onclick="tqClearReply()">✕</button></div>`;};
window.tqPin=async(id,pinned)=>{closeSheet();try{await api('pin',{group_id:cur.id,id,pinned});
 msgs.forEach(m=>{if(m.id===id)m.pinned=pinned;});renderMsgs(true);toast(pinned?'Pinned 📌':'Unpinned');}catch(e){toast('Only admins can pin');}};
window.tqDeleteMe=async id=>{closeSheet();try{await api('delete_me',{group_id:cur.id,id});
 msgs=msgs.filter(m=>m.id!==id);renderMsgs(true);toast('Deleted for you');}catch(e){toast('Could not delete');}};
window.tqDeleteAll=id=>popup({icon:'🗑',danger:true,title:'Delete for everyone?',msg:'Everyone in the group will see “This message was deleted”.',ok:'Delete for everyone',cancel:'Cancel',onOk:()=>tqDeleteAllGo(id)});
window.tqDeleteAllGo=async id=>{closeSheet();try{await api('delete',{group_id:cur.id,id});
 const m=msgs.find(x=>x.id===id);if(m){m.deleted=true;m.body='';m.pinned=false;}renderMsgs(true);}catch(e){toast('Could not delete');}};
window.tqReport=async id=>{closeSheet();try{await api('report',{group_id:cur.id,id,reason:'user report'});toast('Report saved. Thank you.');}catch(e){toast('Report did not save');}};
window.tqBlock=async uid=>{closeSheet();try{await api('block',{group_id:cur.id,user_id:uid});
 msgs=msgs.filter(m=>m.sender!=uid);renderMsgs(true);toast('Sender blocked');}catch(e){toast('Could not block');}};
window.tqForwardSheet=async id=>{try{groups=(await api('list_groups')).groups;}catch(e){}
 sheet(`<h2>Forward to…</h2>${groups.map(g=>`<button class="tq-act" onclick="tqForward(${id},${g.id})">${avatar(g.name,g.photo,40)} ${esc(g.name)}</button>`).join('')||'<p style="color:#a9bfa9">No groups.</p>'}`);};
window.tqForward=async(id,target)=>{closeSheet();try{await api('forward',{group_id:cur.id,id,target_group_id:target,cid:Date.now()+'-'+Math.random()});
 toast('Forwarded ✓');if(target==cur.id)poll();}catch(e){toast('Forward did not work');}};
window.tqSearchSheet=()=>sheet(`<h2>Search in ${esc(cur.name)}</h2>
 <input class="tq-field" id="tqQ" placeholder="Search messages" onkeydown="if(event.key==='Enter')tqDoSearch()">
 <button class="tq-btn" onclick="tqDoSearch()">Search</button><div id="tqResults"></div>`);
window.tqDoSearch=async()=>{const q=$('tqQ').value.trim();if(!q)return;$('tqResults').innerHTML='<p style="color:#a9bfa9">Searching…</p>';
 try{const j=await api('search',{group_id:cur.id,q});
  $('tqResults').innerHTML=j.messages.map(m=>`<button class="tq-act" onclick="tqSheetClose();tqJump(${m.id})">
  <span class="tq-grow"><b>${esc(m.sender_name)}</b> · ${clock(m.created_at)}<br><span dir="auto">${esc(m.body.slice(0,110))}</span></span></button>`).join('')
  ||'<p style="color:#a9bfa9">Nothing found.</p>';}catch(e){$('tqResults').innerHTML='<p>Search failed.</p>';}};
window.tqGroupInfo=async()=>{try{const m=await api('members',{group_id:cur.id});members=m.members;seenRows=m.seen;role=m.role;if(m.group)cur={...cur,...m.group};}catch(e){}
 const link=location.origin+location.pathname+'?join='+(cur.invite||'');
 sheet(`<div style="text-align:center">${avatar(cur.name,cur.photo,92)}<h2>${esc(cur.name)}</h2>
 <p style="color:#a9bfa9;margin:0">${esc(cur.description||'Group chat')}</p>
 <p style="color:#a9bfa9">${members.length} members · ${members.filter(isOnline).length} online</p></div>
 <button class="tq-act" onclick="tqCopyInvite()">🔗 Copy invite link</button>
 <button class="tq-act" onclick="tqShareInvite()">📤 Share invite</button>
 <div style="color:#a9bfa9;font-size:13px;word-break:break-all;padding:0 8px">Code: <b>${esc(cur.invite||'')}</b><br>${esc(link)}</div>
 ${role==='admin'?`<button class="tq-act" onclick="tqGroupEdit()">✏️ Edit group</button>
 <button class="tq-act" onclick="tqRotateInvite()">🔄 New invite code</button>`:''}
 <h2 style="margin-top:20px">Members</h2>
 ${members.map(u=>`<div class="tq-member"><span class="tq-tap" onclick="tqPersonById(${u.id})">${avatar(u.name,u.avatar,46,isOnline(u))}</span>
 <span class="tq-grow"><span class="nm tq-tap" onclick="tqPersonById(${u.id})">${esc(u.name)}${u.id==me.id?' (you)':''}</span>
 <span class="sub" style="display:block">${u.username?'<span class="tq-user">@'+esc(u.username)+'</span> · ':''}${u.bio?esc(u.bio)+' · ':''}${lastSeen(u)}</span></span>
 ${+u.id===+(cur.owner||0)?'<span class="tq-badge">👑 owner</span>':u.role==='admin'?'<span class="tq-badge">admin</span>':''}
 ${+(cur.owner||0)===+me.id&&u.id!=me.id?`<button class="tq-icon" title="${u.role==='admin'?'Make member':'Make admin'}" onclick="tqSetRole(${u.id},'${u.role==='admin'?'member':'admin'}')">${u.role==='admin'?'⬇':'⬆'}</button>`:''}
 ${role==='admin'&&u.id!=me.id?`<button class="tq-icon" onclick="tqRemove(${u.id},'${esc(u.name).replace(/'/g,'')}')" aria-label="Remove">✕</button>`:''}</div>`).join('')}
 <button class="tq-btn danger" onclick="tqLeave()">Leave group</button>`);};
window.tqSetRole=async(uid,role)=>{try{await api('set_role',{group_id:cur.id,user_id:uid,role});
 toast(role==='admin'?'Now admin ⭐':'Now member');tqGroupInfo();}catch(e){toast('فقط مدیر گروه می‌تواند نقش‌ها را بدل کند');}};
window.tqCopyInvite=async()=>{try{await navigator.clipboard.writeText(location.origin+location.pathname+'?join='+cur.invite);toast('Invite link copied ✓');}catch(e){toast('Copy is not allowed here');}};
window.tqShareInvite=async()=>{const url=location.origin+location.pathname+'?join='+cur.invite;
 if(navigator.share){try{await navigator.share({title:cur.name,text:'Join our Tafhimul Quran group',url});}catch(e){}}
 else tqCopyInvite();};
window.tqRotateInvite=async()=>{try{const j=await api('rotate_invite',{group_id:cur.id});cur.invite=j.invite;toast('New invite code ready');tqGroupInfo();}catch(e){toast('Could not change code');}};
window.tqGroupEdit=()=>sheet(`<h2>Edit group</h2><div style="text-align:center">${avatar(cur.name,cur.photo,84)}</div>
 <input class="tq-field" id="geName" value="${esc(cur.name)}" placeholder="Group name">
 <input class="tq-field" id="geDesc" value="${esc(cur.description||'')}" placeholder="Description">
 <label style="color:#a9bfa9;font-size:14px">Group photo<input class="tq-field" id="gePhoto" type="file" accept="image/*"></label>
 <button class="tq-btn" onclick="tqGroupSave()">Save</button>`);
window.tqGroupSave=async()=>{try{let photo=cur.photo;const f=$('gePhoto').files[0];if(f)photo=await shrinkImage(f,420,.82);
 const j=await api('group_update',{group_id:cur.id,name:$('geName').value,description:$('geDesc').value,photo});
 cur={...cur,...j.group};closeSheet();toast('Group saved ✓');tqOpen(cur.id);}catch(e){toast('Group could not be saved');}};
window.tqRemove=(uid,name)=>popup({icon:'👥',danger:true,title:'Remove '+name+'?',msg:'They will leave the group and cannot read new messages.',ok:'Remove member',cancel:'Cancel',onOk:()=>tqRemoveGo(uid)});
window.tqRemoveGo=async uid=>{try{await api('remove_member',{group_id:cur.id,user_id:uid});toast('Member removed');tqGroupInfo();}catch(e){toast('Could not remove');}};
window.tqLeave=()=>popup({icon:'👋',danger:true,title:'Leave '+cur.name+'?',msg:'You can join again with an invite code.',ok:'Leave group',cancel:'Stay',onOk:()=>tqLeaveGo()});
window.tqLeaveGo=async()=>{try{await api('leave',{group_id:cur.id});closeSheet();toast('You left the group');groupList();}catch(e){toast('Could not leave');}};

// ---- صندوق مدیر مدرسه · عزت الله متواضع (@tafhimulquran) ----
window.tqOwnerClaim=async()=>{try{ownerInfo={...(ownerInfo||{}),...(await api('owner_claim',{code:$('ownCode').value})),claimed:true,is_owner:true};if(me)me.username='tafhimulquran';
 closeSheet();toast('📥 صندوق مدیر مدرسه اکنون از شماست');groupList();}
 catch(e){toast(e.message==='already-claimed'?'صندوق مدیر مدرسه قبلاً گرفته شده است':e.message==='locked'?'Too many wrong tries — locked for one hour':e.message==='bad-code'?'کد مدیر مدرسه درست نیست':'Could not claim — try again');}};
window.tqOwnerChangeCode=async()=>{try{await api('owner_change_code',{current_password:$('ownCurPass').value,new_code:$('ownNewCode').value});
 closeSheet();toast('🔑 کد تازهٔ مدیر مدرسه ذخیره شد');}
 catch(e){toast(e.message==='wrong-password'?'Password is wrong':e.message==='bad-new-code'?'New code: at least 8 characters':'Could not save — try again');}};
window.tqChangePassword=async()=>{try{await api('change_password',{current_password:$('chCurPass').value,new_password:$('chNewPass').value});
 closeSheet();toast('🔒 Password changed. Other phones signed out.');}
 catch(e){toast(e.message==='wrong-password'?'Current password is wrong':e.message==='bad-pass'?'New password: at least 8 characters':'Could not change — try again');}};
window.tqOwnerTransfer=async()=>{try{const j=await api('owner_transfer',{username:$('ownTransfer').value,current_password:$('ownTransferPass')?$('ownTransferPass').value:''});
 ownerInfo={...ownerInfo,is_owner:false};closeSheet();toast('صندوق به این حساب واگذار شد: '+j.transferred_to);groupList();}
 catch(e){toast(e.message==='proof-required'?'Write your password to confirm the transfer':e.message==='no-user'?'No account with that @username — they must register first':'واگذاری انجام نشد');}};
window.tqOwnerRelease=async()=>{const out=$('relOut');try{
  const j=await api('owner_release',{username:$('relUser').value,current_password:$('relPass').value});
  if(me)me.username=j.username;ownerInfo={...ownerInfo,is_owner:false,claimed:false,owner:null,unread:0};cacheHome();
  out.innerHTML=`<div style="text-align:center;padding:12px"><div style="color:#7ee2a8;font-weight:800">✓ Done. You are a normal user now: @${esc(j.username)}</div>
  <p style="color:#d8e6d8;font-size:14px">Give this NEW code only to your brother. It works one time, on his own account.</p>
  <div style="font-size:24px;font-weight:900;letter-spacing:1px;background:#071a14;border:1px dashed #c9a45c;border-radius:14px;padding:14px" dir="ltr">${esc(j.new_code)}</div>
  <button class="tq-btn" onclick="navigator.clipboard&&navigator.clipboard.writeText('${esc(j.new_code)}');toast('Code copied ✓')">📋 Copy code for my brother</button>
  <button class="tq-btn ghost" onclick="tqSheetClose();groupList()">Close</button></div>`;
 }catch(e){toast({'wrong-password':'Password is wrong','bad-username':'Your @username: 3–20 English letters/numbers/_','username-reserved':'That @username is reserved — choose your own, like zain','username-exists':'That @username is taken — choose another','owner-only':'فقط حساب فعلی مدیر مدرسه می‌تواند'}[e.message]||'Could not release — try again');}};
window.tqAskOwner=async function(){clearInterval(listT);clearInterval(pollT);cur=null;dmMode='owner';
 try{ownerInfo=await api('owner_info');}catch(e){}
 if(ownerInfo&&ownerInfo.is_owner)return dmInbox();
 if(!localStorage.getItem('tq-mgr-explained'))return sheet(`<div class="tq-pop">
  <div class="tq-pop-ico">🕌</div><h2 dir="auto">پیام به مدیر مدرسه</h2>
  <p dir="auto"><b>مدیر مدرسه · عزت الله متواضع</b><br>سؤال یا پیام خصوصی شما فقط به صندوق مدیر مدرسه می‌رود.<br>🔒 هیچ‌کس دیگر آن را نمی‌بیند. جواب هم همین‌جا، خصوصی می‌آید.</p>
  <button class="tq-btn" onclick="tqMgrStart()">شروع گفتگو ←</button>
  <button class="tq-btn ghost" onclick="tqSheetClose()">حالا نه</button></div>`);
 dmOpen(null);};
window.tqMgrStart=()=>{try{localStorage.setItem('tq-mgr-explained','1');}catch(e){}closeSheet();dmOpen(null);};
window.tqMessageManager=async()=>{await openChat();
 if(me&&token){try{await loadHome();}catch(e){}tqAskOwner();}
 else toast('اول وارد حساب شوید، بعد به مدیر مدرسه پیام بدهید 🔒');};
async function dmInbox(){if(window.tqNavPush)tqNavPush('thread',()=>groupList());clearInterval(dmPollT);dmThreadId=null;
 shell(`<div class="tq-top"><button class="tq-icon" onclick="tqBack()" aria-label="Back">←</button>
 <div class="tq-grow"><h1>📥 صندوق مدیر مدرسه</h1><div class="sub" dir="auto">مدیر مدرسه · عزت الله متواضع · ${esc(ownerInfo.handle)} · فقط شما می‌بینید</div></div></div>
 <div class="tq-list" id="dmList"><div class="tq-empty">Loading…</div></div>`);
 const load=async()=>{try{const j=await api('dm_inbox');const el=$('dmList');if(!el)return;
  el.innerHTML=j.threads.map(t=>`<button class="tq-row" onclick="tqDmOpen(${t.id})">
   ${avatar(t.name,t.avatar,54,isOnline(t))}
   <span class="tq-grow"><span class="nm">${esc(t.name)}${t.username?' <span class="tq-user">@'+esc(t.username)+'</span>':''}</span>
   <span class="pv" style="display:block" dir="auto">${t.last_from_owner?'You: ':''}${esc(t.last_kind&&t.last_kind!=='text'?({photo:'📷 Photo',voice:'🎤 Voice message',video:'🎬 Video',file:'📎 File'}[t.last_kind]||t.last_kind):String(t.last_body||'').slice(0,80))}</span></span>
   <span style="text-align:right"><span class="tm">${t.last_at?clock(t.last_at):''}</span>
   ${+t.unread?`<span class="tq-unread">${t.unread}</span>`:''}</span></button>`).join('')
   ||'<div class="tq-empty"><div class="big">🌙</div><b>No private questions yet</b><br>پیام‌های خصوصی مردم اینجا می‌آید — فقط شما می‌بینید.</div>';
 }catch(e){}};
 load();dmPollT=setInterval(load,7000);}
window.tqDmOpen=id=>{dmMode='owner';dmOpen(id);};
window.tqP2pStart=id=>{closeSheet();dmMode='p2p';dmOpen(null,id);};
window.tqP2pOpen=id=>{dmMode='p2p';const t=directs.find(x=>x.id==id);dmUnreadAtOpen=t?+t.unread||0:0;dmOpen(id,null);};
async function dmOpen(threadId,userId){if(window.tqNavPush)tqNavPush('thread',()=>groupList());clearInterval(listT);clearInterval(pollT);clearInterval(dmPollT);
 dmThreadId=threadId;dmMsgs=[];dmOther=null;dmSeen=[];dmReply=null;dmEdit=null;activeText='dmText';
 const isOwner=dmMode==='owner'&&ownerInfo&&ownerInfo.is_owner;
 const title=dmMode==='p2p'?'Private chat':(isOwner?'Private chat':'پیام به مدیر مدرسه');
 shell(`<div class="tq-top"><button class="tq-icon" onclick="tqBack()" aria-label="Back">←</button>
 <span id="dmAv" class="tq-tap" onclick="if(dmOther)tqPersonById(dmOther.id)">${avatar(dmMode==='owner'&&!isOwner?MGR_NAME:'?',dmMode==='owner'&&!isOwner&&ownerInfo.owner?ownerInfo.owner.avatar:null,44)}</span>
 <div class="tq-grow"><div style="font-weight:800;font-size:17px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis" id="dmName">${title}</div>
 <div class="sub" id="dmSub">${dmMode==='owner'?(isOwner?'Only you and this person':'🔒 خصوصی — فقط مدیر مدرسه · عزت الله متواضع می‌بیند')+' · '+esc(ownerInfo.handle):'🔒 Private chat'}</div></div>
 <button class="tq-icon" onclick="tqDmMenu()" aria-label="Chat options">⋯</button></div>
 <div class="tq-msgs" id="dmMsgs" onscroll="tqScrollBtn(this,'dmDown')"><div class="tq-empty">Loading…</div></div>
 <button class="tq-scrolldown" id="dmDown" onclick="tqGoDown('dmMsgs','dmDown')" aria-label="Go to newest">↓</button>
 <div class="tq-compose"><div id="dmReply"></div>
 ${emojiPanelHtml()}
 <div id="tqRecBox"></div>
 <div class="tq-bar" id="tqBar">
 <button class="tq-icon" onclick="tqEmojiToggle()" aria-label="Emoji">😊</button>
 <textarea class="tq-input" id="dmText" rows="1" placeholder="${isOwner?'Reply privately…':dmMode==='owner'?'پیام خصوصی شما به مدیر مدرسه…':'Message privately…'}" dir="auto"></textarea>
 <button class="tq-icon" onclick="tqAttachSheet('dm')" aria-label="Attach">📎</button>
 <button class="tq-send" id="dmSendBtn" onclick="tqDmSendOrMic()" aria-label="Send">🎤</button></div>
 <div style="color:#8fa58f;font-size:12px;padding:6px 4px 0">🔒 ${dmMode==='owner'&&!isOwner?'Nobody else can read your messages here.':'Only you and this person can read this chat.'}</div></div>`);
 const ta=$('dmText');
 ta.addEventListener('input',()=>{ta.style.height='auto';ta.style.height=Math.min(130,ta.scrollHeight)+'px';
  $('dmSendBtn').textContent=ta.value.trim()?'➤':'🎤';dmTyping();});
 ta.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&matchMedia('(pointer:fine)').matches){e.preventDefault();tqDmSend();}});
 ta.addEventListener('focus',()=>$('tqEmoji')?.classList.remove('open'));
 const load=async(first)=>{try{
   const j=dmMode==='p2p'
     ?await api('p2p_thread',dmThreadId?{thread_id:dmThreadId}:{user_id:userId})
     :await api('dm_thread',dmThreadId?{thread_id:dmThreadId}:{});
   dmThreadId=j.thread_id;dmOther=j.other;dmSeen=j.seen||[];
   if(dmMode==='owner')ownerInfo={...ownerInfo,claimed:j.claimed,is_owner:j.is_owner};
   const nm=$('dmName');
   if(nm)nm.textContent=dmMode==='p2p'?(j.other?j.other.name:'Private chat')
     :(isOwner?(j.other?j.other.name+(j.self_thread?' (you)':''):'Private chat') :'مدیر مدرسه · '+MGR_NAME);
   const av=$('dmAv');if(av&&j.other)av.innerHTML=avatar(j.other.name,j.other.avatar,44,isOnline(j.other));
   const sub=$('dmSub');
   if(sub){const typing=dmOtherTyping();
    sub.textContent=typing?'typing…':(j.other?('🔒 '+(j.other.username?'@'+j.other.username+' · ':'')+lastSeen(j.other)):'🔒 Private');}
   const sig=JSON.stringify(j.messages.map(m=>[m.id,m.edited,m.deleted,(m.reactions||[]).length]));
   if(first||sig!==dmOpen._sig){dmOpen._sig=sig;
    const temps=dmMsgs.filter(m=>m.pending||m.failed);
    dmMsgs=j.messages;
    for(const t of temps)if(!dmMsgs.some(m=>m.cid&&m.cid===t.cid))dmMsgs.push(t);
    dmMsgs.sort((a,b)=>new Date(a.created_at)-new Date(b.created_at));
    const box=$('dmMsgs');const far=box&&box.scrollHeight-box.scrollTop-box.clientHeight>240;
    renderDm();if(far&&!first)markNewBelow('dmDown',1);}
   else if(dmSeen.length)renderDmTicks();
  }catch(e){if(first)toast('Private chat could not load');}};
 load(true);dmPollT=setInterval(()=>load(false),2500);}
function dmOtherTyping(){const now=Date.now();
 if(dmMode==='p2p')return dmSeen.some(r=>+r.user_id!==+me.id&&r.typing_until&&new Date(r.typing_until)>now);
 const who=(ownerInfo&&ownerInfo.is_owner)?'user':'owner';
 return dmSeen.some(r=>r.who===who&&r.typing_until&&new Date(r.typing_until)>now);}
let dmTypingAt=0;
function dmTyping(){if(Date.now()-dmTypingAt<4000)return;dmTypingAt=Date.now();
 const a=dmMode==='p2p'?'p2p_typing':'dm_typing';
 api(a,dmThreadId?{thread_id:dmThreadId}:{}).catch(()=>{});}
function dmTicks(m){if(+m.sender!==+me.id)return '';
 let seen=false;
 if(dmMode==='p2p')seen=dmSeen.some(r=>+r.user_id!==+me.id&&+r.last_id>=+m.id);
 else{const who=(ownerInfo&&ownerInfo.is_owner)?'user':'owner';
  seen=dmSeen.some(r=>r.who===who&&+r.last_id>=+m.id);}
 return seen?' <span class="tq-tick">✓✓</span>':' ✓';}
function renderDmTicks(){/* cheap refresh of ticks without losing scroll/selection */
 document.querySelectorAll('[data-dmtick]').forEach(el=>{const m=dmMsgs.find(x=>x.id==el.dataset.dmtick);
  if(m)el.innerHTML=dmTicks(m);});}
function renderDm(){const box=$('dmMsgs');if(!box)return;
 const near=box.scrollHeight-box.scrollTop-box.clientHeight<180;let lastDay='',lastSender=null,lastTime=0;
 const unreadStart=dmUnreadAtOpen>0?dmMsgs.filter(m=>+m.sender!==+me.id).slice(-dmUnreadAtOpen)[0]?.id:null;
 box.innerHTML=dmMsgs.map(m=>{const mine=+m.sender===+me.id;const day=dayLabel(m.created_at);
  const divider=m.id===unreadStart?'<div class="tq-unread-div">Unread messages</div>':'';
  const head=day!==lastDay?`<div class="tq-day">${day}</div>`:'';lastDay=day;
  const grouped=lastSender==m.sender&&(new Date(m.created_at)-lastTime)<300000;lastSender=m.sender;lastTime=new Date(m.created_at);
  const rep=m.reply_to?dmMsgs.find(x=>x.id==m.reply_to):null;
  const reacts={};(m.reactions||[]).forEach(r=>reacts[r.emoji]=(reacts[r.emoji]||0)+1);
  const whoName=dmMode==='owner'&&m.from_owner?ownerInfo.owner_name+' 🕌':m.sender_name;
  return head+divider+`<div class="tq-line ${mine?'mine':''}" id="tqdm-${m.id}"><span class="tq-swipe-ico">↩</span>
   ${!mine?`<span class="tq-tap" style="width:32px;flex:0 0 32px" onclick="tqPersonById(${m.sender})">${grouped?'':avatar(m.sender_name,m.sender_avatar,32)}</span>`:''}
   <div class="tq-b" oncontextmenu="event.preventDefault();tqDmMsgMenu(${m.id})">
   <button class="tq-menu-btn" onclick="tqDmMsgMenu(${m.id})" aria-label="Message options">⌄</button>
   ${!mine&&!grouped?`<div class="who" style="color:hsl(${hue(m.sender_name)},70%,72%)">${esc(whoName)}</div>`:''}
   ${rep?`<div class="tq-quote" onclick="tqDmJump(${rep.id})"><b>${esc(rep.sender_name||'')}</b><br>${esc(rep.deleted?'Deleted message':(rep.kind&&rep.kind!=='text'?rep.kind:String(rep.body||'').slice(0,90)))}</div>`:''}
   ${bodyHtml(m)}<span class="tq-meta">${m.edited?'edited · ':''}${clock(m.created_at)}<span data-dmtick="${m.id}">${m.pending?' 🕐':m.failed?' <span class="tq-failed" onclick="tqDmRetry('+m.id+')">failed — tap retry</span>':dmTicks(m)}</span></span>
   ${Object.keys(reacts).length?`<div class="tq-reacts">${Object.entries(reacts).map(([e,n])=>`<span>${e}${n>1?' '+n:''}</span>`).join('')}</div>`:''}
   </div></div>`;}).join('')
  ||`<div class="tq-empty"><div class="big">🕌</div><b>${dmMode==='owner'&&!(ownerInfo&&ownerInfo.is_owner)?'پیام خصوصی به مدیر مدرسه':'No messages yet'}</b><br>${dmMode==='owner'&&!(ownerInfo&&ownerInfo.is_owner)?'پایین بنویسید. فقط مدیر مدرسه · عزت الله متواضع می‌خواند و همین‌جا جواب می‌دهد 🔒':'Write the first kind word below.'}</div>`;
 if(near||box.scrollTop===0)box.scrollTop=box.scrollHeight;bindSwipe(box,'dm');}
window.tqDmJump=id=>{const el=$('tqdm-'+id);if(!el)return toast('Message is not loaded');
 el.scrollIntoView({behavior:'smooth',block:'center'});el.querySelector('.tq-b')?.classList.add('tq-flash');};
window.tqDmSendOrMic=()=>{if($('dmText').value.trim())tqDmSend();else tqRecord('dm');};
function dmClearReply(){dmReply=null;dmEdit=null;const r=$('dmReply');if(r)r.innerHTML='';}
window.tqDmClearReply=dmClearReply;
async function dmSendMedia(kind,data,meta){
 const a=dmMode==='p2p'?'p2p_send':'dm_send';
 const j=await api(a,{...(dmThreadId?{thread_id:dmThreadId}:{}),body:data,kind,meta,reply_to:dmReply,
  cid:(crypto.randomUUID?crypto.randomUUID():Date.now()+'-'+Math.random())});
 dmThreadId=j.thread_id;j.message.sender_name=me.name;j.message.sender_avatar=me.avatar;
 if(!dmMsgs.some(x=>x.id===j.message.id))dmMsgs.push(j.message);
 dmClearReply();renderDm();const box=$('dmMsgs');if(box)box.scrollTop=box.scrollHeight;}
window.tqDmSend=async function(){const ta=$('dmText'),t=ta.value.trim();if(!t)return;
 ta.value='';ta.style.height='auto';$('dmSendBtn').textContent='🎤';
 try{
  if(dmEdit){const id=dmEdit;
   await api(dmMode==='p2p'?'p2p_edit':'dm_edit',{...(dmThreadId?{thread_id:dmThreadId}:{}),id,body:t});
   const m=dmMsgs.find(x=>x.id===id);if(m){m.body=t;m.edited=true;}dmClearReply();renderDm(true);}
  else{const a=dmMode==='p2p'?'p2p_send':'dm_send';
   const cid=(crypto.randomUUID?crypto.randomUUID():Date.now()+'-'+Math.random());
   const temp={id:-Date.now(),cid,sender:me.id,sender_name:me.name,sender_avatar:me.avatar,body:t,kind:'text',
    reply_to:dmReply,created_at:new Date().toISOString(),reactions:[],pending:true};
   dmMsgs.push(temp);dmClearReply();renderDm();
   const box=$('dmMsgs');if(box)box.scrollTop=box.scrollHeight;
   try{const j=await api(a,{...(dmThreadId?{thread_id:dmThreadId}:{}),body:t,kind:'text',reply_to:temp.reply_to,cid});
    dmThreadId=j.thread_id;j.message.sender_name=me.name;j.message.sender_avatar=me.avatar;j.message.reactions=[];
    const i=dmMsgs.findIndex(x=>x.cid===cid);if(i>=0)dmMsgs[i]=j.message;
    else if(!dmMsgs.some(x=>x.id===j.message.id))dmMsgs.push(j.message);
    renderDm(true);}
   catch(e2){temp.pending=false;temp.failed=true;renderDm(true);
    toast(e2.message==='blocked'?'You cannot write here':'Message did not send — tap “failed” to retry');return;}}}
 catch(e){ta.value=t;ta.dispatchEvent(new Event('input'));toast('Edit did not save — tap send again');}};
window.tqDmRetry=async tempId=>{const m=dmMsgs.find(x=>x.id===tempId);if(!m)return;m.failed=false;m.pending=true;renderDm(true);
 try{const a=dmMode==='p2p'?'p2p_send':'dm_send';
  const j=await api(a,{...(dmThreadId?{thread_id:dmThreadId}:{}),body:m.body,kind:'text',reply_to:m.reply_to,cid:m.cid});
  dmThreadId=j.thread_id;j.message.sender_name=me.name;j.message.sender_avatar=me.avatar;j.message.reactions=[];
  const i=dmMsgs.findIndex(x=>x.cid===m.cid);if(i>=0)dmMsgs[i]=j.message;renderDm(true);}
 catch(e){m.pending=false;m.failed=true;renderDm(true);}};
window.tqDmMsgMenu=function(id){const m=dmMsgs.find(x=>x.id===id);if(!m||m.deleted)return;const mine=+m.sender===+me.id;
 sheet(`<div class="tq-quick">${['❤️','👍','😂','😮','😢','🤲'].map(e=>`<button onclick="tqDmReact(${id},'${e}')">${e}</button>`).join('')}</div>
 <button class="tq-act" onclick="tqDmReply(${id})">↩️ Reply</button>
 ${(!m.kind||m.kind==='text')?`<button class="tq-act" onclick="tqDmCopy(${id})">📋 Copy text</button>`:''}
 ${mine&&(!m.kind||m.kind==='text')?`<button class="tq-act" onclick="tqDmEdit(${id})">✏️ Edit</button>`:''}
 ${mine?`<button class="tq-act danger" onclick="tqDmDelete(${id})">🗑 Delete for everyone</button>`:''}
 ${!mine?`<button class="tq-act" onclick="tqDmReport(${id})">🚩 Report</button>`:''}`);};
window.tqDmReact=async(id,e)=>{closeSheet();
 try{await api(dmMode==='p2p'?'p2p_react':'dm_react',{...(dmThreadId?{thread_id:dmThreadId}:{}),id,emoji:e});
  const m=dmMsgs.find(x=>x.id===id);const had=(m.reactions||[]).some(r=>r.emoji===e&&+r.user_id===+me.id);
  m.reactions=(m.reactions||[]).filter(r=>+r.user_id!==+me.id);
  if(!had)m.reactions.push({emoji:e,user_id:me.id});renderDm(true);}
 catch(err){toast('Reaction did not save');}};
window.tqDmReply=id=>{closeSheet();dmReply=id;dmEdit=null;const m=dmMsgs.find(x=>x.id===id);
 $('dmReply').innerHTML=`<div class="tq-replybar">↩️<span class="tq-grow"><b>Reply to ${esc(m.sender_name||'')}</b><br>${esc(m.kind&&m.kind!=='text'?m.kind:String(m.body||'').slice(0,80))}</span>
 <button class="tq-icon" onclick="tqDmClearReply()">✕</button></div>`;$('dmText').focus();};
window.tqDmCopy=async id=>{closeSheet();try{await navigator.clipboard.writeText(dmMsgs.find(x=>x.id===id).body);toast('Copied ✓');}catch(e){toast('Copy is not allowed here');}};
window.tqDmEdit=id=>{closeSheet();dmEdit=id;dmReply=null;const m=dmMsgs.find(x=>x.id===id);const ta=$('dmText');
 ta.value=m.body;ta.dispatchEvent(new Event('input'));ta.focus();
 $('dmReply').innerHTML=`<div class="tq-replybar">✏️<span class="tq-grow"><b>Edit message</b></span><button class="tq-icon" onclick="tqDmClearReply()">✕</button></div>`;};
window.tqDmDelete=id=>popup({icon:'🗑',danger:true,title:'Delete for everyone?',msg:'Both of you will see “This message was deleted”.',ok:'Delete for everyone',cancel:'Cancel',onOk:()=>tqDmDeleteGo(id)});
window.tqDmDeleteGo=async id=>{closeSheet();
 try{await api(dmMode==='p2p'?'p2p_delete':'dm_delete',{...(dmThreadId?{thread_id:dmThreadId}:{}),id});
  const m=dmMsgs.find(x=>x.id===id);if(m){m.deleted=true;m.body='';}renderDm(true);}
 catch(e){toast('Could not delete');}};
window.tqDmReport=async id=>{closeSheet();
 try{if(dmMode==='p2p')await api('p2p_report',{thread_id:dmThreadId,id,reason:'user report'});
  toast('Report saved. Thank you.');}catch(e){toast('Report did not save');}};
window.tqDmMenu=()=>{const u=dmOther||{};
 sheet(`<div style="text-align:center">${avatar(u.name||'?',u.avatar,84,isOnline(u))}
 <h2 style="margin:10px 0 0">${esc(u.name||'Private chat')}</h2>
 ${u.username?`<div class="tq-user">@${esc(u.username)}</div>`:''}
 <p style="color:#a9bfa9">${esc(u.bio||'')}<br>${lastSeen(u)}</p>
 <p class="tq-hint">🔒 Email and phone are private and never shown.</p></div>
 <input class="tq-field" id="dmQ" placeholder="Search in this chat" oninput="tqDmSearch(this.value)">
 <div id="dmResults"></div>
 <button class="tq-act danger" onclick="tqDmBlock()">⛔ Block this person</button>
 <button class="tq-btn ghost" onclick="tqSheetClose()">Close</button>`);};
window.tqDmSearch=q=>{q=String(q||'').trim().toLowerCase();const el=$('dmResults');if(!el)return;
 if(q.length<2){el.innerHTML='';return;}
 const hits=dmMsgs.filter(m=>(!m.kind||m.kind==='text')&&!m.deleted&&String(m.body||'').toLowerCase().includes(q)).slice(-30).reverse();
 el.innerHTML=hits.map(m=>`<button class="tq-act" onclick="tqSheetClose();tqDmJump(${m.id})"><span class="tq-grow"><b>${esc(m.sender_name||'')}</b> · ${clock(m.created_at)}<br><span dir="auto">${esc(String(m.body).slice(0,110))}</span></span></button>`).join('')
  ||'<p style="color:#a9bfa9;padding:8px">Nothing found in loaded messages.</p>';};
window.tqDmBlock=()=>popup({icon:'⛔',danger:true,title:'Block this person?',msg:'دیگر نمی‌تواند به صندوق مدیر مدرسه پیام بدهد.',ok:'Block',cancel:'Cancel',onOk:()=>tqDmBlockGo()});
window.tqDmBlockGo=async()=>{closeSheet();try{await api(dmMode==='p2p'?'p2p_block':'dm_block',{thread_id:dmThreadId});toast('Blocked');if(dmMode==='p2p')groupList();else dmInbox();}catch(e){toast('Could not block');}};
// ---- Voice call: WebRTC mesh, signaling through the group API. Rings only while app is open. ----
let inCall=false,callId=null,localStream=null,peers={},callPollT=null,callStart=0,callTimerT=null,muted=false,signalAfter=0,callParts=[];
window.tqStartCall=async function(){if(inCall)return;
 try{localStream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}});}
 catch(e){return toast('Microphone is not allowed — allow it to call');}
 try{const j=await api('call_start',{group_id:cur.id});callId=j.call.id;inCall=true;muted=false;signalAfter=0;callStart=Date.now();
  callParts=[{id:me.id,name:me.name,avatar:me.avatar}];showCall('Connecting…');
  clearInterval(callPollT);callPollT=setInterval(callPoll,1000);callPoll();
  clearInterval(callTimerT);callTimerT=setInterval(()=>{const el=$('tqCallTime');if(el){const s=Math.floor((Date.now()-callStart)/1000);
   el.textContent=Math.floor(s/60)+':'+String(s%60).padStart(2,'0');}},1000);}
 catch(e){localStream?.getTracks().forEach(t=>t.stop());toast('Call could not start');}};
function showCall(status){document.querySelectorAll('.tq-call').forEach(x=>x.remove());
 const d=document.createElement('div');d.className='tq-call';d.id='tqCall';
 d.innerHTML=`<div style="font-size:40px">📞</div><h2>${esc(cur.name)}</h2>
 <div class="st" id="tqCallStatus">${esc(status)}</div><div class="st" id="tqCallTime">0:00</div>
 <div class="tq-tiles" id="tqTiles"></div>
 <div class="tq-callbtns">
 <button id="tqMute" onclick="tqMute()" aria-label="Mute">🎤</button>
 <button onclick="tqSpeaker()" aria-label="Speaker">🔊</button>
 <button class="end" onclick="tqEndCall()" aria-label="End call">📞</button></div>
 <p style="color:#8fa58f;font-size:13px;max-width:420px">Voice only. The call rings people who have the app open. On some strict networks the voice may not connect.</p>
 <div id="tqAudios"></div>`;
 document.body.appendChild(d);renderTiles();}
function renderTiles(){const t=$('tqTiles');if(!t)return;
 t.innerHTML=callParts.map(u=>`<div class="tq-tile">${avatar(u.name,u.avatar,72,true)}
 <div class="nm">${esc(u.name)}${u.id==me.id?' (you)':''}</div><div class="lv">${u.id==me.id?(muted?'muted':'your microphone'):(peers[u.id]?.connected?'connected':'connecting…')}</div></div>`).join('')
 ||'<div class="tq-tile">Waiting…</div>';
 const st=$('tqCallStatus');if(st)st.textContent=callParts.length>1?callParts.length+' people in the call':'Waiting for others to join…';}
function makePeer(uid){if(peers[uid])return peers[uid];
 const pc=new RTCPeerConnection({iceServers:[{urls:'stun:stun.l.google.com:19302'},{urls:'stun:stun.cloudflare.com:3478'}]});
 const entry={pc,connected:false,polite:+me.id<+uid,making:false};peers[uid]=entry;
 localStream.getTracks().forEach(tr=>pc.addTrack(tr,localStream));
 pc.onicecandidate=e=>{if(e.candidate)signal(uid,'ice',JSON.stringify(e.candidate));};
 pc.ontrack=e=>{entry.connected=true;let a=$('tqAudio-'+uid);
  if(!a){a=document.createElement('audio');a.id='tqAudio-'+uid;a.autoplay=true;a.playsInline=true;$('tqAudios').appendChild(a);}
  a.srcObject=e.streams[0];a.play().catch(()=>{});renderTiles();};
 pc.onconnectionstatechange=()=>{entry.connected=pc.connectionState==='connected';renderTiles();
  if(['failed','disconnected','closed'].includes(pc.connectionState)&&inCall)setTimeout(()=>{if(peers[uid]===entry&&pc.connectionState!=='connected'){try{pc.restartIce();}catch(e){}}},2500);};
 pc.onnegotiationneeded=async()=>{try{entry.making=true;await pc.setLocalDescription();
   signal(uid,'offer',JSON.stringify(pc.localDescription));}catch(e){}finally{entry.making=false;}};
 return entry;}
function signal(to,kind,payload){api('call_signal',{group_id:cur.id,call_id:callId,to_user:to,kind,payload}).catch(()=>{});}
async function callPoll(){if(!inCall)return;try{const j=await api('call_poll',{group_id:cur.id,call_id:callId,after:signalAfter});
 callParts=j.participants||callParts;
 for(const u of callParts)if(u.id!=me.id&&!peers[u.id])makePeer(u.id);
 for(const uid of Object.keys(peers))if(!callParts.some(u=>u.id==uid)){peers[uid].pc.close();delete peers[uid];$('tqAudio-'+uid)?.remove();}
 for(const s of j.signals||[]){signalAfter=Math.max(signalAfter,s.id);const entry=makePeer(s.from_user),pc=entry.pc;
  try{if(s.kind==='offer'){const offer=JSON.parse(s.payload);
    const collision=entry.making||pc.signalingState!=='stable';
    if(collision&&!entry.polite)continue;
    if(collision)await Promise.all([pc.setLocalDescription({type:'rollback'}),pc.setRemoteDescription(offer)]);
    else await pc.setRemoteDescription(offer);
    await pc.setLocalDescription();signal(s.from_user,'answer',JSON.stringify(pc.localDescription));}
   else if(s.kind==='answer'){if(pc.signalingState!=='stable')await pc.setRemoteDescription(JSON.parse(s.payload));}
   else if(s.kind==='ice'){await pc.addIceCandidate(JSON.parse(s.payload)).catch(()=>{});}}
  catch(e){}}
 if(j.call&&!j.call.active)return tqEndCall(true);
 renderTiles();}catch(e){}}
window.tqMute=()=>{muted=!muted;localStream?.getAudioTracks().forEach(t=>t.enabled=!muted);
 const b=$('tqMute');if(b){b.textContent=muted?'🔇':'🎤';b.classList.toggle('on',muted);}renderTiles();};
window.tqSpeaker=async()=>{const audios=document.querySelectorAll('#tqAudios audio');
 if(!audios.length)return toast('No voice yet');
 let done=false;for(const a of audios){if(a.setSinkId){try{await a.setSinkId('');done=true;}catch(e){}}}
 toast(done?'Speaker route refreshed 🔊':'Your phone chooses the speaker itself');};
window.tqEndCall=async function(remote){if(!inCall)return;inCall=false;
 clearInterval(callPollT);clearInterval(callTimerT);
 Object.values(peers).forEach(p=>{try{p.pc.close();}catch(e){}});peers={};
 localStream?.getTracks().forEach(t=>t.stop());localStream=null;
 $('tqCall')?.remove();
 if(callId&&cur)api('call_leave',{group_id:cur.id,call_id:callId}).catch(()=>{});
 callId=null;callParts=[];toast(remote?'Call ended':'You left the call');poll();};
// ---- Stage B channel UI (Telegram-style broadcast) ----
const CH_EMOJI=['🤲','❤️','👍'];
function chReactCounts(p){const c={};(p.reactions||[]).forEach(r=>c[r.emoji]=(c[r.emoji]||0)+1);return c;}
function chMyReact(p){const r=(p.reactions||[]).find(x=>+x.user_id===+me.id);return r?r.emoji:null;}
window.tqChannelOpen=async function(highlightId){
 if(window.tqNavPush)tqNavPush('thread',()=>groupList());
 clearInterval(listT);clearInterval(pollT);clearInterval(dmPollT);clearInterval(chPollT);
 cur=null;chOpenFlag=true;chEdit=null;chPhoto=null;activeText='chText';
 if(!channel){try{channel=(await api('channel_info')).channel;}catch(e){}}
 const ch=channel||{name:'دارالحفاظ تفهیم القرآن',handle:'tafhimul_quran',subscribers:0};
 shell(`<div class="tq-top"><button class="tq-icon" onclick="tqBack()" aria-label="Back">←</button>
 <span class="tq-tap" onclick="tqChannelInfo()"><span class="tq-avw" style="--s:44px"><img class="tq-ava" src="${ch.photo||'assets/logo.png'}" alt=""></span></span>
 <div class="tq-grow tq-tap" onclick="tqChannelInfo()"><div style="font-weight:800;font-size:17px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">📣 ${esc(ch.name)}</div>
 <div class="sub" id="chSub">${ch.subscribers} subscribers · @${esc(ch.handle)}</div></div>
 <button class="tq-icon" onclick="tqChannelSearchSheet()" aria-label="Search posts">🔍</button>
 <button class="tq-icon" onclick="tqChannelInfo()" aria-label="Channel info">⋯</button></div>
 <div id="chPin"></div>
 <div class="tq-msgs" id="chMsgs" onscroll="tqScrollBtn(this,'chDown')"><div class="tq-empty">Loading channel…</div></div>
 <button class="tq-scrolldown" id="chDown" onclick="tqGoDown('chMsgs','chDown')" aria-label="Go to newest">↓</button>
 <div id="chBottom"></div>`);
 const load=async(first)=>{try{
   const j=await api(first?'channel_open':'channel_poll');
   channel=j.channel;chAdmins=j.admins||[];
   const sig=JSON.stringify(j.posts.map(p=>[p.id,p.edited,p.pinned,p.views,(p.reactions||[]).length,channel.can_post,channel.joined,channel.muted,channel.subscribers]));
   if(first||sig!==tqChannelOpen._sig){tqChannelOpen._sig=sig;chPosts=j.posts;renderChannel(first,highlightId);}
  }catch(e){if(first)toast('Channel could not load');}};
 await load(true);chPollT=setInterval(()=>{if(chOpenFlag&&!document.hidden)load(false);},9000);};
function renderChannel(first,highlightId){
 const sub=$('chSub');if(sub)sub.textContent=channel.subscribers+' subscribers · @'+channel.handle+(channel.muted?' · muted 🔕':'');
 const pinned=chPosts.find(p=>p.pinned);
 const pin=$('chPin');if(pin)pin.innerHTML=pinned?`<div class="tq-pinbar" onclick="tqChJump(${pinned.id})">📌 <span class="tq-grow" dir="auto" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(String(pinned.body||'📷 Photo').slice(0,90))}</span></div>`:'';
 const box=$('chMsgs');if(!box)return;
 const far=box.scrollHeight-box.scrollTop-box.clientHeight>240;
 let lastDay='';
 box.innerHTML=chPosts.length?chPosts.map(p=>{
  const day=dayLabel(p.created_at);const dayHtml=day!==lastDay?`<div class="tq-day">${day}</div>`:'';lastDay=day;
  const c=chReactCounts(p),mine=chMyReact(p);
  return dayHtml+`<article class="tq-chpost" id="chp-${p.id}">
   <div style="display:flex;align-items:center;gap:8px"><span class="chname">📣 ${esc(channel.name)}</span>
   ${p.pinned?'<span class="tq-badge">📌 pinned</span>':''}
   <button class="tq-menu-btn" style="position:static;margin-left:auto" onclick="tqChMenu(${p.id})" aria-label="Post options">⋯</button></div>
   ${p.photo?`<img src="${p.photo}" alt="Channel photo" onclick="tqPhoto(this.src)">`:''}
   ${p.body?`<div class="txt" dir="auto" style="white-space:pre-wrap;line-height:1.65;font-size:15.5px">${esc(p.body)}</div>`:''}
   <div class="tq-chfoot">${CH_EMOJI.map(e=>`<button class="tq-chreact ${mine===e?'mine':''}" onclick="tqChReact(${p.id},'${e}')">${e}${c[e]?' '+c[e]:''}</button>`).join('')}
   <span class="tq-chviews">👁 ${p.views||0} · ${clock(p.created_at)}${p.edited?' · edited':''}</span></div></article>`;}).join('')
  :`<div class="tq-empty"><div class="big">📣</div><b>No posts yet</b><br>${channel.owner_claimed?'The first post is coming soon, in shaa Allah.':'اولین پست وقتی حساب مدیر مدرسه آماده شود می‌آید.'}</div>`;
 renderChBottom();
 if(highlightId){const el=$('chp-'+highlightId);if(el){el.scrollIntoView({block:'center'});el.classList.add('tq-flash');}}
 else if(first||!far)box.scrollTop=box.scrollHeight;
 else markNewBelow('chDown',1);}
function renderChBottom(){const b=$('chBottom');if(!b||!channel)return;
 if(channel.can_post){b.innerHTML=`<div class="tq-compose"><div id="chEditBar"></div><div id="chPhotoBar"></div>
  <div class="tq-bar"><button class="tq-icon" onclick="document.getElementById('chFile').click()" aria-label="Attach photo">📎</button>
  <input id="chFile" type="file" accept="image/*" hidden onchange="tqChPickPhoto(this)">
  <textarea class="tq-input" id="chText" rows="1" placeholder="Post to channel…" dir="auto"></textarea>
  <button class="tq-send" id="chSendBtn" onclick="tqChPost()" aria-label="Post">➤</button></div>
  <div style="color:#8fa58f;font-size:12px;padding:6px 4px 0">📣 فقط مدیر مدرسه و ادمین‌ها پست می‌کنند · photo max 200 KB · comments are off</div></div>`;
  const ta=$('chText');ta.addEventListener('input',()=>{ta.style.height='auto';ta.style.height=Math.min(130,ta.scrollHeight)+'px';});
  ta.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&matchMedia('(pointer:fine)').matches){e.preventDefault();tqChPost();}});}
 else if(!channel.joined){b.innerHTML=`<div class="tq-joinbar"><button onclick="tqChJoin()">JOIN CHANNEL</button></div>`;}
 else{b.innerHTML=`<div class="tq-joinbar"><button class="ghost" onclick="tqChMute()">${channel.muted?'UNMUTE 🔔':'MUTE 🔕'}</button>
  <button class="ghost" onclick="tqChannelInfo()">Channel info</button></div>`;}}
window.tqChJump=id=>{const el=$('chp-'+id);if(!el)return toast('Post is not loaded');
 el.scrollIntoView({behavior:'smooth',block:'center'});el.classList.add('tq-flash');setTimeout(()=>el.classList.remove('tq-flash'),1500);};
window.tqChJoin=async()=>{try{channel=(await api('channel_join')).channel;toast('Joined channel 📣');tqChannelOpen();}catch(e){toast('Could not join');}};
window.tqChLeave=()=>popup({icon:'📣',danger:true,title:'Leave channel?',msg:'You can join again any time.',ok:'Leave channel',cancel:'Stay',onOk:()=>tqChLeaveGo()});
window.tqChLeaveGo=async()=>{closeSheet();try{channel=(await api('channel_leave')).channel;toast('Left channel');tqChannelOpen();}catch(e){toast('Could not leave');}};
window.tqChMute=async()=>{try{channel=(await api('channel_mute',{muted:!channel.muted})).channel;
 toast(channel.muted?'Channel muted 🔕':'Channel unmuted 🔔');renderChannel(false);}catch(e){toast('Could not change mute');}};
async function shrinkChannelPhoto(file){for(const [px,q] of [[1280,.82],[1024,.72],[800,.6],[640,.5]]){
 const d=await shrinkImage(file,px,q);if(d.length*3/4<=200000)return d;}return shrinkImage(file,512,.42);}
window.tqChPickPhoto=async inp=>{const f=inp.files[0];if(!f)return;
 try{chPhoto=await shrinkChannelPhoto(f);
  const bar=$('chPhotoBar');if(bar)bar.innerHTML=`<div class="tq-replybar"><img src="${chPhoto}" style="width:52px;height:52px;object-fit:cover;border-radius:10px">
  <span class="tq-grow">Photo ready (small, under 200 KB) — write a caption and post</span>
  <button class="tq-icon" onclick="chPhoto=null;document.getElementById('chPhotoBar').innerHTML=''" aria-label="Remove photo">✕</button></div>`;
  $('chText')?.focus();}catch(e){toast('Photo could not be prepared');}};
window.tqChPost=async()=>{const ta=$('chText');if(!ta)return;const body=ta.value.trim();
 if(chEdit){if(!body)return;try{await api('channel_edit',{id:chEdit,body});chEdit=null;toast('Post edited ✓');tqChannelOpen();}
  catch(e){toast('Edit failed');}return;}
 if(!body&&!chPhoto)return toast('Write something or attach a photo');
 const btn=$('chSendBtn');btn.disabled=true;
 try{await api('channel_post',{body,photo:chPhoto,cid:Date.now()+'-'+Math.random()});
  chPhoto=null;toast('Posted to channel 📣');tqChannelOpen();}
 catch(e){btn.disabled=false;toast(e.message==='photo-big'?'Photo too big — maximum 200 KB':e.message==='channel-posters-only'?'فقط مدیر مدرسه و ادمین‌ها پست می‌کنند':'Post failed — try again');}};
window.tqChReact=async(id,e)=>{if(!channel.joined)return toast('Join the channel first 📣');
 try{await api('channel_react',{id,emoji:e});
  const p=chPosts.find(x=>x.id===id);if(p){const was=chMyReact(p);
   p.reactions=(p.reactions||[]).filter(r=>+r.user_id!==+me.id);
   if(was!==e)p.reactions.push({emoji:e,user_id:me.id});}
  renderChannel(false);}catch(err){toast('Reaction failed');}};
window.tqChMenu=id=>{const p=chPosts.find(x=>x.id===id);if(!p)return;
 const mine=+p.author===+me.id;
 sheet(`<h2>Channel post</h2>
 <button class="tq-act" onclick="tqChShare(${id})">🔗 Share / copy post link</button>
 ${p.body?`<button class="tq-act" onclick="tqChCopy(${id})">📋 Copy text</button>`:''}
 ${channel.can_post?`<button class="tq-act" onclick="tqChPin(${id},${p.pinned?'false':'true'})">📌 ${p.pinned?'Unpin':'Pin'} post</button>`:''}
 ${mine?`<button class="tq-act" onclick="tqChEdit(${id})">✏️ Edit post</button>`:''}
 ${(mine||channel.is_owner)?`<button class="tq-act danger" onclick="tqChDelete(${id})">🗑️ Delete post</button>`:''}
 <button class="tq-act" onclick="tqSheetClose()">Close</button>`);};
window.tqChCopy=async id=>{closeSheet();try{await navigator.clipboard.writeText(chPosts.find(x=>x.id===id).body);toast('Copied ✓');}catch(e){toast('Copy is not allowed here');}};
window.tqChShare=async id=>{closeSheet();const url=location.origin+location.pathname+'?channel=1&post='+id;
 try{if(navigator.share){await navigator.share({title:channel.name,text:'📣 '+channel.name,url});return;}}catch(e){}
 try{await navigator.clipboard.writeText(url);toast('Post link copied 🔗');}catch(e){popup({icon:'🔗',title:'Copy this link',msg:url,ok:'OK'});}};
window.tqChPin=async(id,pinned)=>{closeSheet();try{await api('channel_pin',{id,pinned});toast(pinned?'Pinned 📌':'Unpinned');tqChannelOpen();}
 catch(e){toast('Pin failed');}};
window.tqChEdit=id=>{closeSheet();chEdit=id;const p=chPosts.find(x=>x.id===id);
 renderChBottom();const ta=$('chText');if(ta){ta.value=p.body||'';ta.focus();}
 const bar=$('chEditBar');if(bar)bar.innerHTML=`<div class="tq-replybar"><span class="tq-grow">✏️ Editing post</span>
 <button class="tq-icon" onclick="chEdit=null;tqChannelOpen()" aria-label="Cancel edit">✕</button></div>`;};
window.tqChDelete=id=>popup({icon:'🗑',danger:true,title:'Delete this post?',msg:'Subscribers will no longer see it.',ok:'Delete post',cancel:'Cancel',onOk:()=>tqChDeleteGo(id)});
window.tqChDeleteGo=async id=>{closeSheet();try{await api('channel_delete',{id});toast('Post deleted');tqChannelOpen();}
 catch(e){toast('Delete failed');}};
window.tqChannelSearchSheet=()=>sheet(`<h2>Search channel posts</h2>
 <input class="tq-field" id="chQ" placeholder="Search words…" dir="auto" oninput="tqChSearch(this.value)">
 <div id="chResults"><p style="color:#a9bfa9">Type to search posts.</p></div>
 <button class="tq-btn ghost" onclick="tqSheetClose()">Close</button>`);
let chSearchT=null;
window.tqChSearch=q=>{clearTimeout(chSearchT);q=String(q||'').trim();
 chSearchT=setTimeout(async()=>{const el=$('chResults');if(!el)return;
  if(q.length<2){el.innerHTML='<p style="color:#a9bfa9">Type at least 2 letters.</p>';return;}
  try{const posts=(await api('channel_search',{q})).posts||[];
   el.innerHTML=posts.length?posts.map(p=>`<button class="tq-act" onclick="tqSheetClose();tqChJump(${p.id})">
    <span class="tq-grow"><span dir="auto">${esc(String(p.body||'📷 Photo').slice(0,90))}</span>
    <br><small style="color:#8fa58f">${dayLabel(p.created_at)} · 👁 ${p.views||0}</small></span></button>`).join('')
    :'<p style="color:#a9bfa9">No posts found.</p>';}
  catch(e){el.innerHTML='<p style="color:#a9bfa9">Search failed.</p>';}},350);};
window.tqChannelInfo=async()=>{try{const j=await api('channel_open');channel=j.channel;chAdmins=j.admins||[];}catch(e){}
 const ch=channel;
 sheet(`<div style="text-align:center"><span class="tq-avw" style="--s:104px"><img class="tq-ava" src="${ch.photo||'assets/logo.png'}" alt=""></span>
 <h2 style="margin:12px 0 0">📣 ${esc(ch.name)}</h2>
 <div class="tq-user" style="font-size:16px">@${esc(ch.handle)}</div>
 <div style="color:#a9bfa9;margin-top:4px">${ch.subscribers} subscribers</div>
 ${ch.bio?`<p class="tq-prof-bio" dir="auto">${esc(ch.bio)}</p>`:''}
 <p class="tq-hint" dir="auto">مدیر مدرسه · عزت الله متواضع</p><p class="tq-hint">مدیر مدرسه و ادمین‌ها پست می‌کنند · شاگردان می‌خوانند و واکنش می‌دهند 🤲❤️👍 · comments are off for now</p></div>
 ${ch.joined?`<button class="tq-btn ghost" onclick="tqSheetClose();tqChMute()">${ch.muted?'🔔 Unmute channel':'🔕 Mute channel'}</button>`
  :'<button class="tq-btn" onclick="tqSheetClose();tqChJoin()">JOIN CHANNEL</button>'}
 ${ch.is_owner?'':'<button class="tq-btn" onclick="tqSheetClose();tqAskOwner()">🕌 پیام به مدیر مدرسه · عزت الله متواضع</button>'}
 <button class="tq-btn ghost" onclick="tqChShareChannel()">🔗 Share channel link</button>
 <button class="tq-btn ghost" onclick="tqChannelSearchSheet()">🔍 Search posts</button>
 <div class="tq-sect">Admins</div>
 <div class="tq-member">${avatar(MGR_NAME,ownerInfo&&ownerInfo.owner?ownerInfo.owner.avatar:null,44)}
  <span class="tq-grow"><span class="nm">${esc(MGR_NAME)}</span>
  <div class="sub">@tafhimulquran · مدیر مدرسه 🕌</div></span></div>
 ${chAdmins.map(u=>`<div class="tq-member"><span class="tq-tap" onclick="tqPersonById(${u.id})">${avatar(u.name,u.avatar,44)}</span>
  <span class="tq-grow"><span class="nm">${esc(u.name)}</span><div class="sub">@${esc(u.username||'')} · admin ⭐</div></span>
  ${ch.is_owner?`<button class="tq-icon" onclick="tqChAdminRemove(${u.id})" aria-label="Remove admin">✕</button>`:''}</div>`).join('')}
 ${ch.is_owner?`<div class="tq-sect">Add admin (can post)</div>
  <input class="tq-field" id="chAdminUser" placeholder="@username of admin" autocapitalize="none" spellcheck="false">
  <button class="tq-btn" onclick="tqChAdminAdd()">Make admin ⭐</button>`:''}
 ${ch.can_post?`<div class="tq-sect">Edit channel</div>
  <input class="tq-field" id="chName" value="${esc(ch.name)}" dir="auto">
  <textarea class="tq-field" id="chBio" rows="2" maxlength="300" dir="auto">${esc(ch.bio||'')}</textarea>
  <label style="color:#a9bfa9;font-size:14px">Channel photo (optional)<input class="tq-field" id="chPhotoFile" type="file" accept="image/*"></label>
  <button class="tq-btn" onclick="tqChSaveInfo()">Save channel</button>`:''}
 ${ch.joined?'<button class="tq-btn danger" onclick="tqChLeave()">Leave channel</button>':''}
 <button class="tq-btn ghost" onclick="tqSheetClose()">Close</button>`);};
window.tqChShareChannel=async()=>{closeSheet();const url=location.origin+location.pathname+'?channel=1';
 try{if(navigator.share){await navigator.share({title:channel.name,text:'📣 '+channel.name+' @'+channel.handle,url});return;}}catch(e){}
 try{await navigator.clipboard.writeText(url);toast('Channel link copied 🔗');}catch(e){popup({icon:'🔗',title:'Copy this link',msg:url,ok:'OK'});}};
window.tqChAdminAdd=async()=>{try{const j=await api('channel_admin_add',{username:$('chAdminUser').value});
 toast(j.admin.name+' is now channel admin ⭐');tqChannelInfo();}
 catch(e){toast(e.message==='no-user'?'No person with that @username':'Could not add admin');}};
window.tqChAdminRemove=async uid=>{try{await api('channel_admin_remove',{user_id:uid});toast('Admin removed');tqChannelInfo();}
 catch(e){toast('Could not remove');}};
window.tqChSaveInfo=async()=>{try{let photo=channel.photo;const f=$('chPhotoFile').files[0];
  if(f)photo=await shrinkAvatar(f);
  channel=(await api('channel_update',{name:$('chName').value,bio:$('chBio').value,photo})).channel;
  toast('Channel saved ✓');closeSheet();tqChannelOpen();}
 catch(e){toast('Save failed');}};
})();
