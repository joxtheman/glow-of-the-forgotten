// English and Serbian (Latin script). The game is written in English; t() gives
// the Serbian for a piece of that English, or the English itself. A new text
// anywhere in the game needs its line here too.
const i18n = (() => {
  const KEY = 'orbbound-lang';

  const SR = {
    // Menus
    'Orbbound': 'Kugla sećanja',
    'Unlock all': 'Otključaj sve',
    'Test tools': 'Alati za test',
    'Password': 'Lozinka',
    'Open': 'Otvori',
    'Wrong password.': 'Pogrešna lozinka.',
    'Keys and chests': 'Ključevi i kovčezi',
    'Chapter {n}: no key': 'Poglavlje {n}: nema ključa',
    'Chapter {n}: key, chest locked': 'Poglavlje {n}: ključ uzet, kovčeg zaključan',
    'Chapter {n}: chest open': 'Poglavlje {n}: kovčeg otvoren',
    'Get key': 'Uzmi ključ',
    'Open chest': 'Otvori kovčeg',
    'Reset key': 'Vrati ključ',
    'Key taken. The chest is still locked.': 'Ključ je uzet. Kovčeg je i dalje zaključan.',
    'Chest opened. The upgrade is yours.': 'Kovčeg je otvoren. Ojačanje je tvoje.',
    'Key reset. The upgrade is gone.': 'Ključ je vraćen. Ojačanja više nema.',
    'Unlock a level': 'Otključaj nivo',
    'Level {n} is ready.': 'Nivo {n} je spreman.',
    'Reset fragments': 'Vrati iskre',
    'Reset.': 'Vraćeno.',
    'Everything is unlocked.': 'Sve je otključano.',
    'Treasures': 'Blago',
    'Memory fragments': 'Iskre sećanja',
    'Three in each level. Together they open its door.': 'Po tri u svakom nivou. Zajedno otvaraju vrata.',
    'One for each door you open.': 'Po jedna za svaka vrata koja otvoriš.',
    'Hidden along the way. Each one opens a sealed chest.': 'Skriveni su uz put. Svaki otvara jedan zapečaćeni kovčeg.',
    'Sealed chests': 'Zapečaćeni kovčezi',
    'Each one upgrades an orb.': 'Svaki poboljšava jednu kuglu.',
    'The Memories page keeps what you have remembered. Relics shows the orbs and powers you have earned.': 'Na stranici „Sećanja“ čuva se sve što vratiš iz zaborava. U „Relikvijama“ su kugle i moći koje osvojiš.',
    'Your Heavy Orb': 'Tvoja teška kugla',
    'It drops fast and breaks cracked stone.': 'Brzo pada i lomi napukli kamen.',
    'It crushes shelled creatures from above.': 'Odozgo smrska stvorenja s oklopom.',
    'Both orbs can be out at once.': 'Obe kugle mogu biti bačene istovremeno.',
    'Switch orb': 'Promena kugle',
    'Q or the mouse wheel': 'Q ili točkić miša',
    'The ⇄ button': 'Dugme ⇄',
    'Arrow button': 'Dugme sa strelicom',
    'Calls back an orb you are not holding': 'Vraća kuglu koju ne držiš',
    'Your orb holds forgotten memories.': 'Tvoja kugla čuva zaboravljena sećanja.',
    'Throw it to open the way.': 'Baci je da otvoriš put.',
    'Play': 'Igraj',
    'Continue · Level {n}': 'Nastavi · Nivo {n}',
    'Levels': 'Nivoi',
    'Memories': 'Sećanja',
    'Aim at a hollow to give back what you remember.': 'Nacilji udubljenje i vrati ono čega se sećaš.',
    'Open a level\'s door to unlock the next one.': 'Otvori vrata nivoa da otključaš sledeći.',
    'door opened': 'vrata otvorena',
    'The door opens only to a whole memory. Shards still lost: {n}. Go back and find them.': 'Vrata se otvaraju samo pred celim sećanjem. Izgubljene iskre: {n}. Vrati se i pronađi ih.',
    'How to play': 'Kako se igra',
    'Previous chapter': 'Prethodno poglavlje',
    'Next chapter': 'Sledeće poglavlje',
    'Chapter {n}': 'Poglavlje {n}',
    'Still forgotten': 'Još uvek zaboravljeno',
    'Runes': 'Rune',
    'Keys': 'Ključevi',
    'Chests opened': 'Otvoreni kovčezi',
    'Relics': 'Relikvije',
    'Your orb': 'Tvoja kugla',
    'It holds forgotten memories.': 'Čuva zaboravljena sećanja.',
    'Sealed': 'Zapečaćeno',
    'Your goal': 'Tvoj cilj',
    'Find the three memory fragments to open the door.': 'Pronađi tri iskre sećanja da otvoriš vrata.',
    'Stand on it where it rests.': 'Stani na nju tamo gde miruje.',
    'Leave it to hold down a plate.': 'Ostavi je da drži ploču pritisnutom.',
    'Its light reveals hidden platforms.': 'Njena svetlost otkriva skrivene platforme.',
    'Throw it at a creature to daze it.': 'Baci je na stvorenje da ga ošamutiš.',
    'Checkpoints': 'Kontrolne tačke',
    'Pass a lamp to light it. You return there if you fall.': 'Prođi pored svetiljke da je upališ. Tu se vraćaš ako padneš.',
    'Controls': 'Kontrole',
    'Sound': 'Zvuk',
    'Display': 'Prikaz',
    'H hides or shows it': 'H ga skriva ili prikazuje',
    'Top buttons': 'Gornja dugmad',
    'Pause, sound, hide the display': 'Pauza, zvuk, skrivanje prikaza',
    'Upgrade waiting': 'Nadogradnja čeka',
    'Ten memories have found their way home.': 'Deset sećanja pronašlo je put kući.',
    'The old stone remembers them.': 'Stari kamen ih pamti.',
    'Enter the room': 'Uđi u odaju',
    'Touch the pedestal': 'Dodirni postolje',
    'Continue': 'Nastavi',
    'Skip': 'Preskoči',
    'The Heavy Orb': 'Teška kugla',
    '“Some memories are heavy,” said the voice. “Carry this one gently.”': '„Neka sećanja su teška“, reče glas. „Ovo nosi pažljivo.“',
    'It takes its place beside your orb.': 'Zauzima mesto pored tvoje kugle.',
    'Forged from the memories of chapter one': 'Iskovana od sećanja prvog poglavlja',
    'Its weight will matter in the chapters to come.': 'Njena težina biće važna u narednim poglavljima.',
    'Its time has not come yet.': 'Još nije došlo vreme za ovo.',
    'Orb upgraded · Wider light': 'Kugla je ojačana · Šira svetlost',
    'From the sealed chest': 'Iz zapečaćenog kovčega',
    '“Make it shine farther,” said the small voice at your side, “so it can still find me when I hide.”': '„Neka svetli još dalje“, reče glasić kraj tebe, „da me nađe i kad se sakrijem.“',
    'Your light now reaches farther, and lingers.': 'Tvoja svetlost sada doseže dalje i duže traje.',
    'A small key. A sealed chest waits on the first road.': 'Mali ključ. Na prvom putu čeka zapečaćeni kovčeg.',
    'Sealed. Its key lies somewhere farther on.': 'Zapečaćen je. Ključ leži negde dalje na putu.',
    'Level {n}': 'Nivo {n}',
    'Level {n}, {name}': 'Nivo {n}, {name}',
    'Level {n}, locked': 'Nivo {n}, zaključan',
    '{found} of {total} memory fragments': 'iskre sećanja: {found} od {total}',
    'Back': 'Nazad',
    'L{n}': 'N{n}',
    'All': 'Svi',
    'Paused': 'Pauza',
    'Resume': 'Nastavi',
    'Main menu': 'Glavni meni',
    'Leave level?': 'Napuštaš nivo?',
    'Go to level {n}?': 'Ideš na nivo {n}?',
    'Go': 'Idi',
    'Stay': 'Ostani',
    'Leave': 'Napusti',
    'That\'s it for now.': 'To je sve za sada.',
    'See you in a while. Bye-bye!': 'Vidimo se uskoro. Ćao!',
    'TAP TO ENTER FULL SCREEN': 'DODIRNI ZA CEO EKRAN',
    'Turn your phone sideways': 'Okreni telefon vodoravno',
    'Orbbound is played in landscape.': 'Kugla sećanja se igra u vodoravnom položaju.',

    // Controls
    'Move': 'Kretanje',
    'Jump': 'Skok',
    'Throw': 'Bacanje',
    'Recall': 'Vraćanje',
    'A / D or ← / →': 'A / D ili ← / →',
    'Space, W or ↑ (hold to go higher)': 'Razmaknica, W ili ↑ (drži za viši skok)',
    'Aim with the mouse, left click': 'Nišani mišem, pa klikni levim tasterom',
    'Right click or E': 'Desni klik ili E',
    '◀ ▶ buttons': 'Dugmad ◀ ▶',
    'Jump button (hold to go higher)': 'Dugme „Skok” (drži za viši skok)',
    'Drag on the game to aim, let go to throw, or just tap to throw at that spot': 'Prevuci po ekranu da nanišaniš i pusti da baciš, ili samo dodirni mesto koje gađaš',
    'Tap the game while the orb is away': 'Dodirni ekran dok kugla nije kod tebe',
    'Move: A/D or ←/→ · Jump: Space, W or ↑ (hold to go higher) · Aim: mouse · Throw: left click · Recall: right click or E · M: mute · Esc: pause':
      'Kretanje: A/D ili ←/→ · Skok: razmaknica, W ili ↑ (drži za viši skok) · Nišanjenje: miš · Bacanje: levi klik · Vraćanje: desni klik ili E · M: zvuk · Esc: pauza',
    'Move left': 'Kreni levo',
    'Move right': 'Kreni desno',
    'Pause': 'Pauza',
    'Pause (Esc)': 'Pauza (Esc)',
    'Show or hide the display (H)': 'Prikaži ili sakrij oznake (H)',
    'Sound: on': 'Zvuk: uključen',
    'Sound: off': 'Zvuk: isključen',

    // Chapter and level names
    'The Waking Road': 'Put buđenja',
    'The Drowned Library': 'Potopljena biblioteka',
    'Chapter II': 'Poglavlje II',
    'Relic Room': 'Soba relikvija',
    'Your Heavy Orb now flies farther and breaks through every floor.': 'Tvoja teška kugla sada leti dalje i probija svaki pod.',
    'Orb upgraded · Longer, harder throw': 'Kugla je ojačana · Duži i jači bacaj',
    '“Throw it farther,” said the small voice. “Some words are lying just out of your reach.”': '„Baci je dalje“, reče tihi glas. „Neke reči leže tik van tvog domašaja.“',
    'Story': 'Priča',
    'Go to the Relic Room?': 'Ići u Sobu relikvija?',
    'Some memories do not drift.': 'Neka sećanja ne lebde.',
    'They sink.': 'Ona tonu.',
    'Beneath the road, the city kept all it wrote.': 'Ispod puta grad čuva sve što je zapisao.',
    'Here they learned their letters by your light.': 'Ovde uče slova uz tvoju svetlost.',
    'One of them always sat closest.': 'Jedno dete uvek sedi najbliže.',
    'Something has been reading in the dark.': 'Neko čita u mraku.',
    'The Sunken Stacks': 'Potonule police',
    'Heavy things fall.': 'Teško pada.',
    'Cracked stone cannot bear it.': 'Napukli kamen ga ne može izdržati.',
    'Something bright drifted up here.': 'Nešto sjajno odlebdelo je ovamo gore.',
    'Q or the mouse wheel changes orbs.': 'Q ili točkić miša menja kugle.',
    'The round button changes orbs.': 'Okruglo dugme menja kugle.',
    'Do not touch the ink.': 'Ne diraj mastilo.',
    'Light breaks against its shell.': 'Svetlost se razbija o njegov oklop.',
    'Drop something heavy on it.': 'Spusti nešto teško na njega.',
    'A reading lamp. It remembers your light.': 'Lampa za čitanje. Pamti tvoju svetlost.',
    'Wet pages sink. Your light dries them.': 'Mokre stranice tonu. Tvoja svetlost ih suši.',
    'That bookcase is taller than you. Is it steady?': 'Ova polica je viša od tebe. Stoji li čvrsto?',
    'Books fall in turn. Wait for yours.': 'Knjige padaju redom. Sačekaj svoj red.',
    'Two floors, one beneath the other.': 'Dva poda, jedan ispod drugog.',
    'Moths love the light. Let them have it.': 'Moljci vole svetlost. Daj im je.',
    'The first word the city learned from you was the word for home.': 'Prva reč koju grad uči od tebe jeste „dom“.',
    'Your sister drew her letters backwards, and you told her they were only looking behind them.': 'Tvoja sestra piše slova naopako, a ti joj kažeš da samo gledaju iza sebe.',
    'The Sunken Archive': 'Potonula arhiva',
    'The Chime Gardens': 'Vrtovi zvona',
    'The Wind Stair': 'Stepenište vetra',
    'The Old Foundry': 'Stara livnica',
    'The Frozen Gallery': 'Ledena galerija',
    'Ice. Your feet do not stop at once.': 'Led. Stopala ne staju odmah.',
    'Only a golden light is warm enough to melt it.': 'Samo je zlatna svetlost dovoljno topla da ga istopi.',
    'Listen for the crack above.': 'Slušaj pucanje iznad sebe.',
    'It charges at what it sees.': 'Juriša na sve što vidi.',
    'Ring the bell, and rise on the wind.': 'Zazvoni, i vetar te nosi uvis.',
    'You carved this gallery from ice, so that summer could visit it.': 'Ovu galeriju klešeš u ledu, da i leto može da je poseti.',
    'Your sister pressed her hand to the ice and waited until it kept the shape.': 'Tvoja sestra pritisne dlan na led i čeka da ostane otisak.',
    'The Black Mine': 'Crni rudnik',
    'No lamps burn down here. Your light is all you have.': 'Ovde dole ne gori nijedna svetiljka. Imaš samo svoju svetlost.',
    'Crystals drink your light, and keep it a while.': 'Kristali upijaju tvoju svetlost i čuvaju je neko vreme.',
    'Your light does not stop it. Only a crystal\'s light does.': 'Tvoja svetlost ga ne zaustavlja. Samo svetlost kristala.',
    'Leave it a light before you give yours away.': 'Ostavi mu svetlo pre nego što daš svoje.',
    'At the bottom of the mine, something was waiting for your light. It still is.': 'Na dnu rudnika nešto je čekalo tvoju svetlost. I dalje čeka.',
    'Your sister was afraid of the dark, and you told her it was only waiting for a lamp.': 'Tvoja sestra se boji mraka, a ti joj kažeš da mrak samo čeka lampu.',
    'The Collapse': 'Urušavanje',
    'The city is coming down. Do not stop.': 'Grad se ruši. Ne staj.',
    'Springs throw you higher than you can jump.': 'Opruge te bacaju više nego što možeš da skočiš.',
    'Throw ahead, and keep moving.': 'Baci unapred i ne staj.',
    'When the city fell, you ran these streets with your light held high.': 'Kad grad pada, trčiš ovim ulicama i držiš svetlost visoko.',
    'Your sister held your hand so tightly that you remember it still.': 'Tvoja sestra te drži za ruku tako čvrsto da to još pamtiš.',
    'This blade heeds no light, and breaks your orb.': 'Ovo sečivo ne mari za svetlost i lomi tvoju kuglu.',
    'The Old Harbor': 'Stara luka',
    'The sea still comes and goes.': 'More još dolazi i odlazi.',
    'Cross while the water is low.': 'Pređi dok je voda niska.',
    'Let the tide carry you.': 'Neka te plima ponese.',
    'Something hungry lives below.': 'Nešto gladno živi ispod.',
    'You lit the harbor lamps here, so every boat could find its way back.': 'Ovde pališ lučke svetiljke, da svaki čamac nađe put nazad.',
    'Your sister folded paper boats, and you set a spark of light in each one.': 'Tvoja sestra pravi čamce od papira, a ti u svaki staviš iskricu svetlosti.',
    'The Clocktower': 'Kula vremena',
    'The old clockwork still turns.': 'Stari sat još radi.',
    'Step on, and ride.': 'Stani na platformu i vozi se.',
    'Let your light touch a blade, and it stands still.': 'Neka tvoja svetlost dotakne sečivo, i ono stane.',
    'Something waits above.': 'Nešto čeka gore.',
    'The light holds the door. The rest is up to you.': 'Svetlost drži vrata. Ostalo je na tebi.',
    'Stop the lifts where you need them.': 'Zaustavi platforme tamo gde ti trebaju.',
    'One light, two needs.': 'Jedno svetlo, dve potrebe.',
    'You wound this clock each dawn, and the whole city woke to your hands.': 'Ovaj sat navijaš svake zore, i ceo grad se budi uz tvoje ruke.',
    'Your sister counted the bells with you, and always lost count at seven.': 'Tvoja sestra broji otkucaje s tobom i uvek se zbuni kod sedmog.',
    'The old fires still breathe.': 'Stare vatre još dišu.',
    'Wait, then run.': 'Sačekaj, pa trči.',
    'This one never sleeps.': 'Ova nikad ne spava.',
    'A light on its mouth smothers it.': 'Svetlost na otvoru je guši.',
    'Do not linger.': 'Ne zadržavaj se.',
    'The plate burns. Let your light stand there.': 'Ploča gori. Neka tvoja svetlost stane na nju.',
    'A high road, for a light that lingers.': 'Gornji put, za svetlost koja traje.',
    'Ring, watch the fire, run.': 'Zazvoni, pazi na vatru, trči.',
    'You kept the great furnace here, and every lamp in the city was lit from its fire.': 'Ovde čuvaš vatru velike peći, i s nje se pali svaka svetiljka u gradu.',
    'Your sister burned her finger on the first ember, and you sang until she laughed.': 'Tvoja sestra opeče prst o prvu žeravicu, a ti pevaš dok se ne nasmeje.',

    // In the game
    'Checkpoint saved': 'Napredak je sačuvan',

    // Signs, Level 1
    'Move and jump': 'Kreći se i skači',
    'Click to throw, E to call it back': 'Klikni da baciš, pritisni E da je vratiš',
    'Drag to throw, tap to call it back': 'Prevuci da baciš, dodirni da je vratiš',
    'Walk off the edge, then jump': 'Zakorači preko ivice, pa skoči',
    'Too high? Stand on your resting orb': 'Previsoko? Stani na kuglu koja miruje',
    'The plate opens the door': 'Ploča otvara vrata',
    'Who else can stand on it?': 'Ko još može da stane na nju?',
    'Press E to call your orb back': 'Pritisni E da vratiš kuglu',
    'Tap the screen to call your orb back': 'Dodirni ekran da vratiš kuglu',
    'Too far to jump.': 'Predaleko za skok.',
    'What can your light show you?': 'Šta ti tvoja svetlost može pokazati?',
    'The light moves with the orb': 'Svetlost prati kuglu',
    'One orb. Can it do two jobs at once?': 'Jedna kugla. Može li da obavi dva posla odjednom?',
    'Careful now.': 'Sada oprezno.',
    'One touch breaks you.': 'Jedan dodir te razbija.',
    'One last climb': 'Još samo jedan uspon',

    // Level 2
    'Something else is awake down here.': 'Ovde dole bdi još nešto.',
    'Throw your orb at it to daze it.': 'Gađaj je kuglom da je ošamutiš.',
    'This seal opens only for': 'Ova ploča popušta samo',
    'something heavy that stays still.': 'pod nečim teškim što miruje.',
    'A shade. It cannot bear the light': 'Senka. Ne podnosi svetlost',
    'of a resting orb.': 'kugle koja miruje.',
    'Or throw the orb right at it.': 'Ili baci kuglu pravo na nju.',
    'A dazed mite stays dazed': 'Ošamućena grinja ostaje ošamućena',
    'after you call your orb back.': 'i kada vratiš kuglu.',
    'Mites turn back from a resting orb.': 'Grinje se vraćaju kad naiđu na kuglu koja miruje.',

    // Level 3
    'These gardens still ring.': 'Ovi vrtovi još uvek zvone.',
    'Strike the chime with your orb.': 'Udari zvono kuglom.',
    'Cross while it sings.': 'Pređi dok odzvanja.',
    'Moths. They love light': 'Noćni leptiri. Svetlost vole',
    'more than they love you.': 'više nego tebe.',
    'Hang your orb high.': 'Postavi kuglu visoko.',
    'Ring first. Then lure.': 'Prvo pozvoni. Onda namami.',
    'One throw. Two gifts.': 'Jedno bacanje. Dva dara.',
    'This chime is short. Run.': 'Ovo zvono kratko traje. Trči.',

    // Level 4
    'The stair breathes here.': 'Stepenište ovde diše.',
    'Step into the wind.': 'Zakorači u vetar.',
    'This wind sleeps': 'Ovaj vetar spava',
    'until something holds the plate.': 'dok nešto ne pritisne ploču.',
    'A magpie. It takes a light': 'Svraka. Odnosi svetlost koja',
    'left lying too long. Be quick.': 'predugo leži. Požuri.',
    'Shoo it with a throw first.': 'Prvo je oteraj bacanjem.',
    'Wake the wind. Move the moth.': 'Probudi vetar. Skloni leptira.',

    // Memories at the end of each level
    'Someone kept this light burning so you could find your way home.': 'Neko je čuvao ovu svetlost da bi ti pokazala put kući.',
    'You once taught this whole city to read by the light you carry.': 'Uz svetlost koju nosiš, ceo ovaj grad nekada je naučio da čita.',
    'Your sister hung these chimes so you would always know the way back.': 'Tvoja sestra je okačila ova zvona da uvek znaš put natrag.',
    'From the top of this stair you watched every window light up, one by one.': 'Sa vrha ovog stepeništa pred tvojim očima palili su se prozori, jedan po jedan.',

    // Memories from the fragments
    'Every dusk you walked this road with a long taper, waking the lamps one by one.': 'U svaki sumrak plamen iz tvoje ruke budio je svetiljke na ovom putu, jednu po jednu.',
    'Children sat on these steps, and you held the light while they read.': 'Na ovim stepenicima deca su čitala, a svetlost je dolazila iz tvojih ruku.',
    'She tied the last chime too high on purpose, and laughed while you jumped.': 'Poslednje zvono namerno je okačila previsoko i smejala se tvojim skokovima.',
    'The wind on this stair once carried your laughter down to the whole street.': 'Vetar s ovog stepeništa nekada je raznosio tvoj smeh po celoj ulici.',
  };

  let lang = 'en';
  try { if (localStorage.getItem(KEY) === 'sr') lang = 'sr'; } catch {}

  function t(english, values) {
    const text = (lang === 'sr' && SR[english]) || english;
    return values ? text.replace(/\{(\w+)\}/g, (_, name) => values[name]) : text;
  }

  // The text written into the page itself. Each piece remembers its English.
  function apply() {
    document.documentElement.lang = lang === 'sr' ? 'sr-Latn' : 'en';
    for (const root of document.querySelectorAll('#menu, #rotate, #toolbar, #touch, .help')) {
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        node.english ??= node.nodeValue.trim();
        if (node.english) node.nodeValue = t(node.english);
      }
      for (const el of [root, ...root.querySelectorAll('[aria-label], [title]')]) {
        for (const name of ['aria-label', 'title']) {
          if (!el.hasAttribute(name)) continue;
          el.english ??= {};
          el.english[name] ??= el.getAttribute(name);
          el.setAttribute(name, t(el.english[name]));
        }
      }
    }
    for (const button of document.querySelectorAll('[data-lang]')) {
      button.setAttribute('aria-pressed', String(button.dataset.lang === lang));
    }
  }

  function set(next) {
    lang = next;
    try { localStorage.setItem(KEY, lang); } catch {}
    apply();
  }

  return { t, apply, set };
})();
const t = i18n.t;
