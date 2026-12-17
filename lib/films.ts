import { sampleLines, type Occasion } from "./catalog";
export const categories = [
  ["For Mom", "Für Mama"],
  ["For Dad", "Für Papa"],
  ["For Grandparents", "Für Oma und Opa"],
  ["For Couples", "Für Paare"],
  ["For Friends", "Für Freunde"],
  ["Retirement", "Ruhestand"],
  ["Weddings", "Hochzeit"],
  ["In Memory", "In Erinnerung"],
  ["Pets", "Haustiere"],
];
type Pair = [string, string];
export type Story = {
  slug: string;
  german: string;
  category: number;
  occasion: Occasion;
  title: Pair;
  recipient: Pair;
  label: Pair;
  description: Pair;
  posterAlt: Pair;
  question: Pair;
  captions: [string[], string[]];
  poster?: number;
};
export const films: Story[] = [
  {
    slug: "the-long-way-home",
    posterAlt: [
      "A father and daughter laughing in a car at sunset",
      "Vater und Tochter lachen im Auto bei Sonnenuntergang",
    ],
    german: "der-lange-heimweg",
    category: 1,
    occasion: "sixty",
    title: ["The Long Way Home", "Der lange Heimweg"],
    recipient: ["Dad", "Papa"],
    label: ["For Dad’s 60th birthday", "Zu Papas 60. Geburtstag"],
    description: [
      "A daughter finally learns why the ride home from practice took so long.",
      "Eine Tochter erfährt, warum die Heimfahrt nach dem Training immer so lange dauerte.",
    ],
    question: [
      "What happened just before or after this photo that nobody else would know?",
      "Was passierte direkt vor oder nach diesem Foto, das sonst niemand weiß?",
    ],
    captions: [
      sampleLines,
      [
        "Papa fuhr nach dem Training immer einen Umweg nach Hause.",
        "Jahre später fragte ich ihn, warum.",
        "„Dann hast du mir immer von deinem Tag erzählt.“",
      ],
    ],
  },
  {
    slug: "first-pancake",
    posterAlt: [
      "A mother in a yellow shirt hands her daughter a pancake",
      "Eine Mutter im gelben T-Shirt reicht ihrer Tochter einen Pfannkuchen",
    ],
    german: "der-erste-pfannkuchen",
    category: 0,
    occasion: "sixty",
    title: ["The First Pancake", "Der erste Pfannkuchen"],
    recipient: ["Mom", "Mama"],
    label: ["For Mom, on your 60th", "Für Mama zum 60."],
    description: [
      "Thirty years after Sunday breakfasts in a teal kitchen, Ellie gets to return a small kindness.",
      "Dreißig Jahre nach dem Sonntagsfrühstück in der türkisfarbenen Küche kann Ellie sich endlich revanchieren.",
    ],
    question: [
      "Which small thing did she always save just for you?",
      "Was hat sie immer nur für dich aufgehoben?",
    ],
    captions: [
      [
        "Every Sunday, Mom saved\nthe first pancake for me.",
        "Thirty years later, I finally\nbeat her downstairs.",
        "Happy 60th, Mom.\nThe first one’s yours.",
      ],
      [
        "Sonntags bekam ich immer\nden ersten Pfannkuchen.",
        "30 Jahre später war ich\nendlich vor Mama wach.",
        "Alles Gute zum 60., Mama.\nDer erste ist für dich.",
      ],
    ],
  },
  {
    slug: "kitchen-dance",
    posterAlt: [
      "The groom kisses the smiling bride on the cheek outside the registry office",
      "Vor dem Standesamt küsst der Bräutigam die lächelnde Braut auf die Wange",
    ],
    german: "der-tanz-in-der-kueche",
    category: 2,
    occasion: "anniversary",
    title: ["The Kitchen Dance", "Der Tanz in der Küche"],
    recipient: ["Grandma & Grandpa", "Oma und Opa"],
    label: ["For Grandma & Grandpa", "Für Oma und Opa"],
    description: [
      "Six grandchildren, one record and the wedding dance that waited fifty years.",
      "Sechs Enkel, eine Schallplatte und ein Hochzeitstanz, der fünfzig Jahre warten musste.",
    ],
    question: [
      "What did they miss on their wedding day that you could give them now?",
      "Was haben die beiden an ihrem Hochzeitstag verpasst, das du ihnen heute schenken könntest?",
    ],
    captions: [
      [
        "On their wedding day, they\nnever got a first dance.",
        "So, fifty years later, we\nmoved the kitchen table.",
        "“May I have this dance?”\n“I thought you’d never ask.”",
      ],
      [
        "Bei ihrer Hochzeit kamen\ndie beiden nie zum Tanzen.",
        "50 Jahre später schoben wir\nden Küchentisch zur Seite.",
        "„Darf ich bitten?“\n„Na endlich.“",
      ],
    ],
  },
  {
    slug: "behind-the-camera",
    posterAlt: [
      "Mom with her camera at a birthday party",
      "Mama mit ihrer Kamera auf einer Geburtstagsfeier",
    ],
    german: "hinter-der-kamera",
    category: 0,
    occasion: "birthday",
    poster: 1,
    title: ["Behind the Camera", "Hinter der Kamera"],
    recipient: ["Mom", "Mama"],
    label: ["For Mom’s birthday", "Zu Mamas Geburtstag"],
    description: [
      "A birthday album tells a second story in the corner of a mirror.",
      "Ein Spiegel am Rand eines Geburtstagsfotos erzählt eine zweite Geschichte.",
    ],
    question: [
      "Who was always behind the camera at your birthdays?",
      "Wer stand an deinen Geburtstagen immer hinter der Kamera?",
    ],
    captions: [
      [
        "I counted twenty birthdays in this album.",
        "Mom, you’re in exactly one mirror.",
        "This year, I’m taking the picture.",
      ],
      [
        "Ich habe in diesem Album zwanzig Geburtstage gezählt.",
        "Mama, man sieht dich genau einmal im Spiegel.",
        "Dieses Jahr mache ich das Foto.",
      ],
    ],
  },
  {
    slug: "the-old-bicycle",
    posterAlt: [
      "Grandpa running behind a boy on a red bicycle",
      "Opa läuft hinter einem Jungen auf einem roten Fahrrad her",
    ],
    german: "das-alte-fahrrad",
    category: 2,
    occasion: "birthday",
    poster: 1,
    title: ["The Old Bicycle", "Das alte Fahrrad"],
    recipient: ["Grandpa", "Opa"],
    label: ["For Grandpa’s birthday", "Zu Opas Geburtstag"],
    description: [
      "Three generations learn the same lesson on a quiet street.",
      "Drei Generationen lernen in einer ruhigen Straße, wann man loslassen kann.",
    ],
    question: [
      "When did you realize he’d let go?",
      "Wann hast du gemerkt, dass er losgelassen hatte?",
    ],
    captions: [
      [
        "Grandpa, you promised you wouldn’t let go.",
        "I rode the whole street before I noticed.",
        "Today I ran behind my own son.",
      ],
      [
        "Opa, du hattest versprochen, nicht loszulassen.",
        "Erst am Ende der Straße hab ich’s gemerkt.",
        "Heute bin ich meinem Sohn hinterhergelaufen.",
      ],
    ],
  },
  {
    slug: "her-secret-recipe",
    posterAlt: [
      "Three generations laughing together over a bowl of flour",
      "Drei Generationen lachen zusammen über einer Schüssel Mehl",
    ],
    german: "omas-geheimrezept",
    category: 2,
    occasion: "birthday",
    poster: 1,
    title: ["Her Secret Recipe", "Omas Geheimrezept"],
    recipient: ["Grandma", "Oma"],
    label: ["For Grandma’s birthday", "Zu Omas Geburtstag"],
    description: [
      "A handwritten recipe. Three failed attempts. One very particular cup.",
      "Ein handgeschriebenes Rezept, drei Fehlversuche und eine ganz bestimmte Tasse.",
    ],
    question: [
      "What did your family recipe leave out?",
      "Was stand in eurem Familienrezept nicht drin?",
    ],
    captions: [
      [
        "Grandma’s recipe said one cup of flour.",
        "Three generations got it wrong.",
        "She meant her blue coffee mug.",
      ],
      [
        "In Omas Rezept stand eine Tasse Mehl.",
        "Drei Generationen machten es falsch.",
        "Sie meinte ihren blauen Kaffeebecher.",
      ],
    ],
  },
  {
    slug: "before-we-existed",
    posterAlt: [
      "A grey-haired couple laughing at a bus stop",
      "Ein grauhaariges Paar lacht an einer Bushaltestelle",
    ],
    german: "bevor-es-uns-gab",
    category: 3,
    occasion: "anniversary",
    poster: 2,
    title: ["Before We Existed", "Bevor es uns gab"],
    recipient: ["Mom and Dad", "Mama und Papa"],
    label: ["For our parents’ anniversary", "Zum Hochzeitstag unserer Eltern"],
    description: [
      "A bus ticket from 1982 explains an unlikely commute.",
      "Ein Busfahrschein von 1982 erklärt einen seltsamen Arbeitsweg.",
    ],
    question: [
      "What did they keep from the year they met?",
      "Was haben sie aus dem Jahr aufbewahrt, in dem sie sich kennenlernten?",
    ],
    captions: [
      [
        "Dad kept a bus ticket from 1982.",
        "He lived two streets from work.",
        "Mom drove the bus.",
      ],
      [
        "Papa hat einen Busfahrschein von 1982 aufgehoben.",
        "Zur Arbeit waren es nur zwei Straßen.",
        "Mama fuhr den Bus.",
      ],
    ],
  },
  {
    slug: "the-last-monday",
    posterAlt: [
      "Two people fishing from a wooden dock at sunrise",
      "Zwei Menschen angeln bei Sonnenaufgang auf einem Holzsteg",
    ],
    german: "der-letzte-montag",
    category: 5,
    occasion: "retirement",
    poster: 2,
    title: ["The Last Monday", "Der letzte Montag"],
    recipient: ["Dad", "Papa"],
    label: ["For Dad’s retirement", "Zu Papas Ruhestand"],
    description: [
      "The alarm goes off even earlier on Dad’s first day of retirement.",
      "Am ersten Tag im Ruhestand klingelt Papas Wecker noch früher.",
    ],
    question: [
      "What will you finally have time to do together?",
      "Wofür habt ihr jetzt endlich gemeinsam Zeit?",
    ],
    captions: [
      [
        "Forty years of alarms at five.",
        "On his first Monday off, Dad got up at four.",
        "We had a fishing trip to catch up on.",
      ],
      [
        "Vierzig Jahre lang klingelte der Wecker um fünf.",
        "Am ersten freien Montag stand Papa um vier auf.",
        "Wir mussten einen Angelausflug nachholen.",
      ],
    ],
  },
  {
    slug: "our-first-apartment",
    posterAlt: [
      "A couple eating noodles on the floor between moving boxes",
      "Ein Paar isst zwischen Umzugskartons auf dem Boden Nudeln",
    ],
    german: "unsere-erste-wohnung",
    category: 3,
    occasion: "anniversary",
    poster: 1,
    title: ["Our First Apartment", "Unsere erste Wohnung"],
    recipient: ["My love", "Mein Schatz"],
    label: ["For our anniversary", "Zu unserem Jahrestag"],
    description: [
      "A dinner on the floor becomes a tradition worth keeping.",
      "Ein Essen auf dem Fußboden wird zum liebsten Ritual.",
    ],
    question: [
      "What did you make do without in your first home?",
      "Was hat euch in eurer ersten Wohnung gefehlt?",
    ],
    captions: [
      [
        "We owned two forks and no chairs.",
        "You called it a picnic.",
        "Every anniversary, we still sit on the floor.",
      ],
      [
        "Wir hatten zwei Gabeln und keinen Stuhl.",
        "Du hast es Picknick genannt.",
        "An jedem Jahrestag sitzen wir noch auf dem Boden.",
      ],
    ],
  },
  {
    slug: "the-things-you-left-us",
    posterAlt: [
      "Sunflowers growing behind a garden fence at sunset",
      "Sonnenblumen hinter einem Gartenzaun in der Abendsonne",
    ],
    german: "was-du-uns-hinterlassen-hast",
    category: 7,
    occasion: "memorial",
    poster: 2,
    title: ["The Things You Left Us", "Was du uns hinterlassen hast"],
    recipient: ["Our family", "Unsere Familie"],
    label: ["In loving memory", "In liebevoller Erinnerung"],
    description: [
      "A handful of seeds gives three gardens something in common.",
      "Eine Handvoll Samen verbindet drei Gärten.",
    ],
    question: [
      "Which small part of their everyday life do you carry on?",
      "Welche kleine Gewohnheit führst du in Erinnerung an diesen Menschen weiter?",
    ],
    captions: [
      [
        "We found sunflower seeds in your shed.",
        "Each of us took a handful.",
        "This summer, all three gardens match.",
      ],
      [
        "In deinem Schuppen fanden wir Sonnenblumenkerne.",
        "Jeder von uns nahm eine Handvoll.",
        "Diesen Sommer blühen alle drei Gärten gleich.",
      ],
    ],
  },
  {
    slug: "the-little-white-shoes",
    posterAlt: [
      "A bride straightens her father’s tie",
      "Eine Braut richtet ihrem Vater die Krawatte",
    ],
    german: "die-kleinen-weissen-schuhe",
    category: 6,
    occasion: "wedding",
    poster: 2,
    title: ["The Little White Shoes", "Die kleinen weißen Schuhe"],
    recipient: ["My daughter", "Meine Tochter"],
    label: ["On your wedding day", "An deinem Hochzeitstag"],
    description: [
      "A familiar gesture changes hands just before the ceremony.",
      "Kurz vor dem Ja sagt eine vertraute Geste mehr als Worte.",
    ],
    question: [
      "Which small gesture made you see how much they’d grown?",
      "Bei welcher kleinen Geste hast du gemerkt, wie erwachsen sie geworden ist?",
    ],
    captions: [
      [
        "I tied your shoes every morning.",
        "Five minutes before your wedding,",
        "you straightened my tie.",
      ],
      [
        "Jeden Morgen habe ich dir die Schuhe gebunden.",
        "Fünf Minuten vor deiner Trauung",
        "hast du meine Krawatte gerichtet.",
      ],
    ],
  },
  {
    slug: "the-bad-hair-years",
    posterAlt: [
      "Two school friends with uneven bangs grinning for a portrait",
      "Zwei Schulfreundinnen mit schiefem Pony grinsen in die Kamera",
    ],
    german: "unsere-wilden-frisuren",
    category: 4,
    occasion: "friendship",
    title: ["The Bad Hair Years", "Unsere wilden Frisuren"],
    recipient: ["My best friend", "Meine beste Freundin"],
    label: [
      "For my best friend’s birthday",
      "Zum Geburtstag meiner besten Freundin",
    ],
    description: [
      "Two friends revisit the fringe they swore would stay hidden.",
      "Zwei Freundinnen und der Pony, den nie wieder jemand sehen sollte.",
    ],
    question: [
      "Which photo still makes both of you laugh?",
      "Über welches Foto müsst ihr beide heute noch lachen?",
    ],
    captions: [
      [
        "We swore those photos would never resurface.",
        "Then you asked for a birthday slideshow.",
        "I left the scissors out of it.",
      ],
      [
        "Wir schworen, diese Fotos nie wieder zu zeigen.",
        "Dann wolltest du eine Diashow zum Geburtstag.",
        "Die Schere habe ich weggelassen.",
      ],
    ],
  },
  {
    slug: "that-empty-passenger-seat",
    posterAlt: [
      "A golden dog leaning out of an open car window",
      "Ein goldbrauner Hund schaut aus dem offenen Autofenster",
    ],
    german: "der-leere-beifahrersitz",
    category: 8,
    occasion: "pet",
    title: ["That Empty Passenger Seat", "Der leere Beifahrersitz"],
    recipient: ["My companion", "Mein Weggefährte"],
    label: ["For my best passenger", "Für meinen liebsten Beifahrer"],
    description: [
      "An old drive to the coast and the habit that stays with us.",
      "Der vertraute Weg zum Meer und eine Gewohnheit, die bleibt.",
    ],
    question: [
      "Which familiar sound told them where you were going?",
      "An welchem Geräusch wusste dein Tier schon, wohin es ging?",
    ],
    captions: [
      [
        "You knew every turn to the beach.",
        "This morning, I drove there alone.",
        "I still rolled your window down.",
      ],
      [
        "Du kanntest jede Kurve zum Strand.",
        "Heute Morgen bin ich allein gefahren.",
        "Dein Fenster hab ich trotzdem runtergekurbelt.",
      ],
    ],
  },
];
export function shot(slug: string, i: number) {
  return slug === "the-long-way-home"
    ? "/stills/" + ["duffel", "meadow", "cover-1536"][i] + ".webp"
    : "/films/" + slug + "-" + (i + 1) + ".webp";
}
export function storyData(f: Story, de: boolean) {
  const i = de ? 1 : 0,
    lang = de ? "de" : "en";
  const base =
    f.slug === "the-long-way-home" && !de
      ? "/long-way"
      : "/films/" + f.slug + "." + lang;
  return {
    slug: f.slug,
    lang,
    title: f.title[i],
    question: f.question[i],
    lines: f.captions[i],
    name: f.recipient[i],
    label: f.label[i],
    description: f.description[i],
    posterAlt: f.posterAlt[i],
    category: categories[f.category][i],
    video: base + ".mp4",
    captions: base + ".vtt",
    poster:
      f.slug === "the-long-way-home"
        ? "/stills/cover-720.webp"
        : shot(f.slug, f.poster ?? 0),
    path: "/examples/" + f.slug,
    template: "/studio?occasion=" + f.occasion + "&template=" + f.slug,
  };
}
