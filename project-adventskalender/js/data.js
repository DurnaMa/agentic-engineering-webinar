export const TOTAL_DAYS = 24;

/**
 * All 24 tasks live here, separate from the UI. Epic 1 renders `mc` tasks;
 * the `text` and `speedclick` views follow in Epic 2.
 */
export const tasks = [
  {
    day: 1,
    type: "mc",
    question: "Welche Pflanze küsst man sich traditionell unter ihr?",
    options: ["Tanne", "Mistelzweig", "Stechpalme", "Efeu"],
    correctIndex: 1,
    reward: "🎁 Türchen 1 geschafft!"
  },
  {
    day: 2,
    type: "mc",
    question: "Welches Tier zieht traditionell den Schlitten des Weihnachtsmanns?",
    options: ["Rentiere", "Pferde", "Hunde", "Elche"],
    correctIndex: 0,
    reward: "🦌 Rudolph wäre stolz auf dich!"
  },
  {
    day: 3,
    type: "mc",
    question: "Wie viele Kerzen hat ein klassischer Adventskranz?",
    options: ["Zwei", "Drei", "Vier", "Fünf"],
    correctIndex: 2,
    reward: "🕯️ Vier Kerzen leuchten für dich!"
  },
  {
    day: 4,
    type: "mc",
    question: "Was hängt man traditionell an den Weihnachtsbaum?",
    options: ["Ostereier", "Kugeln", "Kürbisse", "Blumen"],
    correctIndex: 1,
    reward: "🎄 Der Baum bekommt Glanz!"
  },
  {
    day: 5,
    type: "mc",
    question: "Welche Farbe haben die Blätter des Weihnachtssterns meist?",
    options: ["Rot", "Blau", "Schwarz", "Silber"],
    correctIndex: 0,
    reward: "🌟 Ein Stern strahlt für dich!"
  },
  {
    day: 6,
    type: "mc",
    question: "Welches Rentier hat eine leuchtend rote Nase?",
    options: ["Dasher", "Rudolph", "Prancer", "Comet"],
    correctIndex: 1,
    reward: "🔴 Rote Nase, großes Leuchten!"
  },
  {
    day: 7,
    type: "mc",
    question: "Was backt man in der Weihnachtszeit traditionell in vielen Formen?",
    options: ["Pizza", "Plätzchen", "Pommes", "Sushi"],
    correctIndex: 1,
    reward: "🍪 Frisch gebacken und geschafft!"
  },
  {
    day: 8,
    type: "mc",
    question: "Welcher Baum ist der klassische Weihnachtsbaum?",
    options: ["Eiche", "Tanne", "Birke", "Palme"],
    correctIndex: 1,
    reward: "🌲 Tannengrün und Glückwünsche!"
  },
  {
    day: 9,
    type: "mc",
    question: "Wie viele Türchen hat ein klassischer Adventskalender?",
    options: ["12", "18", "24", "31"],
    correctIndex: 2,
    reward: "🚪 Ein Türchen nach dem anderen!"
  },
  {
    day: 10,
    type: "mc",
    question: "Welches warme Getränk gibt es auf dem Weihnachtsmarkt oft für Kinder?",
    options: ["Kakao", "Kinderpunsch", "Limonade", "Eistee"],
    correctIndex: 1,
    reward: "☕ Warm ums Herz!"
  },
  {
    day: 11,
    type: "mc",
    question: "Was liegt traditionell unter dem Weihnachtsbaum?",
    options: ["Geschenke", "Sand", "Wasser", "Steine"],
    correctIndex: 0,
    reward: "🎁 Geschenke warten auf dich!"
  },
  {
    day: 12,
    type: "mc",
    question: "Welche Pflanze heißt wie ein Stern und blüht in der Weihnachtszeit?",
    options: ["Rose", "Weihnachtsstern", "Tulpe", "Sonnenblume"],
    correctIndex: 1,
    reward: "⭐ Ein echter Weihnachtsstern!"
  },
  {
    day: 13,
    type: "text",
    question: "Wie heißt der geschmückte Kranz mit vier Kerzen in der Adventszeit?",
    acceptedAnswers: ["adventskranz", "adventkranz"],
    reward: "🕯️ Der Kranz leuchtet!"
  },
  {
    day: 14,
    type: "speedclick",
    question: "Merke dir die Reihenfolge der Geschenke und klicke sie nach!",
    symbols: ["🎁", "⭐", "🔔", "🕯️", "❄️"],
    displayMs: 3000,
    timeLimitMs: 20000,
    reward: "🎯 Super gemerkt!"
  },
  {
    day: 15,
    type: "mc",
    question: "Welches Gebäck hat oft die Form eines Mannes?",
    options: ["Croissant", "Lebkuchenmann", "Donut", "Brezel"],
    correctIndex: 1,
    reward: "🍪 Lecker, der Lebkuchenmann!"
  },
  {
    day: 16,
    type: "mc",
    question: "Wie heißt der Mann mit weißem Bart, rotem Mantel und Geschenkesack?",
    options: ["Osterhase", "Weihnachtsmann", "Zahnfee", "Kobold"],
    correctIndex: 1,
    reward: "🎅 Ho ho ho, geschafft!"
  },
  {
    day: 17,
    type: "text",
    question: "Wie nennt man den Abend am 24. Dezember, an dem viele Familien bescheren?",
    acceptedAnswers: ["heiligabend", "weihnachtsabend", "heiliger abend"],
    reward: "✨ Heiligabend kann kommen!"
  },
  {
    day: 18,
    type: "speedclick",
    question: "Merke dir die Reihenfolge der Glocken und klicke sie nach!",
    symbols: ["🔔", "🎁", "❄️", "⭐", "🕯️"],
    displayMs: 3000,
    timeLimitMs: 20000,
    reward: "🎯 Tolle Reihenfolge!"
  },
  {
    day: 19,
    type: "text",
    question: "Welches Gewürz gibt Lebkuchen und Glühwein seinen typischen Geschmack?",
    acceptedAnswers: ["zimt"],
    reward: "🍂 Zimtduft liegt in der Luft!"
  },
  {
    day: 20,
    type: "text",
    question: "Welche Trockenfrüchte stecken typischerweise im Weihnachtsstollen?",
    acceptedAnswers: ["rosinen", "rosine"],
    reward: "🍇 Rosinen für den Stollen!"
  },
  {
    day: 21,
    type: "mc",
    question: "Was zündet man an einem Adventskranz an?",
    options: ["Kerzen", "Fackeln", "Laternen", "Lagerfeuer"],
    correctIndex: 0,
    reward: "🕯️ Kerzenlicht und Glück!"
  },
  {
    day: 22,
    type: "speedclick",
    question: "Merke dir die Reihenfolge der Sterne und klicke sie nach!",
    symbols: ["⭐", "🕯️", "🎁", "🔔", "❄️"],
    displayMs: 3000,
    timeLimitMs: 20000,
    reward: "🎯 Perfekt gezündet!"
  },
  {
    day: 23,
    type: "text",
    question: "Wie heißt das bekannte Weihnachtslied, das mit „Stille Nacht“ beginnt?",
    acceptedAnswers: ["stille nacht", "stille nacht heilige nacht"],
    reward: "🎶 Stille Nacht, schöne Nacht!"
  },
  {
    day: 24,
    type: "mc",
    question: "Welcher Gruß gehört zu Weihnachten?",
    options: ["Frohe Ostern", "Frohe Weihnachten", "Guten Rutsch", "Schöne Ferien"],
    correctIndex: 1,
    reward: "🎄 Frohe Weihnachten!"
  }
];

export function getTask(day) {
  return tasks.find((task) => task.day === day) ?? null;
}
