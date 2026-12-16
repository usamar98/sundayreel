type Pair = [string, string];
type Guide = {
  title: Pair;
  answer: Pair;
  film: number;
  detail: Pair;
  advice: Pair;
  related: string;
};
export const guides: Record<string, Guide> = {
  "birthday-video-for-mom": {
    title: [
      "How do I make a birthday video for my mother?",
      "Wie mache ich ein Geburtstagsvideo für Mama?",
    ],
    film: 1,
    related: "digital-memory-book",
    answer: [
      "Begin with something she did every week. Pick a picture from the kitchen, the school run or the garden. Describe what she did in one sentence, then say what you notice about it today.",
      "Nimm eine Kleinigkeit, die sie jede Woche für dich getan hat. Such ein Foto aus der Küche, vom Schulweg oder aus dem Garten. Beschreibe in einem Satz, was sie tat und was dir heute daran auffällt.",
    ],
    detail: [
      "In Ellie’s film the plate changes hands. You can do the same with a photograph of an object you still use. Frame the object first and let her see the face behind it in the next scene.",
      "In Ellies Film wechselt der Teller die Hände. Vielleicht benutzt du selbst noch etwas von ihr. Zeig erst den Gegenstand und im nächsten Bild den Menschen dahinter.",
    ],
    advice: [
      "Ask a sibling for the sound they remember on a Sunday morning. Keep both versions if you recall it differently.",
      "Frag deine Geschwister, welches Geräusch sie mit einem Sonntagmorgen verbinden. Wenn ihr euch unterschiedlich erinnert, lass beide Stimmen zu Wort kommen.",
    ],
  },
  "birthday-video-for-dad": {
    title: [
      "A birthday film for Dad, in his own words",
      "Ein Geburtstagsfilm für Papa mit seinen eigenen Worten",
    ],
    film: 0,
    related: "family-documentary-maker",
    answer: [
      "Choose a photo from a journey you took often. Name the place you were going, then tell Dad which part of that journey you still think about.",
      "Nimm ein Foto von einem Weg, den ihr oft zusammen gefahren seid. Nenne das Ziel und erzähle Papa, an welche Stelle du noch heute denkst.",
    ],
    detail: [
      "A good opening leaves time for the answer. In The Long Way Home the question comes five seconds in. The answer stays on screen for six seconds. Read your line aloud once to check its pace.",
      "Ein guter Einstieg lässt Zeit für die Antwort. Beim langen Heimweg kommt die Frage nach fünf Sekunden. Die Antwort steht sechs Sekunden im Bild. Lies deinen Satz einmal laut, um das Tempo zu prüfen.",
    ],
    advice: [
      "If you only remember the gist, use your own words. Save quotation marks for a line you know he said.",
      "Wenn du dich nur an den Sinn erinnerst, formuliere ihn selbst. Setze nur das in Anführungszeichen, was er wirklich gesagt hat.",
    ],
  },
  "grandparents-anniversary-video": {
    title: [
      "A golden anniversary video for your grandparents",
      "Ein Video zur goldenen Hochzeit von Oma und Opa",
    ],
    film: 2,
    related: "interactive-photo-book",
    answer: [
      "Pair a wedding photograph with one taken this year. Ask each generation to remember an ordinary thing the couple still do together fifty years on.",
      "Kombiniere das Hochzeitsfoto mit einem Bild von diesem Jahr. Frag jede Generation, was die beiden nach fünfzig Jahren immer noch gern zusammen machen.",
    ],
    detail: [
      "For a party, keep one version of the toast short enough to read from the back of the room. Download the approved film ahead of time and check the volume on the actual TV.",
      "Halte den Trinkspruch so kurz, dass man ihn auch in der letzten Reihe lesen kann. Lade den fertigen Film im Voraus herunter und prüfe die Lautstärke am Fernseher.",
    ],
    advice: [
      "Can grandparents watch without installing an app? Yes. Open the private link in a current browser or scan the gift card. Streaming requires an internet connection. Send the PIN separately if you set one.",
      "Brauchen die Großeltern eine App? Nein. Sie öffnen den privaten Link im Browser oder scannen die Geschenkkarte. Zum Streamen brauchen sie Internet. Schick eine vereinbarte PIN getrennt.",
    ],
  },
  "family-documentary-maker": {
    title: [
      "Can I make a family film from old photos?",
      "Kann ich aus alten Fotos einen Familienfilm erstellen?",
    ],
    film: 4,
    related: "photo-restoration",
    answer: [
      "Yes. Start with a scan and the story of what happened outside the frame. Add a present-day scene to show what has changed or what your family still does.",
      "Ja. Beginne mit einem Scan und erzähle, was außerhalb des Bildes passierte. Zeig anschließend mit einem aktuellen Foto, was sich verändert hat oder geblieben ist.",
    ],
    detail: [
      "Build three chapters around one question. Show the beginning, a moment that changed things and a personal closing line. A shorter set of connected photographs is often easier to follow than a whole album in date order.",
      "Erzähle drei Kapitel rund um eine Frage. Zeige den Anfang, einen Wendepunkt und einen persönlichen Schluss. Wenige zusammenhängende Bilder lassen sich oft besser verfolgen als ein ganzes Album.",
    ],
    advice: [
      "Can I make a film without recording my voice? Yes. Use written captions with the instrumental score or switch off music. A recording is optional.",
      "Geht es auch ohne meine Stimme? Ja. Nutze Text mit Instrumentalmusik oder schalte die Musik aus. Eine Aufnahme ist freiwillig.",
    ],
  },
  "digital-memory-book": {
    title: [
      "How do I create a digital memory book with videos?",
      "Wie erstelle ich ein digitales Erinnerungsbuch mit Videos?",
    ],
    film: 1,
    related: "video-memory-book",
    answer: [
      "Build your film first. In a book edition, open the memory book on your storyboard, choose a scene for each spread and add a line the photograph cannot tell on its own.",
      "Erstelle zuerst deinen Film. Bei einer Ausgabe mit Buch öffnest du das Erinnerungsbuch im Storyboard. Wähle für jede Doppelseite eine Szene und ergänze, was das Foto allein nicht verrät.",
    ],
    detail: [
      "Use the front for a caption that makes sense to everyone. Leave a second message behind the photograph for the person turning it over. A handwritten recipe or a family saying works well here.",
      "Vorne steht eine Bildunterschrift, die alle verstehen. Hinter dem Foto wartet eine zweite Nachricht für die Person, die es umdreht. Dafür eignen sich Rezepte oder Familiensprüche.",
    ],
    advice: [
      "Review the film, names, notes and side-by-side photographs together before sharing. A saved offline copy stays with its recipient after a link is revoked.",
      "Prüfe Film, Namen, Notizen und Vergleichsbilder vor dem Teilen. Eine gespeicherte Offline-Kopie bleibt auch nach dem Widerruf des Links erhalten.",
    ],
  },
  "interactive-photo-book": {
    title: [
      "A photo book you can turn over and compare",
      "Ein interaktives Fotobuch zum Umdrehen und Vergleichen",
    ],
    film: 2,
    related: "grandparents-anniversary-video",
    answer: [
      "Choose two photos with a similar angle. In the scene editor pick a second photo, then select the comparison style on the corresponding book spread.",
      "Such zwei Bilder mit ähnlichem Blickwinkel aus. Wähle in der Szene ein zweites Foto und auf der passenden Buchseite den Vorher-Nachher-Vergleich.",
    ],
    detail: [
      "Line up something that has stayed put, such as a doorway, a tree or the edge of the table. Keep faces away from the center if you want both expressions visible at the halfway position.",
      "Richte die Fotos an einer Tür, einem Baum oder der Tischkante aus. Liegen die Gesichter etwas seitlich, erkennt man in der Mitte des Vergleichs beide Ausdrücke.",
    ],
    advice: [
      "The reader can drag the divider, use the arrow keys on the slider or tap Then and Now to see each photograph by itself.",
      "Im Buch kannst du die Trennlinie ziehen, den Regler mit den Pfeiltasten bedienen oder mit Damals und Heute jedes Foto einzeln ansehen.",
    ],
  },
  "video-memory-book": {
    title: [
      "Which video belongs on a memory book page?",
      "Welches Video passt ins Fotobuch?",
    ],
    film: 5,
    related: "digital-memory-book",
    answer: [
      "Pick a clip with a beginning and an end. A laugh after the candles go out or the sound of a spoon touching a familiar mug often needs only a few seconds.",
      "Nimm einen Clip mit erkennbarem Anfang und Ende. Für das Lachen nach dem Auspusten der Kerzen oder den Klang eines Löffels in der Lieblingstasse reichen oft Sekunden.",
    ],
    detail: [
      "Attach a short clip to its matching scene. Listen once with headphones. If you prefer your spoken memory, add a voice note and check the mix in the full review.",
      "Hänge den Clip an die passende Szene. Hör ihn mit Kopfhörern an. Wenn deine Erzählung wichtiger ist, ergänze eine Sprachnachricht und prüfe den Ton in der Gesamtvorschau.",
    ],
    advice: [
      "Can I download the finished video? The organizer can download the paid MP4. The person receiving the book can save the film only if downloads are enabled.",
      "Kann ich das fertige Video herunterladen? Die organisierende Person kann die bezahlte MP4-Datei speichern. Beschenkte können das nur mit Downloadfreigabe.",
    ],
  },
  "wedding-anniversary-video": {
    title: [
      "An anniversary film about the life between the photos",
      "Ein Film zum Hochzeitstag über das Leben zwischen den Bildern",
    ],
    film: 8,
    related: "family-timeline-maker",
    answer: [
      "Start with the place you lived together first. Find a picture of the room and describe the thing you were missing. Then show the tradition you made out of it.",
      "Beginne in eurer ersten gemeinsamen Wohnung. Beschreibe anhand eines Fotos, was euch damals gefehlt hat. Zeige danach, welche Tradition daraus entstand.",
    ],
    detail: [
      "For a surprise, let the first image linger before revealing the connection. In Our First Apartment the moving boxes come before the anniversary dinner.",
      "Lass das erste Foto kurz wirken, bevor du die Verbindung auflöst. In Unsere erste Wohnung kommen die Umzugskartons vor dem Essen am Jahrestag.",
    ],
    advice: [
      "Can I make it in German? Yes. Select German for the film, write your own German captions and check the pronunciation of names in any recording.",
      "Geht das auf Deutsch? Ja. Wähle Deutsch als Filmsprache, schreibe deine eigenen Untertitel und prüfe die Aussprache von Namen in den Aufnahmen.",
    ],
  },
  "retirement-video-maker": {
    title: [
      "A retirement film for the first day off",
      "Ein Abschiedsvideo für den ersten freien Tag",
    ],
    film: 7,
    related: "family-documentary-maker",
    answer: [
      "Open on an object from the working day. A clock, a lunchbox or a pair of boots can say more about forty years than a list of job titles.",
      "Beginne mit einem Gegenstand aus dem Berufsalltag. Eine Uhr, eine Brotdose oder Arbeitsschuhe können mehr über vierzig Jahre erzählen als eine Liste von Stellen.",
    ],
    detail: [
      "Ask one colleague for a habit and one relative for a plan. Let the film move from what everyone will miss to what the retiree can finally look forward to.",
      "Frag im Kollegenkreis nach einer Gewohnheit und in der Familie nach einem Plan. Erzähle erst, was alle vermissen werden, und dann, worauf sich die Person freuen kann.",
    ],
    advice: [
      "Can multiple people contribute? Yes. Keep your opening, send a private invitation and review submissions before you include them. You can finish without waiting.",
      "Können mehrere mitmachen? Ja. Übernimm den Anfang, verschicke eine private Einladung und prüfe die Beiträge. Du kannst den Film auch ohne weitere Antworten fertigstellen.",
    ],
  },
  "memorial-video-maker": {
    title: [
      "Making a quiet memorial film together",
      "Gemeinsam ein stilles Erinnerungsvideo gestalten",
    ],
    film: 9,
    related: "video-memory-book",
    answer: [
      "Choose one ordinary memory you feel ready to share. A garden, a familiar room or a handwritten card can open the film without asking anyone to speak.",
      "Wähle eine alltägliche Erinnerung, die du teilen möchtest. Ein Garten, ein vertrautes Zimmer oder eine handgeschriebene Karte können den Film ohne gesprochene Worte eröffnen.",
    ],
    detail: [
      "Give people the choice to contribute privately or simply watch. When dates or versions differ, leave the date blank or let two people tell the same moment in their own words.",
      "Lass allen die Wahl zwischen einem privaten Beitrag und dem Zuschauen. Wenn Daten oder Erinnerungen voneinander abweichen, lass das Datum offen oder beide Stimmen zu Wort kommen.",
    ],
    advice: [
      "Check who is comfortable being shown. Review the quiet spaces as well as the words. Share the link only with those the family has chosen.",
      "Kläre, wer gezeigt werden möchte. Lass beim Prüfen auch die stillen Stellen wirken. Teile den Link nur mit den Menschen, die die Familie ausgewählt hat.",
    ],
  },
  "family-timeline-maker": {
    title: [
      "How to build a family timeline with missing dates",
      "Eine Familienchronik mit Lücken im Kalender",
    ],
    film: 6,
    related: "interactive-photo-book",
    answer: [
      "Put confirmed dates on the scenes you know. Add an approximate year when that is all you have, or leave it blank. Keep the order manual if the story makes more sense that way.",
      "Trage gesicherte Daten in den Szenen ein. Wenn du nur das ungefähre Jahr kennst, gib das an oder lass das Feld leer. Du kannst die Reihenfolge auch selbst bestimmen.",
    ],
    detail: [
      "Work from the most reliable clue in a picture. An old ticket might tell you the year. A relative can tell you why someone saved it. Keep the clue and the explanation together.",
      "Beginne mit dem zuverlässigsten Hinweis im Bild. Ein altes Ticket verrät vielleicht das Jahr. Jemand aus der Familie weiß, warum es aufgehoben wurde. Bewahre beides zusammen auf.",
    ],
    advice: [
      "After sorting, replay the last scene. The most recent photo is not always the closing thought you want to leave with someone.",
      "Schau dir nach dem Sortieren den Schluss noch einmal an. Vielleicht möchtest du mit einem anderen Gedanken enden als mit dem neuesten Foto.",
    ],
  },
  "photo-restoration": {
    title: [
      "Preparing a faded photograph for a family film",
      "Ein verblasstes Foto für den Familienfilm aufbereiten",
    ],
    film: 3,
    related: "family-documentary-maker",
    answer: [
      "Scan in color even if the print is black and white. Keep a copy of the whole frame before cropping and save the back separately if someone wrote on it.",
      "Scanne auch Schwarz-Weiß-Abzüge in Farbe. Behalte das gesamte Bild vor dem Zuschneiden und sichere die Rückseite getrennt, wenn dort etwas steht.",
    ],
    detail: [
      "Compare the restored copy against the original at the same size. Look at hair, lettering and window light. If sharpening adds outlines or a face changes, keep the original.",
      "Vergleiche die bearbeitete Kopie in gleicher Größe mit dem Original. Achte auf Haare, Schrift und Fensterlicht. Bei harten Konturen oder veränderten Gesichtern bleib beim Original.",
    ],
    advice: [
      "Use the crop controls to draw attention to the person telling the story. Approve only the result you want the family to see.",
      "Lenke den Blick mit dem Bildausschnitt auf die Person, um die es geht. Übernimm nur das Ergebnis, das du deiner Familie zeigen möchtest.",
    ],
  },
};
