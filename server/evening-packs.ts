import type { PublicCustomQuestion, QuizLanguage } from './types.js'

/** Built-in “evening pack” presets — load into custom questions in lobby. */
export type EveningPackId = 'birthday' | 'office' | 'family' | 'partyNight' | 'newYear'

export type EveningPack = {
  id: EveningPackId
  questions: PublicCustomQuestion[]
}

const SV: Record<EveningPackId, PublicCustomQuestion[]> = {
  birthday: [
    {
      category: 'Födelsedag',
      text: 'Vad önskar födelsedagsbarnet helst enligt dig?',
      options: ['Resa', 'Middag', 'Surprisefest', 'Presentkort'],
      correctIndex: 0,
    },
    {
      category: 'Födelsedag',
      text: 'Vilken ålder firar vi egentligen idag (ungefär)?',
      options: ['20-something', '30-something', '40-something', 'Hemligt'],
      correctIndex: 1,
    },
    {
      category: 'Födelsedag',
      text: 'Vilken tårtsmak vinner hos den här personen?',
      options: ['Choklad', 'Citron', 'Hallon', 'Ostkaka'],
      correctIndex: 0,
    },
    {
      category: 'Födelsedag',
      text: 'Bäst presentstil?',
      options: ['Praktiskt', 'Upplevelse', 'Skruvad humor', 'Lyxigt'],
      correctIndex: 1,
    },
    {
      category: 'Födelsedag',
      text: 'Vilken låt borde spelas när hen kommer in?',
      options: ['ABBA', 'Queen', 'Avicii', 'Silence — drama'],
      correctIndex: 2,
    },
  ],
  office: [
    {
      category: 'Kontor',
      text: 'Vem svarar snabbast i chatten?',
      options: ['Chefen', 'Praktikanten', 'Den i hörnet', 'Ingen — alla ghostar'],
      correctIndex: 3,
    },
    {
      category: 'Kontor',
      text: 'Vad betyder “snabb fråga” egentligen?',
      options: ['1 minut', '30 minuter', 'Ett möte', 'Hel projekt'],
      correctIndex: 2,
    },
    {
      category: 'Kontor',
      text: 'Favoritfika på kontoret?',
      options: ['Kanelbulle', 'Frukt', 'Chips', 'Kaffe rakt av'],
      correctIndex: 0,
    },
    {
      category: 'Kontor',
      text: 'Vem bokar flest “synk”-möten?',
      options: ['PM', 'Sälj', 'IT', 'HR'],
      correctIndex: 0,
    },
    {
      category: 'Kontor',
      text: 'Mest sannolika status i Slack klockan 16:55?',
      options: ['I ett möte', 'Fika', 'AFK', 'Brådskande ping'],
      correctIndex: 0,
    },
  ],
  family: [
    {
      category: 'Familj',
      text: 'Vem kommer alltid sent till middagen?',
      options: ['Äldst', 'Yngst', 'Kusinen', 'Hunden (metaforiskt)'],
      correctIndex: 1,
    },
    {
      category: 'Familj',
      text: 'Vem tar flest bilder?',
      options: ['Mamma', 'Pappa', 'Syskonet', 'Morfar'],
      correctIndex: 0,
    },
    {
      category: 'Familj',
      text: 'Vilken tradition är heligast?',
      options: ['Julmat', 'Sommarstugan', 'Spelkväll', 'Söndagsfika'],
      correctIndex: 3,
    },
    {
      category: 'Familj',
      text: 'Vem vinner alltid på Yatzy?',
      options: ['Farmor', 'Farbror', 'Du', 'Fuskaren'],
      correctIndex: 0,
    },
    {
      category: 'Familj',
      text: 'Bästa familjefilmen enligt majoriteten?',
      options: ['Sagan om ringen', 'Toy Story', 'Sagan om Karlsson', 'Home Alone'],
      correctIndex: 3,
    },
  ],
  partyNight: [
    {
      category: 'Party',
      text: 'Vem dansar först?',
      options: ['Värden', 'Den tysta', 'Den högljudda', 'Ingen — alla tvekar'],
      correctIndex: 2,
    },
    {
      category: 'Party',
      text: 'Vad tar slut först?',
      options: ['Snacks', 'Dryck', 'Batteri i telefonen', 'Tålamodet'],
      correctIndex: 0,
    },
    {
      category: 'Party',
      text: 'Bästa spelläge ikväll?',
      options: ['Quiz', 'Rita', 'Skriva', 'Allt huller om buller'],
      correctIndex: 3,
    },
    {
      category: 'Party',
      text: 'Vem snoozar snabbast imorgon?',
      options: ['Du', 'Din kompis', 'Alla', 'Ingen — gym 07:00'],
      correctIndex: 2,
    },
    {
      category: 'Party',
      text: 'Vad ska nästa runda handla om?',
      options: ['Mer quiz', 'Syster-spel', 'Karaoke', 'Sova'],
      correctIndex: 1,
    },
  ],
  newYear: [
    {
      category: 'Nyår',
      text: 'Vilket land är först in i det nya året?',
      options: ['Nya Zeeland', 'Kiribati', 'Japan', 'Fiji'],
      correctIndex: 1,
    },
    {
      category: 'Nyår',
      text: 'Vilket år sänktes nyårskulan på Times Square för första gången?',
      options: ['1886', '1907', '1945', '1969'],
      correctIndex: 1,
    },
    {
      category: 'Nyår',
      text: 'Vad äter spanjorerna tolv av vid tolvslaget?',
      options: ['Oliver', 'Dadlar', 'Vindruvor', 'Churros'],
      correctIndex: 2,
    },
    {
      category: 'Nyår',
      text: 'Vad snubblar betjänten James på i ”Grevinnan och betjänten”?',
      options: ['En pall', 'Ett tigerskinn', 'En hund', 'Ett elefanthuvud'],
      correctIndex: 1,
    },
    {
      category: 'Nyår',
      text: 'Hur gammal fyller Miss Sophie i ”Grevinnan och betjänten”?',
      options: ['70', '80', '90', '100'],
      correctIndex: 2,
    },
    {
      category: 'Nyår',
      text: 'Vem skrev originalet till ”Nyårsklockan”, som läses på Skansen varje nyår?',
      options: ['William Shakespeare', 'Alfred Tennyson', 'Oscar Wilde', 'Lord Byron'],
      correctIndex: 1,
    },
    {
      category: 'Nyår',
      text: 'Vilken poet förknippas med texten till ”Auld Lang Syne”?',
      options: ['Robert Burns', 'W.B. Yeats', 'Walter Scott', 'John Keats'],
      correctIndex: 0,
    },
    {
      category: 'Nyår',
      text: 'På vilket ABBA-album finns ”Happy New Year”?',
      options: ['Arrival', 'Voulez-Vous', 'Super Trouper', 'The Visitors'],
      correctIndex: 2,
    },
    {
      category: 'Nyår',
      text: 'I vilket land kastar man av tradition porslin mot vännernas dörrar på nyår?',
      options: ['Danmark', 'Portugal', 'Irland', 'Polen'],
      correctIndex: 0,
    },
    {
      category: 'Nyår',
      text: 'Vad kallas nyårsfirandet i Skottland?',
      options: ['Samhain', 'Hogmanay', 'Ceilidh', 'Beltane'],
      correctIndex: 1,
    },
    {
      category: 'Nyår',
      text: 'Hur många vågor hoppar man över för tur på nyår i Brasilien?',
      options: ['Tre', 'Fem', 'Sju', 'Tolv'],
      correctIndex: 2,
    },
    {
      category: 'Nyår',
      text: 'Vilken romersk gud har gett namn åt januari?',
      options: ['Jupiter', 'Janus', 'Juno', 'Julianus'],
      correctIndex: 1,
    },
    {
      category: 'Nyår',
      text: 'Vad kallas nyårsafton på tyska?',
      options: ['Silvester', 'Fasching', 'Heiligabend', 'Neumond'],
      correctIndex: 0,
    },
    {
      category: 'Nyår',
      text: 'Vilken druva hör INTE till champagnens tre klassiska?',
      options: ['Chardonnay', 'Pinot noir', 'Pinot meunier', 'Riesling'],
      correctIndex: 3,
    },
    {
      category: 'Nyår',
      text: 'Vilket ämne ger fyrverkerier röd färg?',
      options: ['Barium', 'Strontium', 'Natrium', 'Koppar'],
      correctIndex: 1,
    },
    {
      category: 'Nyår',
      text: 'Hur många gånger ringer tempelklockorna i Japan på nyår?',
      options: ['12', '24', '108', '365'],
      correctIndex: 2,
    },
    {
      category: 'Nyår',
      text: 'Från vilken bro skjuts Sydneys berömda nyårsfyrverkeri?',
      options: ['Harbour Bridge', 'Tower Bridge', 'Golden Gate', 'Story Bridge'],
      correctIndex: 0,
    },
    {
      category: 'Nyår',
      text: 'Vad gömmer man i den grekiska nyårskakan vasilopita?',
      options: ['En mandel', 'Ett mynt', 'En ring', 'En böna'],
      correctIndex: 1,
    },
    {
      category: 'Nyår',
      text: 'Hur mycket rymmer en magnumflaska champagne?',
      options: ['1 liter', '1,5 liter', '2 liter', '3 liter'],
      correctIndex: 1,
    },
    {
      category: 'Nyår',
      text: 'Vilket stycke avslutar traditionellt nyårskonserten i Wien?',
      options: ['An der schönen blauen Donau', 'Radetzkymarschen', 'Eine kleine Nachtmusik', 'Für Elise'],
      correctIndex: 1,
    },
  ],
}

const EN: Record<EveningPackId, PublicCustomQuestion[]> = {
  birthday: [
    {
      category: 'Birthday',
      text: 'What would the birthday person want most?',
      options: ['A trip', 'A dinner', 'A surprise party', 'A gift card'],
      correctIndex: 0,
    },
    {
      category: 'Birthday',
      text: 'Roughly which age are we celebrating?',
      options: ['20-something', '30-something', '40-something', 'Secret'],
      correctIndex: 1,
    },
    {
      category: 'Birthday',
      text: 'Winning cake flavor for this person?',
      options: ['Chocolate', 'Lemon', 'Raspberry', 'Cheesecake'],
      correctIndex: 0,
    },
    {
      category: 'Birthday',
      text: 'Best gift style?',
      options: ['Practical', 'An experience', 'Weird humor', 'Fancy'],
      correctIndex: 1,
    },
    {
      category: 'Birthday',
      text: 'Walk-on song?',
      options: ['ABBA', 'Queen', 'Avicii', 'Dramatic silence'],
      correctIndex: 2,
    },
  ],
  office: [
    {
      category: 'Office',
      text: 'Who replies fastest in chat?',
      options: ['The boss', 'The intern', 'The quiet one', 'Nobody — ghosts'],
      correctIndex: 3,
    },
    {
      category: 'Office',
      text: 'What does “quick question” mean?',
      options: ['1 minute', '30 minutes', 'A meeting', 'A whole project'],
      correctIndex: 2,
    },
    {
      category: 'Office',
      text: 'Office snack of choice?',
      options: ['Cinnamon bun', 'Fruit', 'Chips', 'Just coffee'],
      correctIndex: 0,
    },
    {
      category: 'Office',
      text: 'Who books the most “sync” meetings?',
      options: ['PM', 'Sales', 'IT', 'HR'],
      correctIndex: 0,
    },
    {
      category: 'Office',
      text: 'Most likely Slack status at 4:55?',
      options: ['In a meeting', 'Coffee', 'AFK', 'Urgent ping'],
      correctIndex: 0,
    },
  ],
  family: [
    {
      category: 'Family',
      text: 'Who is always late for dinner?',
      options: ['Oldest', 'Youngest', 'The cousin', 'The dog (metaphorically)'],
      correctIndex: 1,
    },
    {
      category: 'Family',
      text: 'Who takes the most photos?',
      options: ['Mom', 'Dad', 'Sibling', 'Grandpa'],
      correctIndex: 0,
    },
    {
      category: 'Family',
      text: 'Holiest tradition?',
      options: ['Holiday food', 'The cabin', 'Game night', 'Sunday fika'],
      correctIndex: 3,
    },
    {
      category: 'Family',
      text: 'Who always wins at board games?',
      options: ['Grandma', 'Uncle', 'You', 'The cheater'],
      correctIndex: 0,
    },
    {
      category: 'Family',
      text: 'Best family movie according to the majority?',
      options: ['Lord of the Rings', 'Toy Story', 'Home Alone', 'The Princess Bride'],
      correctIndex: 2,
    },
  ],
  partyNight: [
    {
      category: 'Party',
      text: 'Who dances first?',
      options: ['The host', 'The quiet one', 'The loud one', 'Nobody — awkward'],
      correctIndex: 2,
    },
    {
      category: 'Party',
      text: 'What runs out first?',
      options: ['Snacks', 'Drinks', 'Phone battery', 'Patience'],
      correctIndex: 0,
    },
    {
      category: 'Party',
      text: 'Best mode tonight?',
      options: ['Quiz', 'Drawing', 'Writing', 'Everything chaotic'],
      correctIndex: 3,
    },
    {
      category: 'Party',
      text: 'Who snoozes hardest tomorrow?',
      options: ['You', 'Your friend', 'Everyone', 'Nobody — gym at 7'],
      correctIndex: 2,
    },
    {
      category: 'Party',
      text: 'What should the next round be?',
      options: ['More quiz', 'A sister game', 'Karaoke', 'Sleep'],
      correctIndex: 1,
    },
  ],
  newYear: [
    {
      category: 'New Year',
      text: 'Which country enters the new year first?',
      options: ['New Zealand', 'Kiribati', 'Japan', 'Fiji'],
      correctIndex: 1,
    },
    {
      category: 'New Year',
      text: 'In what year did the New Year’s ball first drop in Times Square?',
      options: ['1886', '1907', '1945', '1969'],
      correctIndex: 1,
    },
    {
      category: 'New Year',
      text: 'What do Spaniards eat twelve of at midnight?',
      options: ['Olives', 'Dates', 'Grapes', 'Churros'],
      correctIndex: 2,
    },
    {
      category: 'New Year',
      text: 'What does James the butler keep tripping over in “Dinner for One”?',
      options: ['A footstool', 'A tiger skin', 'A dog', 'An elephant head'],
      correctIndex: 1,
    },
    {
      category: 'New Year',
      text: 'How old does Miss Sophie turn in “Dinner for One”?',
      options: ['70', '80', '90', '100'],
      correctIndex: 2,
    },
    {
      category: 'New Year',
      text: 'Who wrote “Ring Out, Wild Bells”, read at Skansen in Stockholm every New Year’s Eve?',
      options: ['William Shakespeare', 'Alfred Tennyson', 'Oscar Wilde', 'Lord Byron'],
      correctIndex: 1,
    },
    {
      category: 'New Year',
      text: 'Which poet is credited with the words of “Auld Lang Syne”?',
      options: ['Robert Burns', 'W.B. Yeats', 'Walter Scott', 'John Keats'],
      correctIndex: 0,
    },
    {
      category: 'New Year',
      text: 'Which ABBA album features “Happy New Year”?',
      options: ['Arrival', 'Voulez-Vous', 'Super Trouper', 'The Visitors'],
      correctIndex: 2,
    },
    {
      category: 'New Year',
      text: 'In which country is it a tradition to smash plates against friends’ doors at New Year?',
      options: ['Denmark', 'Portugal', 'Ireland', 'Poland'],
      correctIndex: 0,
    },
    {
      category: 'New Year',
      text: 'What is the Scottish New Year celebration called?',
      options: ['Samhain', 'Hogmanay', 'Ceilidh', 'Beltane'],
      correctIndex: 1,
    },
    {
      category: 'New Year',
      text: 'How many waves do Brazilians jump at New Year for luck?',
      options: ['Three', 'Five', 'Seven', 'Twelve'],
      correctIndex: 2,
    },
    {
      category: 'New Year',
      text: 'Which Roman god is January named after?',
      options: ['Jupiter', 'Janus', 'Juno', 'Julian'],
      correctIndex: 1,
    },
    {
      category: 'New Year',
      text: 'What is New Year’s Eve called in German?',
      options: ['Silvester', 'Fasching', 'Heiligabend', 'Neumond'],
      correctIndex: 0,
    },
    {
      category: 'New Year',
      text: 'Which grape is NOT one of the three classic Champagne grapes?',
      options: ['Chardonnay', 'Pinot noir', 'Pinot meunier', 'Riesling'],
      correctIndex: 3,
    },
    {
      category: 'New Year',
      text: 'Which element gives fireworks a red color?',
      options: ['Barium', 'Strontium', 'Sodium', 'Copper'],
      correctIndex: 1,
    },
    {
      category: 'New Year',
      text: 'How many times do temple bells traditionally ring in Japan at New Year?',
      options: ['12', '24', '108', '365'],
      correctIndex: 2,
    },
    {
      category: 'New Year',
      text: 'Which bridge is the centerpiece of Sydney’s New Year fireworks?',
      options: ['Harbour Bridge', 'Tower Bridge', 'Golden Gate', 'Story Bridge'],
      correctIndex: 0,
    },
    {
      category: 'New Year',
      text: 'What is hidden inside the Greek New Year’s cake vasilopita?',
      options: ['An almond', 'A coin', 'A ring', 'A bean'],
      correctIndex: 1,
    },
    {
      category: 'New Year',
      text: 'How much does a magnum of champagne hold?',
      options: ['1 liter', '1.5 liters', '2 liters', '3 liters'],
      correctIndex: 1,
    },
    {
      category: 'New Year',
      text: 'Which piece traditionally closes the Vienna New Year’s Concert?',
      options: ['The Blue Danube', 'Radetzky March', 'Eine kleine Nachtmusik', 'Für Elise'],
      correctIndex: 1,
    },
  ],
}

export function eveningPack(
  id: EveningPackId,
  language: QuizLanguage = 'sv',
): PublicCustomQuestion[] {
  const bank = language === 'en' ? EN : SV
  return (bank[id] ?? bank.partyNight).map((q) => ({
    ...q,
    options: [...q.options] as [string, string, string, string],
  }))
}

export const EVENING_PACK_IDS: EveningPackId[] = [
  'birthday',
  'office',
  'family',
  'partyNight',
  'newYear',
]
