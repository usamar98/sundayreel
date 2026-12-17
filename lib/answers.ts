import {
  defaultMarket,
  quote,
  durationLabel,
  brand,
  limits,
  main,
  price,
  proposedPricing,
} from "./catalog";
import type { Locale } from "./locales";
import { translator } from "./translations";

type HelpSection = {
  id: string;
  heading: string;
  questions: {
    id: string;
    title: string;
    answer: string;
    path?: string;
    link?: string;
  }[];
};

// Use the same ordered questions for the visible sections and the FAQ data.
export function helpSections(locale: Locale): HelpSection[] {
  const { t } = translator(locale);
  const market = defaultMarket(locale);
  const cost =
    price("family", market, locale) +
    " " +
    quote({ tier: "family", market }).currency.toUpperCase();
  return [
    {
      id: "start",
      heading: t("Preview and price", "Vorschau und Preis"),
      questions: [
        {
          id: "about",
          title: t(`What is ${brand}?`, `Was ist ${brand}?`),
          answer: t(
            `${brand} is an online studio for making family documentaries from photos, stories and voice messages. You can watch a film from start to finish or explore the same memories page by page in an interactive book.`,
            `${brand} ist ein Filmstudio im Browser. Aus Fotos, Geschichten und Sprachnachrichten entsteht ein Familienfilm. Du kannst den Film am Stück ansehen oder die Erinnerungen Seite für Seite in einem interaktiven Buch entdecken.`,
          ),
          path: "/examples/the-saturday-bus",
          link: t(
            "Watch a full example film",
            "Einen ganzen Beispielfilm ansehen",
          ),
        },
        {
          id: "free-preview",
          title: t(
            "Can I preview my film without signing up?",
            "Kann ich meinen Film ohne Anmeldung ausprobieren?",
          ),
          answer: t(
            `Yes. Enter the recipient’s name, choose an occasion and confirm you have permission to use the photo. Upload one picture and type or record one memory. The first ${limits.opening} seconds are free. You don’t need an account or a card.`,
            `Ja. Gib den Namen ein, wähle den Anlass und bestätige, dass du das Foto verwenden darfst. Lade ein Bild hoch und schreib eine Erinnerung auf oder sprich sie ein. Die ersten ${limits.opening} Sekunden sind kostenlos. Du brauchst weder Konto noch Kreditkarte.`,
          ),
          path: "/studio",
          link: t("Create a free preview", "Kostenlos ausprobieren"),
        },
        {
          id: "cost",
          title: t(`How much does ${brand} cost?`, `Was kostet ${brand}?`),
          answer:
            t(
              `The family documentary costs ${cost}, paid once. There’s no subscription. You can review the whole storyboard in low resolution before you pay.`,
              `Der Familienfilm kostet einmalig ${cost}. Es gibt kein Abo. Vor dem Kauf kannst du dir das ganze Storyboard in niedriger Auflösung ansehen.`,
            ) +
            (proposedPricing
              ? t(
                  " These packages are in test mode.",
                  " Diese Pakete sind im Testmodus.",
                )
              : ""),
          path: "/pricing",
          link: t("See what’s included", "Preise und Leistungen"),
        },
        {
          id: "length",
          title: t(
            "How long is the finished film and how many photos do I need?",
            "Wie lang wird der Film und wie viele Fotos brauche ich?",
          ),
          answer: t(
            `The family documentary runs for ${durationLabel(main)} seconds and uses ${main.min}–${main.max} different photos. You can include up to ${main.notes} voice notes. If a recording is longer than the time you planned for a photo, allow the picture to stay on screen until the voice finishes.`,
            `Der Familienfilm dauert ${durationLabel(main)} Sekunden. Dafür brauchst du ${main.min}–${main.max} verschiedene Fotos und kannst bis zu ${main.notes} Sprachnachrichten hinzufügen. Wenn eine Aufnahme länger dauert als geplant, zeig das Bild bis zum Ende der Aufnahme.`,
          ),
          path: "/tools/birthday-video-planner",
          link: t("Calculate your running time", "Filmlänge berechnen"),
        },
      ],
    },
    {
      id: "story",
      heading: t("Photos and stories", "Fotos und Geschichten"),
      questions: [
        {
          id: "make-a-film",
          title: t(
            "How do I make a family documentary from old photos?",
            "Wie mache ich aus alten Fotos einen Familienfilm?",
          ),
          answer: t(
            "Scan a print or photograph it in indirect daylight with the camera parallel to the paper. Upload the picture and describe what happened just after it was taken. Once you’ve watched the preview, choose “Keep this opening” to add more photos and arrange the scenes.",
            "Scanne einen Abzug oder fotografiere ihn bei indirektem Tageslicht. Halte die Kamera parallel zum Papier. Lade das Bild hoch und erzähle, was kurz nach der Aufnahme passiert ist. Wähle nach der Vorschau „Diesen Anfang behalten“. Dann kannst du weitere Fotos hinzufügen und die Szenen ordnen.",
          ),
          path: "/family-documentary-maker",
          link: t("Plan a family film", "Einen Familienfilm planen"),
        },
        {
          id: "birthday",
          title: t(
            "How do I make a birthday video for my mother?",
            "Wie gestalte ich ein Geburtstagsvideo für Mama?",
          ),
          answer: t(
            "Start with something she did so often you took it for granted. Pair a photo of the kitchen, for example, with a line about who always got the first pancake. End with a thank-you that tells her what that small gesture means to you today.",
            "Fang mit einer Kleinigkeit an, die für dich früher selbstverständlich war. Zeig zum Beispiel die Küche und erzähle, wer den ersten Pfannkuchen bekam. Bedanke dich am Schluss bei ihr und sag ihr, was diese kleine Geste dir heute bedeutet.",
          ),
          path: "/birthday-video-for-mom",
          link: t("Find a story for Mom", "Ideen für Mama"),
        },
        {
          id: "anniversary",
          title: t(
            "How do I make an anniversary film for my parents?",
            "Wie gestalte ich einen Film zum Hochzeitstag meiner Eltern?",
          ),
          answer: t(
            "Choose an early picture of them and a recent one. Connect the photos with a story from the years in between. Finish by pointing out one thing that never changed, like the way they hold hands.",
            "Wähle ein frühes Foto der beiden und ein aktuelles Bild. Verbinde sie mit einer Geschichte aus den Jahren dazwischen. Zeig am Ende, was sich nie verändert hat, etwa wie die beiden Händchen halten.",
          ),
          path: "/wedding-anniversary-video",
          link: t(
            "Make an anniversary film",
            "Einen Film zum Hochzeitstag gestalten",
          ),
        },
        {
          id: "audio",
          title: t("Can I use my own voice or go without narration?"),
          answer: t(
            "Yes. Your recordings take priority. Where available, a female or male AI narrator can read the text of scenes without audio in English or German. Choose “No AI voice” and mute any recordings for a film with captions and music only.",
            "Ja. Deine Aufnahmen haben Vorrang. Wenn verfügbar, liest eine weibliche oder männliche KI-Stimme Szenen ohne Ton auf Deutsch oder Englisch vor. Für einen Film nur mit Untertiteln und Musik wählst du „Ohne KI“ und schaltest vorhandene Aufnahmen stumm.",
          ),
          path: "/guides/what-to-say-in-a-birthday-video",
          link: t(
            "Read six birthday message ideas",
            "Sechs Ideen für Geburtstagsgrüße",
          ),
        },
        {
          id: "language",
          title: t(
            "Can I make a birthday video in German?",
            "Kann ich ein Geburtstagsvideo auf Deutsch erstellen?",
          ),
          answer: t(
            "Yes. Under “Film language” choose “Deutsch” in the opening preview or storyboard. Write the captions in German and record any voice notes in German. Switching the menus between English and German leaves your own words and recordings unchanged.",
            "Ja. Wähle in der Vorschau oder im Storyboard unter „Filmsprache“ die Option „Deutsch“. Schreib die Untertitel auf Deutsch und sprich deine Texte auf Deutsch ein. Wenn du die Menüsprache wechselst, bleiben deine Texte und Aufnahmen unverändert.",
          ),
          path: "/examples/first-pancake",
          link: t(
            "Watch a birthday opening",
            "Einen Geburtstagsfilm anspielen",
          ),
        },
      ],
    },
    {
      id: "together",
      heading: t("Family and book", "Familie und Buch"),
      questions: [
        {
          id: "family",
          title: t(
            "Can several people contribute to a birthday video?",
            "Können mehrere Personen bei einem Geburtstagsvideo mitmachen?",
          ),
          answer: t(
            "Yes. After keeping your opening, choose “Invite family” in the storyboard. Ask one question and send the private contribution link. Relatives can share a photo, words or a recording without an account. They can’t see your film or other replies. You decide what to include.",
            "Ja. Behalte den Filmanfang und wähle im Storyboard „Familie einladen“. Stell eine Frage und verschicke den privaten Einladungslink. Deine Familie kann ohne Konto ein Foto, einen Text oder eine Aufnahme schicken. Dein Film und andere Antworten bleiben privat. Du entscheidest, was in den Film kommt.",
          ),
          path: "/birthday-video-maker",
          link: t(
            "Plan a group birthday film",
            "Ein gemeinsames Geburtstagsvideo planen",
          ),
        },
        {
          id: "late",
          title: t("What if a message comes in late?"),
          answer: t(
            "You can finish without waiting for every reply. Check “Family messages” in the storyboard for late contributions. After delivery, you can share a memory as a bonus with the private gift or use an available revision to include it in a new cut.",
            "Du kannst den Film abschließen, auch wenn noch Antworten fehlen. Schau im Storyboard unter „Familiennachrichten“ nach. Nach der Übergabe kannst du einen Beitrag als Zugabe zum privaten Geschenk teilen oder ihn bei einer noch verfügbaren Überarbeitung in den Film aufnehmen.",
          ),
          path: "/pricing#revisions",
          link: t("What counts as a revision?", "Was zählt als Überarbeitung?"),
        },
        {
          id: "memory-book",
          title: t(
            "How do I create a digital memory book with videos?",
            "Wie erstelle ich ein digitales Erinnerungsbuch mit Videos?",
          ),
          answer: t(
            "If your package includes a book, open “Your memory book” in the storyboard. Choose up to six spreads from your film scenes. Use “Film & dedication” to play the documentary, add personal notes and arrange the pages. Review the scenes and approve the book before sharing your gift.",
            "Wenn dein Paket ein Buch enthält, öffne im Storyboard „Dein Erinnerungsbuch“. Wähle aus deinen Filmszenen bis zu sechs Doppelseiten. Mit „Film und Widmung“ lässt sich der Film im Buch abspielen. Füge persönliche Notizen hinzu, ordne die Seiten, prüfe die Szenen und gib das Buch vor dem Verschenken frei.",
          ),
          path: "/examples/memory-book",
          link: t(
            "Try the interactive memory book",
            "Im Beispielbuch blättern",
          ),
        },
        {
          id: "offline-book",
          title: t(
            "Can I keep a copy of the memory book offline?",
            "Kann ich das Erinnerungsbuch offline aufbewahren?",
          ),
          answer: t(
            "If the package includes offline books and the organizer enables downloads, open the book from the gift link and choose “Download offline book”. Save the HTML file before the link expires. It contains the family media, so keep it private and test it without an internet connection.",
            "Wenn das Paket ein Offline-Buch enthält und Downloads erlaubt sind, öffne das Buch über den Geschenklink und wähle „Offline-Buch herunterladen“. Speichere die HTML-Datei, bevor der Link abläuft. Sie enthält eure Familienaufnahmen. Bewahre sie sicher auf und teste sie ohne Internetverbindung.",
          ),
          path: "/digital-memory-book",
          link: t(
            "Learn about digital memory books",
            "Mehr zum digitalen Erinnerungsbuch",
          ),
        },
      ],
    },
    {
      id: "watch",
      heading: t("Gifts and downloads", "Geschenke und Downloads"),
      questions: [
        {
          id: "private",
          title: t(
            "Who can see my photos and the finished film?",
            "Wer sieht meine Fotos und den fertigen Film?",
          ),
          answer: t(
            "Your draft is private. After release, anyone with the gift link and any required PIN can open the gift. Send the PIN separately. You can revoke the link, but you can’t recall copies that someone has already saved.",
            "Dein Entwurf bleibt privat. Nach der Freigabe kann jeder mit dem Geschenklink und der gegebenenfalls nötigen PIN das Geschenk öffnen. Verschicke die PIN separat. Du kannst den Link sperren. Bereits gespeicherte Kopien kannst du nicht zurückrufen.",
          ),
          path: "/privacy",
          link: t("Review access and deletion", "Zugriff und Löschung"),
        },
        {
          id: "recipient",
          title: t(
            "Can grandparents watch without installing an app?",
            "Können Oma und Opa den Film ohne App ansehen?",
          ),
          answer: t(
            "Yes. Send them the gift link once the film is ready. They can open it in a phone, tablet or computer browser, enter the PIN if prompted and play the film without an account. If you set a reveal time, tell them when to open it.",
            "Ja. Schick ihnen den Geschenklink, sobald der Film fertig ist. Sie öffnen ihn im Browser auf dem Handy, Tablet oder Computer und geben bei Bedarf die PIN ein. Sie brauchen kein Konto. Falls du eine Freigabezeit festgelegt hast, sag ihnen, ab wann der Film zu sehen ist.",
          ),
        },
        {
          id: "download",
          title: t(
            "How can I download the finished film and captions?",
            "Wie lade ich den fertigen Film und die Untertitel herunter?",
          ),
          answer: t(
            "As the organizer, open “My films” and choose “Download MP4” below the finished film. Use “Captions” to save the subtitle file. Recipients see a film download button only when the organizer has enabled downloads for that gift.",
            "Wenn du den Film erstellt hast, öffne „Meine Filme“. Wähle unter dem fertigen Film „MP4 herunterladen“ und für die Untertiteldatei „Untertitel“. Wer den Film geschenkt bekommt, kann ihn nur herunterladen, wenn du den Download für das Geschenk freigegeben hast.",
          ),
          path: "/studio#resume",
          link: t("My films"),
        },
        {
          id: "offline",
          title: t("Can I play it without Wi-Fi?"),
          answer: t(
            "Yes. Download the finished MP4 before the party and test it on the screen you’ll use. Opening the private streaming link requires internet access.",
          ),
        },
      ],
    },
    {
      id: "troubleshooting",
      heading: t("Troubleshooting", "Probleme lösen"),
      questions: [
        {
          id: "photos",
          title: t("Why won’t a photo upload?"),
          answer: t(
            "Try one file at a time, under 20 MB. If a phone’s HEIC file fails, export a JPEG. Use JPG, WebP or PNG for a handwritten note.",
          ),
        },
        {
          id: "stalled",
          title: t("The player stopped. What can I do?"),
          answer: t(
            "Reload the private link for a fresh connection. Open it directly in Safari or Chrome if you came from an in-app browser. Ask the organizer for the latest link and PIN. Check the scheduled reveal time.",
          ),
        },
        {
          id: "retry",
          title: t("My export failed. Do I pay again?"),
          answer: t(
            "No. If the export failed after payment, open “My films” and select “Retry without a charge”. A technical retry keeps the same order and doesn’t use up a revision. If your payment is pending, wait for confirmation first.",
            "Nein. Wenn der Export nach der Zahlung fehlgeschlagen ist, öffne „Meine Filme“ und wähle „Kostenlos erneut versuchen“. Die Bestellung bleibt bestehen. Ein technischer Neustart zählt nicht als Überarbeitung. Steht die Zahlung noch aus, warte zuerst auf die Bestätigung.",
          ),
        },
      ],
    },
  ];
}

export function answers(locale: Locale) {
  return helpSections(locale).flatMap((section) => section.questions);
}
