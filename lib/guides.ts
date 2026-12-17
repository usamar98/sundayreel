import type { Occasion } from "./catalog";

type Pair = [string, string];
type Steps = [string, string, string];
type Guide = {
  title: Pair;
  answer: Pair;
  film: number;
  occasion: Occasion;
  detail: Pair;
  heading: Pair;
  steps: [Steps, Steps];
  check: Pair;
  advice: Pair;
  related: string;
};

export const guides: Record<string, Guide> = {
  "birthday-video-for-mom": {
    title: [
      "How do I make a birthday video for Mom?",
      "Wie mache ich ein Geburtstagsvideo für Mama?",
    ],
    film: 1,
    occasion: "birthday",
    related: "digital-memory-book",
    answer: [
      "Choose one photo of something Mom did for you. Tell her what it meant then, show how you carry it on and end with a birthday wish in your own words.",
      "Such ein Foto von etwas, das Mama für dich getan hat. Erzähl ihr, was du heute genauso machst, und gratuliere ihr mit deinen eigenen Worten.",
    ],
    detail: [
      "In The First Pancake, Ellie serves her mother breakfast on the very plate she used as a child. Look for an object like that plate. A jacket with a mended cuff can tell a whole story about the person who stayed up sewing.",
      "In „Der erste Pfannkuchen“ serviert Ellie ihrer Mutter das Frühstück auf ihrem alten Kinderteller. Was wäre bei euch der Teller? Vielleicht eine Jacke mit geflicktem Ärmel, an der Mama abends noch saß, als du längst geschlafen hast.",
    ],
    heading: [
      "What can I say in a birthday message to my mother?",
      "Was kann ich Mama im Video zum Geburtstag sagen?",
    ],
    steps: [
      [
        "Name the moment. Try a line like “Mom, you tucked a note into my lunch every Friday.” Upload one photo and play the opening to hear how the words sound if you record them.",
        "Let her in on a detail she may never have known. “I kept the one with the drawing of our dog in my pencil case.” Show the note if you have it.",
        "Bring the story up to today. “Now my daughter gets a drawing on Fridays, too. Happy birthday, Mom.” Swap in a habit that really did come from her.",
      ],
      [
        "Fang mit einem bestimmten Moment an. „Mama, freitags lag immer ein Zettel von dir in meiner Brotdose.“ Lade ein Foto hoch. Wenn du den Satz einsprichst, hör ihn dir in der Vorschau an.",
        "Verrate ihr etwas, das sie vielleicht noch gar nicht weiß. „Den Zettel mit der Zeichnung von unserem Hund hatte ich immer im Mäppchen.“ Hast du ihn noch? Dann zeig ihn.",
        "Erzähl, was davon geblieben ist. „Jetzt bekommt meine Tochter freitags auch ein Bild. Alles Gute zum Geburtstag, Mama.“ Nimm dafür eine Gewohnheit, die du wirklich von ihr übernommen hast.",
      ],
    ],
    check: [
      "What if Mom took most of our family photos?",
      "Was, wenn Mama fast alle Fotos selbst gemacht hat?",
    ],
    advice: [
      "Use a picture she took and tell her what you remember hearing from behind the camera. Ask a sibling for a candid photo of her, or take a new one together. Save that picture for the last line.",
      "Zeig ein Foto, das sie gemacht hat. Erinnerst du dich, was sie hinter der Kamera gerufen hat? Frag deine Geschwister nach einem Schnappschuss von ihr oder mach heute ein Foto von euch beiden. Heb es für den letzten Satz auf.",
    ],
  },
  "birthday-video-for-dad": {
    title: [
      "What to say in a birthday video for Dad",
      "Was sage ich im Geburtstagsvideo für Papa?",
    ],
    film: 0,
    occasion: "birthday",
    related: "family-documentary-maker",
    answer: [
      "Build Dad’s birthday film around one thing he used to say. Show where he said it, give the story behind it and tell him when you catch yourself saying it now.",
      "Nimm für Papas Geburtstagsvideo einen seiner typischen Sätze. Zeig, wo er ihn gesagt hat, und erzähl ihm, wann dir heute dasselbe herausrutscht.",
    ],
    detail: [
      "Watch when the question appears in The Long Way Home. The daughter remembers the drive after practice, then wonders why her dad took the longer route. His answer arrives nine seconds in. The extra time in the car was when she told him about her day.",
      "Achte in „Der lange Heimweg“ darauf, wann die Frage erscheint. Die Tochter erinnert sich an die Heimfahrt nach dem Training. Warum fuhr Papa immer einen Umweg? Nach neun Sekunden kommt die Antwort. Auf dem Umweg erzählte sie ihm immer von ihrem Tag.",
    ],
    heading: [
      "How do I write a short opening for Dad?",
      "Wie schreibe ich einen kurzen Einstieg für Papa?",
    ],
    steps: [
      [
        "Find a familiar setting. A garage with two bikes might remind you of learning to fix a flat tire. Start with the problem you were trying to solve together.",
        "Pick one detail the photo leaves out. Did he put the tools in your hands, then sit on the step while you figured out how to use them?",
        "Try the ending aloud. “Dad, I changed a tire with Ben yesterday. I sat on the step.” If the connection is clear, let that be the whole thank-you.",
      ],
      [
        "Such einen vertrauten Ort. Zwei Fahrräder in der Garage erinnern dich vielleicht an euren ersten Platten. Erzähl zuerst, was ihr zusammen reparieren wolltet.",
        "Was sieht man auf dem Foto nicht? Hat er dir das Werkzeug in die Hand gedrückt und sich auf die Treppe gesetzt, bis du selbst herausgefunden hast, wie es geht?",
        "Sprich den Schluss laut aus. „Papa, gestern hab ich mit Ben einen Reifen geflickt. Ich saß auf der Treppe.“ Wenn Papa die Anspielung versteht, steckt dein ganzes Dankeschön in diesen beiden Sätzen.",
      ],
    ],
    check: [
      "What if I only remember part of what Dad said?",
      "Was, wenn ich Papas Worte nur ungefähr weiß?",
    ],
    advice: [
      "Tell the story from your side. A line such as “You always made me feel I could fix it” leaves room for his memory, too. Save quotation marks for words you know he used.",
      "Erzähl, wie du es erlebt hast. Ein Satz wie „Bei dir hatte ich immer das Gefühl, ich krieg das hin“ lässt Platz für seine Erinnerung. Setz nur das in Anführungszeichen, was er wirklich gesagt hat.",
    ],
  },
  "grandparents-anniversary-video": {
    title: [
      "A 50th anniversary video for your grandparents",
      "Ein Video zur goldenen Hochzeit von Oma und Opa",
    ],
    film: 2,
    occasion: "anniversary",
    related: "interactive-photo-book",
    answer: [
      "Pair a wedding picture with a photo taken fifty years later. Ask each generation for one memory of the couple and close with a toast they can read on screen.",
      "Stell ein Hochzeitsfoto neben ein Bild von heute. Sammle aus jeder Generation eine Erinnerung und schließe mit einem kurzen Glückwunsch an die beiden.",
    ],
    detail: [
      "In The Kitchen Dance, the grandchildren ask for the couple’s wedding song and find out there was never a first dance. Ask a guest who was there what happened after the ceremony. A walk to the bus stop or a kitchen supper might be the part nobody photographed.",
      "In „Der Tanz in der Küche“ fragen die Enkel nach dem Hochzeitslied. Dabei erfahren sie, dass die beiden nie einen Hochzeitstanz hatten. Frag jemanden, der damals dabei war, was nach der Trauung passierte. Vom Heimweg oder vom Essen in der Küche gibt es vielleicht gar kein Foto.",
    ],
    heading: [
      "How can three generations make one wedding anniversary film?",
      "Wie gestalten drei Generationen einen gemeinsamen Film?",
    ],
    steps: [
      [
        "Ask a wedding guest to identify the people in the earliest photo. Check the year and place before putting them in a caption. A first home or honeymoon photo works if the wedding album is missing.",
        "Give the couple’s children a different question. What did the two of them always do together on a Sunday? Match one answer to a picture from those years.",
        "Invite a grandchild to finish the thought with a current photo and a wish for next year. Try “Same table, same seats, same time next Sunday. Happy 50th!”",
      ],
      [
        "Lass dir von einem Hochzeitsgast erzählen, wer auf dem ältesten Bild zu sehen ist. Prüfe Jahr und Ort für die Bildunterschrift. Fehlt das Hochzeitsalbum, passt auch ein Foto der ersten Wohnung.",
        "Frag die Kinder des Paares, was die beiden sonntags immer gemeinsam gemacht haben. Such zu einer der Antworten ein Bild aus dieser Zeit.",
        "Ein Enkelkind kann mit einem aktuellen Foto und einem Wunsch abschließen. „Nächsten Sonntag wieder am selben Tisch, auf denselben Plätzen. Alles Liebe zur goldenen Hochzeit!“",
      ],
    ],
    check: [
      "Can my grandparents watch without installing an app?",
      "Können Oma und Opa den Film ohne App anschauen?",
    ],
    advice: [
      "Yes. They can open the private gift link in a current browser with internet access. Send any PIN separately. For a party, download the finished MP4 in advance and check the sound and captions from the back row.",
      "Ja. Mit Internetzugang können sie den privaten Geschenklink in einem aktuellen Browser öffnen. Schick eine PIN getrennt. Für die Feier lädst du den fertigen Film am besten vorher als MP4 herunter und prüfst Ton und Untertitel aus der letzten Reihe.",
    ],
  },
  "family-documentary-maker": {
    title: [
      "How to make a family documentary from old photos",
      "Wie mache ich aus alten Fotos einen Familienfilm?",
    ],
    film: 4,
    occasion: "family",
    related: "photo-restoration",
    answer: [
      "Scan one family photo and write what happened just after it was taken. Preview the opening, then build three chapters around how that moment changed your family.",
      "Scanne ein Familienfoto und erzähle, was gleich danach geschah. Schau dir den Anfang an und erzähle in drei Kapiteln, was sich für euch dadurch verändert hat.",
    ],
    detail: [
      "The Old Bicycle follows a lesson from a grandfather to a child and on to the next generation. The bicycle gives you something to look for in each picture. Your story might follow a piano from one home to the next or a recipe across three kitchens.",
      "In „Das alte Fahrrad“ bringt der Großvater einem Kind das Radfahren bei. Jahre später gibt das Kind die Lektion weiter. Das Fahrrad verbindet die Bilder. In deiner Geschichte könnte es ein Klavier sein, das mehrmals mit umzieht, oder ein Rezept, das durch drei Küchen wandert.",
    ],
    heading: [
      "Which photos belong in each chapter?",
      "Welche Fotos passen in welches Kapitel?",
    ],
    steps: [
      [
        "Open with one place and one person. Scan the entire print, including its edges. Check the back for a name or a date before you write the first line.",
        "Find the turning point. Ask someone in the photo what happened next. If the piano had to come in through a window, a picture of that window is worth saving.",
        "Return to the present. Photograph the scratched keys or the child who plays today. Write a dedication to the person who taught the first tune and read it against the last image.",
      ],
      [
        "Beginne mit einem Ort und einer Person. Scanne den ganzen Abzug mit Rand. Schau auf der Rückseite nach einem Namen oder Datum, bevor du die erste Zeile schreibst.",
        "Such den Wendepunkt. Frag jemanden auf dem Foto, wie es weiterging. Musste das Klavier durchs Fenster in die Wohnung, dann lohnt sich sogar ein Bild von genau diesem Fenster.",
        "Komm in die Gegenwart zurück. Fotografiere die zerkratzten Tasten oder das Kind, das heute darauf spielt. Widme den letzten Satz dem Menschen, der dir das erste Lied beigebracht hat.",
      ],
    ],
    check: [
      "Can I make a family film without recording my voice?",
      "Kann ich den Familienfilm ohne Sprachaufnahme machen?",
    ],
    advice: [
      "Yes. Write a caption for each scene and choose captions that appear directly in the picture. You can keep the instrumental music or turn it off. Play the preview without sound to check whether every sentence has enough time on screen.",
      "Ja. Schreib zu jeder Szene einen kurzen Text und lass die Untertitel direkt ins Bild einblenden. Die Instrumentalmusik kannst du anlassen oder ausschalten. Schau die Vorschau ohne Ton an. Bleibt für jeden Satz genug Zeit zum Lesen?",
    ],
  },
  "digital-memory-book": {
    title: [
      "How do I create a digital memory book with videos?",
      "Wie erstelle ich ein Erinnerungsbuch mit Videos?",
    ],
    film: 1,
    occasion: "family",
    related: "video-memory-book",
    answer: [
      "Start with your film storyboard. In an edition with a digital memory book, choose up to six spreads, pair each with a scene and add captions, videos or a letter.",
      "Öffne bei einer Ausgabe mit digitalem Erinnerungsbuch das Storyboard. Wähle bis zu sechs Doppelseiten mit Filmszenen und ergänze Texte, Videos oder einen Brief.",
    ],
    detail: [
      "In Ellie’s example book, the film tells you who got the first pancake. Turn over the next photo and you learn just how Ellie liked hers. Think of a detail you could slip behind a picture for someone to find on a second reading.",
      "In Ellies Beispielbuch verrät der Film, wer den ersten Pfannkuchen bekam. Erst auf der Rückseite des nächsten Fotos erfährst du, wie Ellie ihn am liebsten aß. Welche kleine Überraschung könnte jemand in deinem Buch beim zweiten Durchblättern entdecken?",
    ],
    heading: [
      "What goes on the first, middle and last pages?",
      "Was gehört an den Anfang, in die Mitte und ans Ende?",
    ],
    steps: [
      [
        "Open “Your memory book” on the storyboard. Start with “Film & dedication” and a picture the recipient will recognize. The first visible spread supplies the cover photo.",
        "Choose a source scene for a middle spread. A caption might say “Sunday lunch, 1996.” Under “Hidden note” you could add the family recipe. Attach any matching video to that scene in the storyboard.",
        "End with a letter. Write a few sentences addressed to the person receiving the book and sign them. Check every spread in the preview, approve your film scenes, then approve the book.",
      ],
      [
        "Öffne „Dein Erinnerungsbuch“ im Storyboard. Beginne mit „Film und Widmung“ und einem vertrauten Bild. Das Foto der ersten sichtbaren Doppelseite wird zum Titelbild.",
        "Wähle für die Mitte eine Quellszene. Unter dem Foto könnte „Sonntagsessen, 1996“ stehen, im Feld „Versteckte Notiz“ das Familienrezept. Ein passendes Video fügst du im Storyboard bei der Szene hinzu.",
        "Schließe mit einem persönlichen Brief und deiner Unterschrift ab. Blättere in der Vorschau durch alle Seiten. Gib zuerst die Filmszenen frei und anschließend das Buch.",
      ],
    ],
    check: [
      "Who can read a hidden note in the book?",
      "Wer kann eine versteckte Notiz lesen?",
    ],
    advice: [
      "Anyone who can open the book can turn the photo over. Keep surprises there that you are happy for every reader to see. Revoking a private link stops future access through that link. Anyone who saved an offline copy can still open it.",
      "Alle, die das Buch öffnen können, dürfen auch das Foto umdrehen. Schreib auf die Rückseite nur, was alle Mitlesenden erfahren dürfen. Wenn du den privaten Link sperrst, bleiben bereits gespeicherte Offline-Kopien weiterhin lesbar.",
    ],
  },
  "interactive-photo-book": {
    title: [
      "An interactive photo book for comparing family photos",
      "Ein interaktives Fotobuch für früher und heute",
    ],
    film: 2,
    occasion: "family",
    related: "grandparents-anniversary-video",
    answer: [
      "Add two photos as scenes, pair them in the older scene and choose “Then and now” for the book spread. Readers can slide between the two views.",
      "Lege für beide Fotos je eine Szene an. Verbinde sie beim älteren Bild und wähle im interaktiven Fotobuch „Damals und heute“ für die Doppelseite.",
    ],
    detail: [
      "In the anniversary book, a reader can move from a wedding portrait to the couple’s first dance fifty years later. Try two pictures with the same gesture, like a hand resting on a shoulder. Even when the rooms are different, your eye knows where to look.",
      "Im Buch zur goldenen Hochzeit kannst du vom Hochzeitsfoto zum ersten Tanz fünfzig Jahre später wechseln. Such zwei Bilder mit derselben Geste, etwa einer Hand auf der Schulter. Selbst wenn der Ort sich verändert hat, fällt der Blick sofort auf die vertraute Bewegung.",
    ],
    heading: [
      "How do I line up two photographs for the slider?",
      "Wie richte ich die Fotos für den Vergleich aus?",
    ],
    steps: [
      [
        "Pick a fixed point in the older photo. If you take a new picture, match the camera height and place a window frame or table edge in the same part of the image.",
        "Add both photos to the storyboard. Open “Timing, date & comparison” on the older scene. Under “Then and now” select the newer photo by its scene number.",
        "In a book edition, choose that older scene as the source and “Then and now” as the page style. Preview the middle position. If the divider cuts through a face, try a wider crop.",
      ],
      [
        "Such auf dem alten Bild einen festen Bezugspunkt. Wenn du das neue Foto selbst machst, halte die Kamera auf derselben Höhe. Richte sie so aus, dass ein Fensterrahmen oder eine Tischkante an derselben Stelle liegt.",
        "Füge beide Fotos ins Storyboard ein. Öffne beim älteren Bild „Dauer, Datum und Vergleich“. Wähle unter „Damals und heute“ das neuere Foto anhand der Szenennummer aus.",
        "Wähle in einer Ausgabe mit Buch die ältere Szene als Quellszene und „Damals und heute“ als Seitentyp. Prüfe die Mittelstellung in der Vorschau. Liegt die Trennlinie auf einem Gesicht, probiere einen größeren Bildausschnitt.",
      ],
    ],
    check: [
      "Can I see each photo without dragging the divider?",
      "Geht der Vergleich auch ohne Ziehen?",
    ],
    advice: [
      "Yes. Open the comparison and tap “Then” for the earlier picture or “Now” for the later one. On a keyboard, focus the slider and use the left and right arrow keys. Add the years to the caption so readers can place each picture.",
      "Ja. Öffne den Vergleich und tippe für das frühere Foto auf „Damals“, für das neuere auf „Heute“. Mit der Tastatur erreichst du den Regler über die Tabulatortaste und bewegst ihn mit den Pfeiltasten. Beide Jahreszahlen passen gut unter das Foto.",
    ],
  },
  "video-memory-book": {
    title: [
      "How to add a video to a memory book page",
      "Wie füge ich ein Video ins Fotobuch ein?",
    ],
    film: 5,
    occasion: "family",
    related: "digital-memory-book",
    answer: [
      "Attach an MP4, MOV or WebM clip to a scene and use it on a memory book spread. Choose a clip up to 30 seconds long and under 20 MB.",
      "Hänge ein Video als MP4, MOV oder WebM an eine Szene und wähle sie im Fotobuch aus. Wähle einen Clip bis 30 Sekunden und unter 20 MB.",
    ],
    detail: [
      "A photo of Grandma’s blue mug shows what she meant by a cup of flour. A few seconds of video could show how she leveled it with the back of a knife. Look for one movement or sound a still picture leaves out.",
      "Ein Foto von Omas blauem Becher zeigt, was sie mit einer Tasse Mehl meinte. Ein paar Sekunden Film könnten zeigen, wie sie das Mehl mit dem Messerrücken glattstrich. Such in deinen Aufnahmen nach einer Bewegung oder einem Geräusch, das dem Foto fehlt.",
    ],
    heading: [
      "How do I get the picture, clip and sound right?",
      "Wie stimmen Foto, Video und Ton überein?",
    ],
    steps: [
      [
        "Trim a copy on your phone so it starts just before the action and ends after the sound dies away. Check the entire clip for private conversations before sharing.",
        "On the storyboard, open the scene with the matching photo. Choose “Add a short video”, review the recording and select “Use this video”. In the book editor, choose that scene for the spread.",
        "Play the film preview and check the scene length. The clip stops when the scene ends. If the scene lasts longer, the photo fills the remaining time. A voice note takes priority over the clip’s sound.",
      ],
      [
        "Schneide auf dem Handy eine Kopie zu. Beginne kurz vor der Bewegung und lass den Ton ausklingen. Hör den ganzen Clip an, damit private Gespräche im Hintergrund auch privat bleiben.",
        "Öffne im Storyboard die Szene mit dem passenden Foto. Wähle „Kurzes Video hinzufügen“, prüfe die Aufnahme und tippe auf „Dieses Video verwenden“. Wähle diese Szene im Buch für die Doppelseite aus.",
        "Prüfe in der Filmvorschau die Länge der Szene. Mit der Szene endet auch der Clip. Ist er kürzer, siehst du für die restliche Zeit das Foto. Eine Sprachnachricht hat Vorrang vor dem Videoton.",
      ],
    ],
    check: [
      "Does the book play the entire clip?",
      "Kann ich im Buch den ganzen Clip abspielen?",
    ],
    advice: [
      "Yes. “Watch clip” plays the uploaded video separately, even when the film uses only the first few seconds. Open the book preview to check both versions. To keep a moment out of the book, cut it from your copy before uploading.",
      "Ja. Über „Clip ansehen“ läuft das hochgeladene Video für sich, selbst wenn im Film nur die ersten Sekunden vorkommen. Prüfe beide Fassungen in der Buchvorschau. Was im Buch fehlen soll, schneidest du schon vor dem Hochladen aus deiner Kopie heraus.",
    ],
  },
  "wedding-anniversary-video": {
    title: [
      "A wedding anniversary video about your first home",
      "Ein Video zum Hochzeitstag über euer erstes Zuhause",
    ],
    film: 8,
    occasion: "anniversary",
    related: "family-timeline-maker",
    answer: [
      "For a wedding anniversary video, pair a picture of your first home with one from today. Tell the story of an improvised meal or a small ritual you still keep.",
      "Nimm für das Video zum Hochzeitstag ein Bild eurer ersten Wohnung und eines von heute. Erzähl, wie aus einer spontanen Idee eine gemeinsame Tradition wurde.",
    ],
    detail: [
      "In Our First Apartment, two forks and a room without chairs explain why a couple still eats on the floor every anniversary. Is there a small thing you both remember buying together? Check an old moving box for a key ring, a receipt or a chipped plate.",
      "In „Unsere erste Wohnung“ erklären zwei Gabeln und ein Zimmer ohne Stühle, warum ein Paar bis heute am Jahrestag auf dem Boden isst. Weißt du noch, was ihr euch als Erstes zusammen gekauft habt? Vielleicht findest du in einem Umzugskarton noch den Kassenzettel.",
    ],
    heading: [
      "What if there’s no photo of our first apartment?",
      "Was, wenn es kein Foto der ersten Wohnung gibt?",
    ],
    steps: [
      [
        "Photograph something you still own from that time. Try an opening like “This was the only lamp in our first apartment.” Keep the curious part for the second image.",
        "Tell the story only your partner would know. “Every night we carried it from the kitchen to the bedroom.” Add a picture of the two of you from that year.",
        "Show where the lamp lives now. End with “It’s still on your side of the bed. Happy anniversary.” If you’re making the film for your parents, ask each of them where that object ended up.",
      ],
      [
        "Fotografiere etwas, das ihr von damals noch habt. „Das war die einzige Lampe in unserer ersten Wohnung.“ Heb dir die kleine Überraschung für das zweite Bild auf.",
        "Erzähl, was nur ihr beide wisst. „Wir haben sie jeden Abend von der Küche ins Schlafzimmer getragen.“ Dazu passt ein Foto von euch beiden aus diesem Jahr.",
        "Zeig, wo die Lampe heute steht. „Immer noch auf deiner Seite vom Bett. Alles Liebe zum Hochzeitstag.“ Machst du den Film für deine Eltern, frag beide getrennt, wo der Gegenstand gelandet ist.",
      ],
    ],
    check: [
      "Can I make the anniversary film in German?",
      "Kann ich den Film auf Deutsch gestalten?",
    ],
    advice: [
      "Yes. Set the film language to German on the storyboard and write your captions in German. Changing the interface language keeps your personal words intact. Read names and nicknames aloud before recording, especially if your family switches languages mid-sentence.",
      "Ja. Wähle im Storyboard unter „Filmsprache“ Deutsch und schreib die Untertitel auf Deutsch. Wenn du die Sprache der Oberfläche wechselst, bleiben deine eigenen Texte erhalten. Sprich Namen und Kosenamen vor der Aufnahme einmal laut aus, gerade wenn ihr zwischen zwei Sprachen wechselt.",
    ],
  },
  "retirement-video-maker": {
    title: [
      "How to make a retirement video with coworkers",
      "Ein Abschiedsvideo zum Ruhestand mit dem Team",
    ],
    film: 7,
    occasion: "retirement",
    related: "family-documentary-maker",
    answer: [
      "Ask coworkers for one habit they’ll miss and family for a plan for the first day off. Connect the two with a photo from a typical day at work.",
      "Frag im Team nach einer Gewohnheit, die allen fehlen wird, und in der Familie nach dem ersten freien Tag. Verbinde beides mit einem Foto aus dem Arbeitsalltag.",
    ],
    detail: [
      "In The Last Monday, Dad sets the alarm even earlier on his first day of retirement. A fishing trip explains why. Think of a clock, lunchbox or pair of work boots that could show the change from a working day to a day of his own.",
      "In „Der letzte Montag“ stellt Papa den Wecker am ersten Tag im Ruhestand noch früher als sonst. Der Grund ist ein Angelausflug. Was erzählt bei euch vom neuen Alltag? Vielleicht sind es die Arbeitsschuhe, die jetzt vor der Gartentür stehen.",
    ],
    heading: [
      "What should I ask people to record for a retirement tribute?",
      "Was können Kolleginnen und Kollegen für den Abschied aufnehmen?",
    ],
    steps: [
      [
        "Start with your own photo and a memory. Keep the opening, then use “Invite family” on the storyboard to send a private invitation to the people taking part.",
        "Give the team a question they can answer in one breath. “What did Ruth teach you on your first shift?” A new hire and a longtime colleague may have very different answers.",
        "Ask a relative to record a concrete invitation for the first free morning. Set a deadline that leaves time to check names, listen to every message and choose the closing wish.",
      ],
      [
        "Beginne mit einem eigenen Foto und einer Erinnerung. Übernimm den Anfang und öffne im Storyboard „Familie einladen“. Den privaten Einladungslink kannst du auch an dein Team schicken.",
        "Stell eine Frage, die sich in einem Satz beantworten lässt. „Was hat Ruth dir in deiner ersten Schicht gezeigt?“ Wer gerade angefangen hat, erinnert sich vielleicht an etwas ganz anderes als jemand, der seit Jahren dabei ist.",
        "Bitte die Familie um eine konkrete Einladung für den ersten freien Morgen. Plane vor der Feier Zeit ein, um Namen zu prüfen, alle Grüße anzuhören und einen Schlusswunsch auszuwählen.",
      ],
    ],
    check: [
      "Can colleagues send messages without seeing the whole film?",
      "Kann das Team Grüße schicken, ohne den Entwurf zu sehen?",
    ],
    advice: [
      "Yes. Contributors can submit a memory without seeing your draft. Anyone with the invitation can read the question and chapter names, so leave out client details. Check photos for visible screens or badges. You decide which messages to approve and can finish without waiting for everyone.",
      "Ja. Eingeladene können etwas beitragen, ohne deinen Entwurf zu sehen. Wer den Link hat, sieht die Frage und die Kapitelnamen. Lass Kundendaten weg und prüfe Fotos auf lesbare Bildschirme und Ausweise. Du wählst die Beiträge aus und kannst den Film auch ohne alle Antworten fertigstellen.",
    ],
  },
  "memorial-video-maker": {
    title: [
      "How to make a quiet memorial video together",
      "Gemeinsam ein stilles Erinnerungsvideo gestalten",
    ],
    film: 9,
    occasion: "memorial",
    related: "video-memory-book",
    answer: [
      "Begin a memorial video with a photo you feel ready to share. Add one memory in writing, invite others if they wish and leave time to sit with the last picture.",
      "Beginne das Erinnerungsvideo mit einem Foto, das du teilen möchtest. Schreib eine Erinnerung dazu. Lass am Ende Zeit, das letzte Bild in Ruhe anzusehen.",
    ],
    detail: [
      "In The Things You Left Us, three gardens bloom from the same packet of sunflower seeds. A familiar garden or the handwriting on a seed packet can be a gentle place to begin. You can tell the story entirely in captions if speaking feels difficult.",
      "Im Film „Was du uns hinterlassen hast“ blühen in drei Gärten Sonnenblumen aus derselben Tüte. Vielleicht fällt dir der Anfang mit einem vertrauten Garten oder der Handschrift auf der Samentüte leichter. Wenn dir das Sprechen schwerfällt, kannst du die Erinnerung auch ganz in Untertiteln erzählen.",
    ],
    heading: [
      "Which photos and words could I use for a memorial?",
      "Welche Bilder und Worte passen zu einer Gedenkfeier?",
    ],
    steps: [
      [
        "Choose a portrait or a place the person loved. Name one thing you remember seeing there. Try a line like “You always left your gloves on the windowsill.”",
        "Offer relatives the chance to send a private message or just watch. Ask permission before including someone’s voice, even if the recording was already shared in a family chat.",
        "Close on a familiar detail, perhaps the same windowsill with a flower in a jar. Write a short dedication. Play the ending once with music and once in silence to see which feels right.",
      ],
      [
        "Such ein Porträt oder einen Lieblingsort aus. Woran erinnerst du dich beim Anblick des Fotos? Oft reicht ein Satz wie „Deine Handschuhe lagen immer auf der Fensterbank.“",
        "Lass Angehörige selbst entscheiden, ob sie einen persönlichen Gruß schicken oder einfach zuschauen möchten. Frag nach, bevor du eine Stimme verwendest, auch wenn die Aufnahme schon im Familienchat war.",
        "Kehre zum Schluss zu einem vertrauten Detail zurück. Vielleicht steht heute eine Blume im Glas auf derselben Fensterbank. Ergänze eine kurze Widmung und probiere aus, wie der Schluss mit Musik und in Stille wirkt.",
      ],
    ],
    check: [
      "How can we show the film privately at a service?",
      "Wie zeigen wir den Film im kleinen Kreis?",
    ],
    advice: [
      "Agree with the family on who should see the film. Download the finished MP4 and test it on the venue’s screen with the internet disconnected. Ask one trusted person to handle playback so nobody has to manage a phone during the service.",
      "Besprecht in der Familie, wer den Film sehen soll. Lade die fertige MP4-Datei herunter und teste sie ohne Internet auf dem Bildschirm vor Ort. Bitte eine vertraute Person, das Abspielen zu übernehmen, damit ihr während der Feier Zeit füreinander habt.",
    ],
  },
  "family-timeline-maker": {
    title: [
      "How to build a family timeline with missing dates",
      "Eine Familienchronik mit unbekannten Jahreszahlen",
    ],
    film: 6,
    occasion: "family",
    related: "interactive-photo-book",
    answer: [
      "Give each family milestone a photo and a short title. Use exact dates where you know them, mark an estimated year as “around 1985” and leave unknown dates blank.",
      "Gib jedem Ereignis ein Foto und einen Titel. Trage sichere Daten ein, kennzeichne Schätzungen mit „um 1985“ und lass unbekannte Daten in der Chronik offen.",
    ],
    detail: [
      "In Before We Existed, an old bus ticket gives the family a year, 1982. It takes a second clue to explain why Dad rode the bus to a job two streets away. Mom was the driver. Keep the date on the ticket separate from any guess about when they met.",
      "In „Bevor es uns gab“ liefert ein alter Busfahrschein die Jahreszahl 1982. Warum fuhr Papa für zwei Straßen mit dem Bus zur Arbeit? Mama saß am Steuer. Der Fahrschein belegt das Jahr der Fahrt. Wann sich die beiden kennengelernt haben, ist eine eigene Frage.",
    ],
    heading: [
      "How do I put old photographs in chronological order?",
      "Wie bringe ich alte Fotos in die richtige Reihenfolge?",
    ],
    steps: [
      [
        "Open “Timing, date & comparison” for a scene. Give it a title such as “The first apartment” and add the town. If you know the day, use the confirmed date field.",
        "Ask someone who was there whether the photo came before or after an event you can date. When all you know is “before the move”, keep that wording in the caption.",
        "Sort the storyboard by date and check the result. The opening stays first. The remaining scenes sort by the year or date entered, including approximate years. Photos without a year go to the end. Move them into place by hand.",
      ],
      [
        "Öffne bei einer Szene „Dauer, Datum und Vergleich“. Gib ihr einen Titel wie „Die erste Wohnung“ und ergänze den Ort. Kennst du den genauen Tag, trage ihn als bestätigtes Datum ein.",
        "Frag jemanden, der dabei war, ob das Foto vor oder nach einem bekannten Ereignis entstand. Weißt du nur „vor dem Umzug“, schreib genau das unter das Bild.",
        "Sortiere das Storyboard nach Datum und prüfe das Ergebnis. Der Anfang bleibt stehen. Danach zählen das eingetragene Datum oder Jahr, auch bei Schätzungen. Bilder ohne Jahreszahl landen am Ende. Verschiebe sie von Hand an die passende Stelle.",
      ],
    ],
    check: [
      "What if two relatives remember the year differently?",
      "Was, wenn sich zwei Verwandte an verschiedene Jahre erinnern?",
    ],
    advice: [
      "Leave the date open and preserve both accounts in their own words. A relative might remember a song on the radio while someone else remembers the house. Use the detail they agree on as the title and check the final dedication after sorting.",
      "Lass das Datum offen und halte beide Erinnerungen in den Worten der jeweiligen Person fest. Vielleicht erinnert sich jemand an das Lied im Radio, ein anderer an das Haus. Nimm als Titel, worüber sich beide einig sind. Prüfe nach dem Sortieren noch einmal die Widmung am Schluss.",
    ],
  },
  "photo-restoration": {
    title: [
      "How to restore old photos for a family film",
      "Alte Fotos für den Familienfilm restaurieren",
    ],
    film: 3,
    occasion: "family",
    related: "family-documentary-maker",
    answer: [
      "Scan the full print in color and save a copy. Adjust light and contrast on a preview, then compare faces and fine details with the original before approval.",
      "Scanne den ganzen Abzug in Farbe und sichere eine Kopie. Passe Licht und Kontrast an. Vergleiche vor der Freigabe Gesichter und feine Details mit dem Original.",
    ],
    detail: [
      "In Behind the Camera, a reflection in the corner of an old photograph changes the whole birthday story. Check the edges before you crop. A face in a mirror, a shop sign or a handwritten date in the border might be the only clue you have.",
      "In „Hinter der Kamera“ verändert eine Spiegelung am Rand eines alten Fotos die ganze Geburtstagsgeschichte. Schau vor dem Zuschneiden in alle vier Ecken. Vielleicht ist das Gesicht im Spiegel, ein Ladenschild oder ein Datum am Rand dein einziger Hinweis.",
    ],
    heading: [
      "How can I improve a faded print without losing detail?",
      "Wie rette ich ein verblasstes Foto, ohne Details zu verlieren?",
    ],
    steps: [
      [
        "Scan both sides if there’s writing on the back. With a phone, lay the print flat near a window, turn off the flash and hold the camera parallel to the paper. Save an untouched copy.",
        "Upload a JPEG or PNG under 20 MB. In an edition with restorations, open “Restore an old photo” in the scene. Try balancing color and light first. Check the brightest areas for detail.",
        "Preview the result beside the original. Look at eyelashes, shirt patterns and small letters. If they have bright outlines, try a version with sharpening off. Approve the version you want in the film.",
      ],
      [
        "Scanne auch die Rückseite, wenn dort etwas steht. Wenn du dein Handy nutzt, leg das Foto flach ans Fenster. Schalte den Blitz aus und halte die Kamera parallel zum Papier. Sichere eine unbearbeitete Kopie.",
        "Lade ein JPEG oder PNG unter 20 MB hoch. Bei einer Ausgabe mit Restaurierungen öffnest du in der Szene „Altes Foto restaurieren“. Gleiche zuerst Farbe und Licht aus. Erkennst du in hellen Stellen noch Einzelheiten?",
        "Vergleiche die Vorschau mit dem Original. Achte auf Wimpern, Hemdmuster und kleine Buchstaben. Siehst du helle Ränder, probiere eine Fassung ohne Schärfung. Gib das Bild frei, das du im Film verwenden möchtest.",
      ],
    ],
    check: [
      "Can I switch back to the original photo?",
      "Kann ich wieder das Originalfoto verwenden?",
    ],
    advice: [
      "Yes. Approval uses one restoration for that photograph. “Restore original” puts the unedited image back in the scene. If you see an option to colorize a black-and-white photo, the colors are estimates and the external service requires your permission.",
      "Ja. Mit der Freigabe wird für dieses Foto eine Restaurierung angerechnet. „Original wiederherstellen“ setzt das unbearbeitete Bild wieder in die Szene ein. Falls du ein Schwarz-Weiß-Foto einfärben kannst, braucht der externe Dienst deine Zustimmung. Die Farben sind Schätzungen.",
    ],
  },
};
