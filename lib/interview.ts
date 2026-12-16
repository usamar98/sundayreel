import type { Draft } from "./timeline";
// A template is a sequence of prompts. None of these strings enter a customer's script.
const structures: Record<string, [[string, string], [string, string]]> = {
  "the-long-way-home": [
    ["What did you ask about that day?", "Was hast du über den Tag gefragt?"],
    ["What were their exact words?", "Wie lautete die Antwort, Wort für Wort?"],
  ],
  "first-pancake": [
    [
      "What did you find out about that little ritual later?",
      "Was hast du später über dieses kleine Ritual erfahren?",
    ],
    [
      "How would you return the favor today?",
      "Wie würdest du ihr heute eine Freude zurückgeben?",
    ],
  ],
  "kitchen-dance": [
    [
      "Who helped put the surprise together?",
      "Wer hat die Überraschung mit vorbereitet?",
    ],
    [
      "Which gesture said more than words?",
      "Welche Geste sagte mehr als Worte?",
    ],
  ],
  "behind-the-camera": [
    [
      "Where do you catch a glimpse of her in the album?",
      "Wo entdeckst du sie doch noch im Album?",
    ],
    [
      "Which picture would you take of her now?",
      "Welches Bild würdest du heute von ihr machen?",
    ],
  ],
  "the-old-bicycle": [
    [
      "When did you realize you could do it yourself?",
      "Wann hast du gemerkt, dass du es alleine kannst?",
    ],
    [
      "Who would you like to teach now?",
      "Wem würdest du es heute gern beibringen?",
    ],
  ],
  "her-secret-recipe": [
    [
      "What happened the first time you tried it?",
      "Was ist beim ersten Versuch passiert?",
    ],
    [
      "Which detail made all the difference?",
      "Welches Detail machte den Unterschied?",
    ],
  ],
  "before-we-existed": [
    [
      "Which part of their story surprised you?",
      "Welcher Teil ihrer Geschichte hat dich überrascht?",
    ],
    [
      "How did they tell you what really happened?",
      "Wie haben sie dir erzählt, wie es wirklich war?",
    ],
  ],
  "the-last-monday": [
    [
      "What did a normal workday look like?",
      "Wie sah ein normaler Arbeitstag aus?",
    ],
    [
      "What will you finally have time for together?",
      "Wofür habt ihr jetzt endlich gemeinsam Zeit?",
    ],
  ],
  "our-first-apartment": [
    [
      "What did the two of you make do with?",
      "Womit habt ihr euch damals beholfen?",
    ],
    ["Which tradition did you keep?", "Welches Ritual habt ihr beibehalten?"],
  ],
  "the-things-you-left-us": [
    ["What did you decide to keep?", "Was wolltest du behalten?"],
    [
      "Where do you still notice their presence?",
      "Wo spürst du die Nähe dieses Menschen noch?",
    ],
  ],
  "the-little-white-shoes": [
    [
      "Which routine do you remember most clearly?",
      "An welches tägliche Ritual erinnerst du dich am besten?",
    ],
    [
      "What did she do for you on the wedding day?",
      "Was hat sie am Hochzeitstag für dich getan?",
    ],
  ],
  "the-bad-hair-years": [
    [
      "Which detail still makes you both laugh?",
      "Über welches Detail lacht ihr beide heute noch?",
    ],
    [
      "What’s the punch line only you two understand?",
      "Welche Pointe versteht nur ihr beide?",
    ],
  ],
  "that-empty-passenger-seat": [
    [
      "What was different on that familiar journey?",
      "Was war auf dem vertrauten Weg anders?",
    ],
    [
      "What do you still do out of habit?",
      "Was machst du aus Gewohnheit immer noch?",
    ],
  ],
};
export function templatePrompts(slug: string | undefined, de: boolean) {
  const beats = slug ? structures[slug] : undefined;
  return beats?.map((beat) => beat[de ? 1 : 0]);
}
export const toneNames = [
  "Emotional",
  "Warm",
  "Funny",
  "Nostalgic",
  "Romantic",
  "Understated",
  "Heartfelt",
  "Celebratory",
] as const;
const questions = [
  [
    "What happened immediately after this photograph?",
    "Was passierte direkt nach diesem Foto?",
  ],
  [
    "Which little habit would everyone recognize?",
    "Welche kleine Gewohnheit würden alle sofort erkennen?",
  ],
  [
    "Which memory still makes you laugh?",
    "Über welche Erinnerung musst du heute noch lachen?",
  ],
  [
    "What did you misunderstand as a child?",
    "Was hast du als Kind falsch verstanden?",
  ],
  ["What would you like to thank them for?", "Wofür möchtest du Danke sagen?"],
  ["What do you remember hearing next?", "Was hast du direkt danach gehört?"],
  ["What have you never told them?", "Was hast du der Person noch nie gesagt?"],
  ["How would you like the film to end?", "Wie soll dein Film enden?"],
  [
    "What words do you remember exactly?",
    "An welche Worte erinnerst du dich ganz genau?",
  ],
];
export const interviewQuestions = (de: boolean) =>
  questions.map((pair) => pair[de ? 1 : 0]);
export function followUp(line: string, tone: Draft["tone"], closing: boolean) {
  if (closing) return 7;
  if (/[“"„]/.test(line)) return 5;
  if (/said|called|whisper|sagt|rief|flüstert/i.test(line)) return 8;
  if (/always|every|immer|jedes|jeden/i.test(line)) return 3;
  return tone === "Funny"
    ? 2
    : tone === "Romantic"
      ? 6
      : tone === "Nostalgic"
        ? 0
        : 4;
}
