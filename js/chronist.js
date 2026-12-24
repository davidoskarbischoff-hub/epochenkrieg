/* Der Chronist (`CHR`): Ewald (und manchmal Grimbart) kommentiert normale Partien, nur Darstellung, nur Einzelspieler, Option `OPT.chron`.
   Quellen: Chronik G.chron (Zeitalter, erster Kampf, Helden, Verluste), Zustand der Partie (alle 0,5 s) und Klicks auf dieselbe Figur (`poke`, wer eine Einheit oft anklickt, bekommt Antworten).
   Neuer Spruch: in L eintragen, Texte als Paar [deutsch, englisch]. Ein Satz kommt je Partie nur einmal. */
'use strict';
const CHR=(()=>{
  const X=a=>a[LANG==='en'?1:0],E='ewald',GR='grimbart';
  /* Anlass -> Liste von Sätzen; w = Figur (Standard Ewald) */
  const L={
    start:[['Kapitel eins. Alle sind sehr motiviert. Das notiere ich lieber sofort, es hält nie lange.','Chapter one. Everyone is highly motivated. I had better write that down now, it never lasts.'],
      ['Ein neuer Tag, ein altes Dorf, ein fehlender Löffel. Ich spitze die Feder.','A new day, an old village, a missing spoon. I am sharpening my quill.'],
      ['Es war einmal ein friedliches Tal. Dann kamen wir.','Once upon a time there was a peaceful valley. Then we arrived.']],
    winter:[['Winter. Die Suppe friert ein. Mit einem Löffel wäre das nicht passiert.','Winter. The soup is freezing. With a spoon this would not have happened.']],
    autumn:[['Herbst. Überall Blätter. Ich schreibe auf dem falschen weiter.','Autumn. Leaves everywhere. I keep writing on the wrong ones.']],
    desert:[['Wüste. Viel Sand, wenig Suppe.','Desert. Plenty of sand, little soup.']],
    age1:[['Bronzezeit! Endlich Werkzeug, das beim Verlieren schöner klingt.','Bronze Age! At last, tools that sound nicer when you drop them.']],
    age2:[['Eisenzeit. Härter, schärfer, rostiger. Also wie Oda.','Iron Age. Harder, sharper, rustier. Much like Oda.']],
    age3:[['Mittelalter. Ab jetzt heißt schlechte Laune „Fehde“.','Middle Ages. From now on, a bad mood is called a “feud”.']],
    age4:[['Renaissance! Man malt jetzt sehr schöne Bilder von dem, was man vorher angezündet hat.','Renaissance! We now paint lovely pictures of the things we burnt down earlier.']],
    age5:[['Industriezeit. Tausend Löffel pro Stunde. Keiner davon ist DER Löffel.','Industrial Age. A thousand spoons an hour. None of them is THE spoon.']],
    age6:[['Weltkriegszeit. Ich habe im Museum neue Vitrinen bestellt. Viele.','World war era. I have ordered new display cases for the museum. Many.']],
    foe1:[{w:GR,x:['Bronze! Wir haben BRONZE! Meine Gabel hat jetzt Gewicht!','Bronze! We have BRONZE! My fork has weight now!']}],
    foe2:[{w:GR,x:['EISEN! Vier Zinken! Früher waren es drei! Fortschritt!','IRON! Four prongs! It used to be three! Progress!']}],
    foe3:[{w:GR,x:['Ich bin jetzt Fürst. Das habe ich selbst beschlossen.','I am a prince now. I decided that myself.']}],
    foe4:[{w:GR,x:['Mein Hofmaler sagt, ich sehe gut aus. Mein Hofmaler lebt noch.','My court painter says I look good. My court painter is still alive.']}],
    foe5:[{w:GR,x:['Dampfgabeln! DAMPFGABELN! Ihr werdet staunen!','Steam forks! STEAM FORKS! You will be amazed!']}],
    foe6:[{w:GR,x:['Meine Wissenschaftler haben den Panzer erfunden. Ich wollte einen Toaster.','My scientists have invented the tank. I asked for a toaster.']}],
    war:[['Erster Kampf. Beide Seiten behaupten, die andere habe angefangen. Ich habe zwei Fassungen geschrieben.','First battle. Both sides claim the other one started it. I have written two versions.'],
      ['Es geht los! Ich beobachte aus sicherer Entfernung. Aus sehr sicherer.','Here we go! I am observing from a safe distance. A very safe one.']],
    fall:[['Ein Gebäude weniger. Der Architekt spricht von „offener Bauweise“.','One building less. The architect calls it an “open-plan design”.'],
      ['Das Haus war versichert. Bei Grimbart. Schwierig.','That house was insured. With Grimbart. Awkward.'],
      {w:GR,x:['HA! Das Gebäude stand mir im Weg! Und in der Aussicht!','HA! That building was in my way! And in my view!']}],
    win:[['Ein Gebäude der Gabler ist gefallen. Kein Löffel im Schutt. Ich habe nachgesehen.','A Forker building has fallen. No spoon in the rubble. I checked.'],
      {w:GR,x:['Das war mein LIEBLINGSLAGER!','That was my FAVOURITE storehouse!']},
      ['Schon wieder eins. Grimbarts Maurer verlangt inzwischen Stammkundenrabatt für sich selbst.','Another one. Grimbart’s mason now asks for a loyalty discount.']],
    hero:[['Ein Held! Endlich jemand, dessen Namen ich richtig schreiben muss.','A hero! Finally someone whose name I have to spell correctly.']],
    herofall:[['Ein Held ist gefallen. Ich mache eine ganze Seite dafür frei. Mit Rand.','A hero has fallen. I am giving them a full page. With margins.']],
    site:[['Ein Fund! Es ist kein Löffel. Es ist nie ein Löffel.','A discovery! It is not a spoon. It is never a spoon.']],
    idle:[['Einige Arbeiter stehen herum und nennen es „Planung“.','Some workers are standing around and calling it “planning”.'],
      ['Ich will niemanden verraten, aber da hinten wird sehr professionell nichts getan.','I do not want to snitch, but over there nothing is being done, very professionally.']],
    food:[['Das Lager quillt über vor Essen. Und niemand kann es löffeln. Tragisch.','The stores are overflowing with food. And nobody can spoon it. Tragic.']],
    wood:[['So viel Holz. Man könnte daraus, nur als Beispiel, einen Löffel schnitzen. Aber mich fragt ja keiner.','So much wood. One could, just as an example, carve a spoon. But nobody asks me.']],
    broke:[['Das Lager ist leer. Ich habe die Mäuse gezählt. Sie sind auch enttäuscht.','The stores are empty. I counted the mice. They are disappointed too.']],
    pop:[['Das Dorf ist voll. Ulf schläft jetzt im Korb. Stehend.','The village is full. Ulf now sleeps in a basket. Standing up.']],
    big:[['Vierzig Krieger! So viele Leute habe ich zuletzt beim Suppenfest gesehen.','Forty warriors! I last saw this many people at the soup festival.']],
    hqhit:[['Das Hauptlager brennt! Rettet die Chronik! Und die Leute! Aber vor allem die Chronik!','The town centre is burning! Save the chronicle! And the people! But mostly the chronicle!']],
    ehq:[{w:GR,x:['Aufhören! Ich habe gerade erst durchgewischt!','Stop it! I have only just mopped the floor!']}],
    wonder:[['Ein Weltwunder! Von Weitem sieht es aus wie ein sehr großer Löffelhalter. Zufall.','A wonder of the world! From afar it looks like a very large spoon rest. Coincidence.']],
    wonder1:[{w:GR,x:['Mein Weltwunder! Gebaut für eine GABEL! Neid steht euch nicht!','My wonder! Built for a FORK! Envy does not suit you!']}],
    speed:[['Nicht so hastig! Meine Tinte kommt nicht hinterher!','Not so fast! My ink cannot keep up!']],
    ego:[['Ah, eine Nahaufnahme. Bitte nicht in die Chronik gucken. Da stehen Dinge über Sie.','Ah, a close-up. Please do not peek into the chronicle. It says things about you.']],
    t10:[['Zehn Minuten Geschichte. In meiner Chronik sind das vier Zeilen und ein Kaffeefleck.','Ten minutes of history. In my chronicle that is four lines and a coffee stain.']],
    t20:[['Fragt eigentlich noch jemand nach dem Löffel? Nein? Gut. Weitermachen.','Is anybody still asking about the spoon? No? Good. Carry on.']],
    t30:[['Eine halbe Stunde Krieg wegen Besteck. Meine Mutter hätte uns alle vor die Tür gestellt.','Half an hour of war over cutlery. My mother would have sent us all outside.']],
    t45:[['Ich beginne Band zwei. Band eins war ein Bestseller. Drei Stück.','I am starting volume two. Volume one was a bestseller. Three copies.']],
    /* Ruhige Zeiten, je Zeitalter */
    q0:[['Ulf hat das Rad erfunden. Eckig. Er nennt es „stabil“.','Ulf invented the wheel. Square. He calls it “stable”.'],['Heute wurde das Feuer gelobt. Es hat sich nicht geäußert.','Today the fire was praised. It declined to comment.']],
    q1:[['Der Schmied verkauft jetzt auch Schmuck. Es ist derselbe Nagel, nur teurer.','The smith now sells jewellery. It is the same nail, only dearer.'],['Jemand hat Geld vorgeschlagen. Wir haben gelacht. Dann nach seinem Preis gefragt.','Somebody proposed money. We laughed. Then we asked how much.']],
    q2:[['Ein Philosoph fragte: Was ist ein Löffel? Man hat ihn ins Bergwerk geschickt.','A philosopher asked: what is a spoon? They sent him down the mine.'],['Die neue Straße ist gerade. Der Baumeister nicht mehr.','The new road is straight. Its builder no longer is.']],
    q3:[['Der Barde singt ein Lied über den Löffel. Siebenundvierzig Strophen. Hilfe.','The bard is singing a song about the spoon. Forty-seven verses. Help.'],['Der Ritter hat Rost. Nicht an der Rüstung.','The knight has rust. Not on his armour.']],
    q4:[['Ein Gelehrter behauptet, die Erde sei rund. Wie ein Teller. Fast richtig.','A scholar claims the earth is round. Like a plate. Almost right.'],['Man hat eine Flugmaschine gezeichnet. Der Zeichner hat Höhenangst.','Someone has drawn a flying machine. The artist is afraid of heights.']],
    q5:[['Die Fabrik pfeift zur Pause. Die Fabrik pfeift nie zur Pause. Ich gehe nachsehen.','The factory whistle blows for the break. It never blows for the break. I shall investigate.'],['Es gibt jetzt Fahrpläne. Und damit Verspätung.','We have timetables now. And therefore delays.']],
    q6:[['Das Museum meldet Besucherrekord. Zwei. Einer suchte die Toilette.','The museum reports record attendance. Two. One was looking for the toilet.'],['Der Funkspruch lautete: „Suppe ist fertig.“ Der Feind rätselt seit Tagen.','The radio message read: “Soup is ready.” The enemy has been puzzled for days.']]};
  const END={win:[['Sieg! Der Löffel bleibt verschwunden, aber die Stimmung ist gut.','Victory! The spoon is still missing, but spirits are high.'],['Gewonnen. Ich habe es von Anfang an gewusst und gestern nachgetragen.','We won. I knew it all along and wrote it down yesterday.'],['Die Gabler sind besiegt. Heute gibt es Suppe. Aus der Schüssel, versteht sich.','The Forkers are beaten. Soup tonight. Straight from the bowl, of course.']],
    fast:[['Das ging schnell. Meine Feder ist noch nicht einmal warm.','That was quick. My quill has not even warmed up.']],
    lose:[['Verloren. In der Chronik steht „vorläufig“. Das steht da jedes Mal.','Defeated. The chronicle says “for now”. It always does.'],['Grimbart hat gewonnen. Er feiert gerade. Man hört es leider bis hier.','Grimbart won. He is celebrating. Sadly, we can hear it from here.'],['Kopf hoch. Zehntausend Jahre sind lang, da ist so ein Nachmittag nichts.','Chin up. Ten thousand years are long, one afternoon is nothing.']]};
  /* Antworten beim wiederholten Anklicken */
  const P={
    worker:[['Ja?','Yes?'],['Schon wieder ich?','Me again?'],['Ich habe auch Gefühle. Und Rücken.','I have feelings too. And a bad back.'],['Klick doch mal den da drüben an. Der macht nie was.','Why not click the one over there. He never does anything.'],['Wenn du mich noch einmal anstupst, gründe ich eine Gewerkschaft.','Poke me once more and I will start a union.'],['Gewerkschaft gegründet. Wir streiken. Innerlich.','Union founded. We are on strike. On the inside.']],
    soldier:[['Bereit!','Ready!'],['Immer noch bereit.','Still ready.'],['So bereit war ich noch nie. Können wir jetzt?','I have never been this ready. Shall we?'],['Der Feind steht da drüben. Ich nur hier.','The enemy is over there. I am just here.'],['Man hat mir gesagt, es geht um einen Löffel. Ich dachte, das sei ein Codewort.','They told me it is about a spoon. I thought that was a code word.'],['Ich hatte mich eigentlich als Koch beworben.','I actually applied to be a cook.']],
    ranged:[['Ziel?','Target?'],['Ich treffe alles. Außer Entscheidungen.','I can hit anything. Except on people.'],['Nahkampf ist etwas für Leute ohne Fantasie.','Melee is for people without imagination.'],['Wind von links. Laune von unten.','Wind from the left. Mood from below.']],
    horse:[['Das Pferd sagt Hallo.','The horse says hello.'],['Das Pferd fragt, wer hier das Sagen hat.','The horse is asking who is in charge.'],['Bitte nicht aufs Pferd klicken. Es ist kitzlig.','Please do not click the horse. It is ticklish.'],['Wir reiten jetzt seit Stunden. Wohin, weiß nur das Pferd.','We have been riding for hours. Only the horse knows where.']],
    siege:[['Schwer beladen, leicht reizbar.','Heavily loaded, easily annoyed.'],['Vorsicht. Das Ding hier löst Probleme. Und Mauern.','Careful. This thing solves problems. And walls.'],['Rückwärts einparken können wir nicht.','We cannot reverse-park.']],
    ship:[['Ahoi.','Ahoy.'],['Wer hat eigentlich die Karte? Keiner? Gut.','Who has the map? Nobody? Good.'],['Mir ist schlecht. Seit dem Hafen.','I feel sick. Since the harbour.'],['Das Schiff heißt „Schöpfkelle“. Familiengeschichte.','The ship is called “Ladle”. Family history.']],
    air:[['Wolkig, mit Aussicht auf Ärger.','Cloudy with a chance of trouble.'],['Bitte anschnallen. Wir haben keine Gurte.','Fasten your seat belts. We have none.'],['Von oben sieht alles aus wie Besteck.','From up here everything looks like cutlery.']],
    healer:[['Wo tut es weh?','Where does it hurt?'],['Zwei Kräuter, viel Ruhe und kein Krieg. Ach so.','Two herbs, plenty of rest and no war. Oh, right.'],['Ich kann alles heilen. Außer Dickköpfe.','I can heal anything. Except stubbornness.']],
    scout:[['Ich habe da was gesehen!','I saw something!'],['Es war ein Busch.','It was a bush.'],['Ich habe den ganzen Rand der Karte abgelaufen. Da ist ein Holzrahmen. Frag nicht.','I walked the whole edge of the map. There is a wooden frame. Do not ask.']],
    hq:[['Rathaus, Schalter drei, bitte warten.','Town hall, counter three, please wait.'],['Ihre Nummer ist die 4 812.','Your number is 4,812.'],['Wir schließen gleich.','We are about to close.']],
    house:[['Hier wohnt jemand!','Somebody lives here!'],['Füße abtreten!','Wipe your feet!'],['Wir kaufen nichts.','We are not buying anything.']],
    bld:[['Klopf, klopf.','Knock, knock.'],['Das Gebäude schweigt professionell.','The building remains professionally silent.']],
    animal:[['Das Tier würde gern in Ruhe gelassen werden.','The animal would like to be left alone.'],['Es guckt. Du guckst. Eine Freundschaft beginnt. Oder ein Abendessen.','It stares. You stare. A friendship begins. Or a dinner.']],
    enemy:[{w:GR,x:['Finger weg von meinen Leuten!','Hands off my people!']},{w:GR,x:['Ich gebe keine Auskunft! Auch nicht über die Gabel!','No comment! Not about the fork either!']}],
    mammoth:[['Bitte nicht füttern. Es füttert sich selbst. Mit Zäunen.','Please do not feed it. It feeds itself. On fences.']]};
  /* Klick auf ein Stück der Dekoration (js/deko.js, Arten in ART) */
  const D={
    denkl:[['Das Löffeldenkmal. Der echte Löffel ist kleiner. Und weg.','The spoon monument. The real spoon is smaller. And gone.'],['Auf dem Sockel steht auf Latein „Unser Löffel“. Das ist, nun ja, optimistisch.','The plinth says “Our spoon” in Latin. That is, well, optimistic.'],['Bitte nicht hinaufklettern. Ulf hängt noch vom letzten Mal oben.','Please do not climb it. Ulf is still up there from last time.']],
    denkg:[{w:GR,x:['Finger weg vom Denkmal! Die Farbe ist noch feucht! Und spitz!','Hands off the monument! The paint is still wet! And pointy!']},['Eine Gabel aus Gold. Suppe kann man damit nicht essen. Aber man kann sehr wichtig danebenstehen.','A golden fork. You cannot eat soup with it. But you can stand next to it and look very important.']],
    zwerg:[['Ein Gartenzwerg. Keiner hat ihn aufgestellt. Er steht nur jeden Morgen woanders.','A garden gnome. Nobody put it there. It simply stands somewhere else every morning.'],['Der Zwerg hat gezwinkert. Das schreibe ich nicht auf. Doch, ich schreibe es auf.','The gnome winked. I am not writing that down. Yes, I am.']],
    ente:[['Eine gelbe Ente, groß wie ein Fass. Der Fischer redet seit Tagen nicht mehr.','A yellow duck the size of a barrel. The fisherman has not spoken for days.'],['Sie hat gequietscht. Ich habe es genau gehört. Die Seekarte braucht ein neues Symbol.','It squeaked. I heard it clearly. The sea chart needs a new symbol.']],
    saeule:[['Neues an der Litfaßsäule: Das Suppenfest fällt aus. Grund: Löffelmangel.','News on the advertising column: the soup festival is cancelled. Reason: a shortage of spoons.'],['Hier klebt Werbung über Werbung über Werbung. Ganz unten steht ein Rezept für Mammut.','There is an ad on top of an ad on top of an ad. Right at the bottom is a recipe for mammoth.']],
    scheuche:[['Die Vogelscheuche arbeitet rund um die Uhr, klagt nie und trägt unsere Farben. Bitte ein Beispiel nehmen.','The scarecrow works around the clock, never complains and wears our colours. Please follow its example.'],['Die Krähen sitzen inzwischen auf ihr. Sie sagen, sie könne gut zuhören.','The crows now sit on it. They say it is a good listener.']],
    brunnen:[['Man wirft eine Münze hinein und wünscht sich etwas. Unten liegen vierzig Münzen und kein Löffel.','You throw in a coin and make a wish. There are forty coins down there and no spoon.'],['Das Wasser ist frisch. Der Eimer nicht.','The water is fresh. The bucket is not.']],
    feuer:[['Am Lagerfeuer erzählt Oda die Geschichte vom Löffel. Er wird jedes Mal größer.','By the campfire Oda tells the story of the spoon. It gets bigger every time.'],['Vorsicht, heiß. Das haben wir gestern gelernt. Und vorgestern.','Careful, hot. We learned that yesterday. And the day before.']],
    stand:[['Frisches Obst! Die Birnen sind von hier. Die Preise von woanders.','Fresh fruit! The pears are local. The prices are not.'],['Bitte nicht drücken. Das Obst, meine ich.','Please do not squeeze. The fruit, I mean.']],
    weg:[['Löffel nach links, Gabeln verboten, Suppe geradeaus. Endlich klare Verkehrsregeln.','Spoons to the left, no forks, soup straight ahead. Clear traffic rules at last.']],
    waesche:[['Waschtag. Die lange Unterhose gehört dem Bürgermeister. Das ist hiermit historisch belegt.','Laundry day. The long johns belong to the mayor. This is hereby a historical fact.']],
    heu:[['Schöner Heuhaufen. Wer eine Nadel sucht: Wir suchen einen Löffel. Bitte hinten anstellen.','Nice haystack. Anyone looking for a needle: we are looking for a spoon. Please join the queue.']],
    bank:[['Hier sitzt man und denkt nach. Meistens sitzt man nur.','This is where one sits and thinks. Mostly one just sits.']],
    karren:[['Ein Karren. Zwei Räder, drei Meinungen, wohin er soll.','A cart. Two wheels, three opinions on where it should go.']]};
  let dk={t:0,i:{}};
  function deko(k){const l=D[k],n=performance.now();if(!l||!okay()||G.paused||n-dk.t<2600)return false;const i=(dk.i[k]||0)%l.length,q=l[i],w=q.w||E,x=q.x||q,tx=X(x);dk.i[k]=i+1;dk.t=n;if(S)S.last=G.t;show(`images/figuren/${w}${Math.min(6,G.epoch[w===GR?1:0])}.webp`,nm(w),tx,w===GR,Math.max(3+tx.length*.055,VOX.say(w,x)+.6));return true}
  let S=null,box=null,hide=0,acc=0,pk={id:0,n:0,t:0,i:{}};
  const okay=()=>OPT.chron!==false&&G&&G.running&&!G.kamp&&!G.tut&&!NET.mp&&!G.over&&!document.body.classList.contains('mm');
  const nm=w=>X(NPC[w].n[Math.min(NPC[w].n.length-1,G.epoch[w===GR?1:0])]);
  function show(img,name,text,foe,sec){const v=$('view');if(!v)return;if(!box||!box.isConnected){box=document.createElement('div');box.id='chr';box.onclick=()=>{hide=0;box.hidden=true;VOX.stop()};v.appendChild(box)}
    box.innerHTML=`<img alt=""><div><b></b><p></p></div>`;const im=box.firstChild;im.onerror=()=>im.style.visibility='hidden';im.src=img;box.querySelector('b').textContent=name;box.querySelector('p').textContent=text;box.className=foe?'foe':'';box.hidden=false;box.style.animation='none';void box.offsetWidth;box.style.animation='';hide=performance.now()+(sec||3.2+text.length*.055)*1000}
  /* Satz zum Anlass k sagen; pr 2 = wichtig (kurzer Abstand), 1 = normal, 0 = nur in Ruhe */
  function say(k,pr){const l=L[k];if(!l||!S)return false;const gap=[95,45,9][pr];if(G.t-S.last<gap)return false;const c=l.filter(q=>!S.used.has(X(q.x||q)));if(!c.length)return false;const q=c[(Math.random()*c.length)|0],w=q.w||E,tx=X(q.x||q);S.used.add(tx);S.last=G.t;
    show(`images/figuren/${w}${Math.min(6,G.epoch[w===GR?1:0])}.webp`,nm(w),tx,w===GR,Math.max(3.2+tx.length*.055,VOX.say(w,q.x||q)+.8));return true}
  const once=(k,pr)=>{if(S.on[k])return;if(say(k,pr))S.on[k]=1};
  function look(){const C=G.chron||[];
    /* neue Einträge der Chronik */
    while(S.ci<C.length){const c=C[S.ci++];if(G.t-c.t>12)continue;const e0=G.epoch[0],e1=G.epoch[1];if(c.ic==='age')say('age'+e0,2);else if(c.ic==='foe')say('foe'+e1,2);else if(c.ic==='war')say('war',2);else if(c.ic==='hero')say('hero',2);else if(c.ic==='site')say('site',2);else if(c.ic==='win')say('win',1);else if(c.ic==='fall')say(c.x.startsWith(tr('Ein Gebäude fiel: {0}','').trim())?'fall':'herofall',1)}
    const t=G.t,h=[0,1].map(q=>G.ents.find(e=>!e.dead&&e.type==='hq'&&e.team===q));
    if(h[0]&&h[0].hp<h[0].maxHp*.45&&!h[0].upj)once('hqhit',2);if(h[1]&&h[1].hp<h[1].maxHp*.8&&shown(h[1]))once('ehq',2);
    for(const e of G.ents)if(e.type==='wonder'&&!e.dead&&e.built)once(e.team?'wonder1':'wonder',2);
    if(G.speed>=5&&t>90)once('speed',1);if(EGO.on)once('ego',2);
    if(t>600)once('t10',1);if(t>1200)once('t20',1);if(t>1800)once('t30',1);if(t>2700)once('t45',1);
    if(t>70&&t<200){if(MOPT.season==='winter')once('winter',1);if(MOPT.season==='autumn')once('autumn',1);if(G.sv&&G.sv.map==='desert')once('desert',1)}
    let idle=0,arm=0;for(const e of G.ents)if(!e.dead&&e.team===0&&e.kind==='unit'){if(e.type==='worker'){if(e.state==='idle')idle++}else if(!UNITS[e.type].passive)arm++}
    S.idle=idle>=4?S.idle+.5:0;if(S.idle>25&&say('idle',1))S.idle=-240;if(arm>=40)once('big',1);
    const r=G.res[0];if(r.food>3000)once('food',1);if(r.wood>3000)once('wood',1);if(t>240&&r.food<25&&r.wood<25)once('broke',1);if(t>120&&G.pop[0]>=G.cap[0])once('pop',1);
    if(t>150&&t-(G.ping?G.ping.t:-99)>40)say('q'+Math.min(6,G.epoch[0]),0)}
  function tick(raw){if(box&&!box.hidden&&(performance.now()>hide||!G||G.over||document.body.classList.contains('mm')))box.hidden=true;
    if(!okay()){return}if(!S||S.g!==G){S={g:G,ci:(G.chron||[]).length,last:G.t-60,used:new Set(),on:{},idle:0};if(G.t>60)S.on.start=1;pk.i={}}
    if(G.paused)return;acc+=raw;if(acc<.5)return;acc=0;if(G.t>4)once('start',2);try{look()}catch(_){}}
  /* wiederholtes Anklicken */
  const kind=e=>{if(e.team===1)return'enemy';if(e.kind==='animal')return e.type==='mammoth'?'mammoth':'animal';if(e.kind==='bld')return e.type==='hq'?'hq':e.type==='house'?'house':'bld';const u=UNITS[e.type]||{};return e.type==='worker'?'worker':e.type==='scout'?'scout':u.air?'air':u.naval?'ship':u.cls==='med'?'healer':u.cls==='cav'?'horse':u.cls==='siege'?'siege':u.ranged?'ranged':'soldier'};
  function poke(e){const n=performance.now();if(!e||!e.kind||e.kind==='node'){pk.n=0;return}if(pk.id===e.id&&n-pk.t<1600)pk.n++;else pk.n=1;pk.id=e.id;pk.t=n;if(pk.n<4||pk.n%2||OPT.chron===false||!G||!G.running||document.body.classList.contains('mm'))return;
    const k=kind(e),l=P[k],i=(pk.i[k]||0)%l.length,q=l[i];pk.i[k]=i+1;if(q.w){VOX.say(q.w,q.x);return show(`images/figuren/${q.w}${Math.min(6,G.epoch[1])}.webp`,nm(q.w),X(q.x),true,3.6)}
    let im='';try{if(e.kind!=='animal')im=ICON3.thing(e.kind==='unit'?'unit':'bld',e.type)}catch(_){}const d=(e.kind==='unit'?UNITS:e.kind==='bld'?BLDS:ANIMALS)[e.type];show(im||`images/figuren/ewald${Math.min(6,G.epoch[0])}.webp`,im&&d?tr(d.name):nm(E),X(q),false,3)}
  /* Schlusswort für das Endbild */
  function endHTML(){if(OPT.chron===false||NET.mp)return'';const l=G.over==='win'?(G.t<900?END.fast:END.win):END.lose,q=l[(G.t|0)%l.length];VOX.say(E,q);return`<div class="chr-e"><img alt="" src="images/figuren/ewald${Math.min(6,G.epoch[0])}.webp"><p><b>${nm(E)}</b>${X(q)}</p></div>`}
  return{tick,poke,say,deko,endHTML,L,P,D,get S(){return S}}})();
