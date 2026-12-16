import { brand, limits, price, proposedPricing } from "./catalog";
import type { Locale } from "./locales";

// The help page and its machine-readable answers share the same copy.
export function answers(locale: Locale) {
  const de = locale.startsWith("de");
  const cost = price("family", "US", locale) + " USD";
  return [
    {
      id: "about",
      title: de ? "Was ist " + brand + "?" : "What is " + brand + "?",
      answer: de
        ? brand +
          " ist ein Filmstudio im Browser. Aus Familienfotos, Erinnerungen und Sprachnachrichten entsteht eine persönliche Dokumentation. Im interaktiven Erinnerungsbuch kannst du die Geschichten auch Seite für Seite lesen und anhören."
        : brand +
          " is an online studio for making personal family documentaries from photographs, memories and voice messages. You can also turn the story into an interactive memory book to read and listen to together.",
      path: "/digital-memory-book",
      link: de ? "Das Erinnerungsbuch kennenlernen" : "See how the book works",
    },
    {
      id: "make-a-film",
      title: de
        ? "Wie mache ich aus alten Fotos einen Familienfilm?"
        : "How do I make a family documentary from old photos?",
      answer: de
        ? "Scanne einen Abzug oder fotografiere ihn bei Tageslicht. Lade das Bild hoch und erzähle, was gleich danach passiert ist. Schau dir die ersten " +
          limits.opening +
          " Sekunden kostenlos an. Dann kannst du weitere Fotos ergänzen, die Szenen ordnen und jede Zeile vor dem Kauf prüfen."
        : "Scan a print or photograph it in daylight. Upload the image and describe what happened just after it was taken. Watch the first " +
          limits.opening +
          " seconds free. Then add photographs, arrange the scenes and review each line before buying.",
      path: "/family-documentary-maker",
      link: de ? "Den ersten Film planen" : "Plan a family film",
    },
    {
      id: "birthday",
      title: de
        ? "Wie gestalte ich ein Geburtstagsvideo für Mama?"
        : "How do I make a birthday video for my mother?",
      answer: de
        ? "Beginne mit einer Kleinigkeit, die typisch für sie ist. Zeig ein Foto davon und erzähle, was dir heute daran auffällt. Zum Schluss kannst du ihr mit deiner eigenen Stimme dafür danken."
        : "Start with a small habit you associate with her. Show a picture of it, say what you notice about it now and close with a thank-you in your own voice.",
      path: "/birthday-video-for-mom",
      link: de ? "Ideen für Mama" : "Find a story for Mom",
    },
    {
      id: "anniversary",
      title: de
        ? "Wie drehe ich einen Film zum Hochzeitstag meiner Eltern?"
        : "How do I make an anniversary film for my parents?",
      answer: de
        ? "Wähle ein frühes Foto der beiden und ein aktuelles Bild. Was ist gleich geblieben? Erzähle eine Begebenheit aus der Zeit dazwischen und lass die beiden am Ende nebeneinander auf den Bildern erscheinen."
        : "Choose an early picture of them and a recent one. Tell a story from the years in between. Finish by comparing the two photographs and pointing out one thing that never changed.",
      path: "/wedding-anniversary-video",
      link: de ? "Einen Jubiläumsfilm gestalten" : "Make an anniversary film",
    },
    {
      id: "family",
      title: de
        ? "Können Verwandte Erinnerungen beisteuern?"
        : "Can family members contribute memories?",
      answer: de
        ? "Ja. Schicke ihnen aus dem Studio einen privaten Einladungslink. Sie können Fotos und Grüße beisteuern, ohne deinen Entwurf zu sehen. Du entscheidest, was in den Film kommt."
        : "Yes. Send a private invitation from the studio. Relatives can submit photos and messages without seeing your draft. You choose what goes into the film.",
    },
    {
      id: "cost",
      title: de
        ? "Was kostet " + brand + "?"
        : "How much does " + brand + " cost?",
      answer:
        (de
          ? "Die Vorschau ist kostenlos. Für den Familienfilm zahlst du einmalig " +
            cost +
            " zum US-Preis. Es gibt kein Abo."
          : "The preview is free. The family documentary is a one-time purchase of " +
            cost +
            " at the US price. There’s no subscription.") +
        (proposedPricing
          ? de
            ? " Diese Pakete sind im Testmodus."
            : " These packages are in test mode."
          : ""),
      path: "/pricing",
      link: de ? "Preise und Leistungen" : "Check prices and inclusions",
    },
    {
      id: "private",
      title: de
        ? "Bleiben meine Fotos privat? Kann ich den fertigen Film teilen?"
        : "Are my photos private? Can I download and share the film?",
      answer: de
        ? "Deine Fotos bleiben privat. Lade den fertigen Film als MP4 herunter oder erstelle für den Familienfilm einen Geschenklink mit optionaler PIN. Wer Link und PIN kennt, kann den Film nach der Freigabe ansehen. Bereits gespeicherte Kopien kannst du nicht zurückrufen."
        : "Your photos are private by default. Download the finished MP4 or create a family documentary gift link with an optional PIN. Anyone with the link and any required PIN can watch after release. Revoking the link won’t remove copies already saved.",
      path: "/privacy",
      link: de ? "Zugriff und Löschung" : "Review access and deletion",
    },
  ];
}
