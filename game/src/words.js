// The word hoard: the dictionary the chain is judged against, and the indexes the rules
// read from it. The full hoard is words.txt beside the game (a data file, every word
// comma-separated on a single line, fetched once at boot so the game then plays with
// no network). If that fetch
// cannot happen — the page opened straight off the disk, say — a small emergency hoard
// baked in below keeps the game playable, just with fewer words to find.

// prettier-ignore
const FALLBACK_TEXT = 'the quick brown fox jumps over lazy dog spell magic chain quest dragon wizard puzzle castle forest ocean river mountain silver golden crystal shadow meadow garden market harbor meadow spellbound onward upward inward gardenia idea ideal idol image imagine import indeed index india indoor industry infant inform injury inner input insect inside install instant instead instrument insult intact intake integer intense interest internal internet interpret interval interview intimate introduce invent invest invite involve island issue item ivory jacket january jazz jewel job join joke journal journey joy judge juice jump jungle junior jury just justice keen keep kernel kettle key kick kid kind kingdom kiss kitchen knee knife knock know knowledge label labor lack ladder lady lake lamp land landscape language lantern large laser last late laugh launch laundry lava law lawn layer lazy lead leaf league lean learn leather leave lecture left legal legend lemon lend length lens lesson letter level liberty library license life lift light lightning like limit line link lion liquid list listen little live load loan lobby local locate lock logic lonely long look loose lose loss lot loud love lower luck luggage lumber lunch luxury machine mad magic mail main major make male mall manage manner many map marble march margin marine mark market marriage married mask master match mate math matter mature maximum mayonnaise mayor meal mean measure meat media medicine medium meet melody member memory mental mention menu merchant mere merge merit mess metal method middle might mild mile milk mill mind mine minimum minor minute miracle mirror miss mission mistake mix mobile mode model modern modest modify module moment money monitor month mood moon moral more morning most mother motion motor mount mouse mouth move movie much multiple muscle museum music must mutual mystery nail name narrow nation native natural nature near neat neck need needle negative neighbor neither nerve nest net network neutral never new news next nice night noble noise none noon nor north nose note nothing notice notion novel now number nurse object obtain obvious occasion ocean october odd off offer office often oil old olive olympic once one onion online only onto open opera opinion oppose option orange orbit order ordinary organ origin other otherwise ought ounce outcome outer outfit outline output outside oven over overall overcome owe own owner oxygen pace pack package page pain paint pair palace pale panel panic paper parade parent park part participate particular partly partner party pass passage passenger passion past patch path patient pattern pause pay peace peak peanut peer pen penalty pencil people pepper perfect perform perhaps period permanent permit person personal pet phase phone photo phrase physical piano pick picture piece pig pigeon pile pilot pin pink pipe pitch place plain plan plane planet plant plastic plate play pleasant please pleasure plenty plot plus pocket poem poet point pole police policy polish political poll pool poor popular population pork port portion pose position positive possess possible post potato potential pound pour poverty powder power practical praise pray precise predict prefer premier premise premium prepare presence present president press pressure pretend pretty prevent price pride priest primary prime prince print prior prison private prize probably problem proceed process produce product profession professor profile profit program progress project promise prompt proof proper property proposal protect proud prove provide public pudding pull pulse pump pupil purchase pure purple purpose pursue push puzzle qualify quality quantity quarter queen question quick quiet quit quite quiz quote race radio rail rain raise range rank rapid rare rate rather ratio raw reach react read ready real realm rear reason rebel recall receive recent recipe record recycle reduce refer reflect reform refuse region register regular reject relax release relevant relief religion rely remain remember remind remote remove render rent repair repeat replace reply report represent republic request require rescue research resemble reserve resident resist resort resource respect respond responsible rest restaurant restore result resume retain retire return reveal revenue review reward rice rich ride rifle right rigid ring riot rise risk rival river road roast robot rock rocket role roll roof room root rope rose rough round route royal rub rude rug rule run rural rush russian sacred sad safe sail saint salad salary sale salt same sample sanction sand satellite sauce save say scale scan scandal scare scene schedule scheme scholar school science scope score scratch screen script sea search season seat second secret section sector secure see seed seek seem segment seize select self sell semester senate senior sense sensitive sentence separate sequence series serious serve service session set setting settle seven several severe sex shade shadow shaft shake shall shame shape share sharp she sheep sheet shelf shell shelter shift shine ship shirt shock shoe shoot shop shore short shot should shoulder shout show shower shut shy sick side sigh sight sign signal silence silk silly silver similar simple since sing single sink sir sister sit site situation six size ski skill skin skirt sky slave sleep slice slide slight slim slip slope slow small smart smell smile smoke smooth snake snap snow soap soccer social society sock soda soft soil solar soldier solid solution solve some son song soon sophisticated sorry sort soul sound soup source south space spare speak special species specific speech speed spell spend sphere spill spin spirit split spokesman sponsor spoon sport spot spread spring square squeeze stability stable staff stage stair stake stand star stare start state statement station statue status stay steady steal steel stem step stick still stir stock stomach stone stop store storm story stove straight strange strategy stream street strength stress stretch strict strike string strip stroke strong structure student studio study stuff style subject submit substance succeed such sudden suffer sugar suggest suit summer sun super supply support supreme sure surface surprise surround survey survive suspect sustain swear sweat sweep sweet swim swing switch symbol symptom system table tackle tail take tale talent talk tall tank tape target task taste tax tea teach team tear technical technique technology teen telephone telescope television tell temperature temple temporary ten tend tennis tension tent term terrible territory test text than thank theater their theme theory therapy therefore thick thief thin thing think third thorough those though thought thousand threat three throat through throw thumb thursday thus ticket tide tie tight tile till timber time tin tiny tip tire title tobacco today toe together toilet tomato tomorrow tone tongue tonight too tool tooth top topic toss total touch tough tour toward towel tower town toy trace track trade tradition traffic trail train transfer transform transit translate transmit travel tray treasure treat tree trend trial tribe trick trigger trim trio trip troop trouble truck true truly trunk trust truth try tube tumble tune tunnel turkey turn tutor twelve twenty twice twin two typical ugly ultimate unable unaware uncle under undergo understand unfortunate uniform union unique unit united universe unknown unless unlike unlikely until unusual upper upset urban urge use used useful user usual utility vacation vacuum valid valley value van various vary vast vegetable vehicle venture verbal verdict version very vessel veteran via victim victory video view village vintage violence virtual virus visible vision visit visual vital vitamin vivid vocal voice volume vote voyage wage wait wake walk wall wander want war warm warn wash waste watch water wave way weak wealth weapon wear weather web wedding week weigh weird welcome welfare well west wet whale what wheat wheel when where whether which while whip whisper white who whole whose why wide widow wife wild will win wind window wine wing winner winter wipe wire wisdom wise wish with withdraw within without witness wolf woman wonder wood wool word work world worry worth would wound wrap wrist write wrong yard year yellow yes yesterday yet yield yoga you young your youth zone zoo';

function parseWords(text) {
  const seen = new Set();
  // The hoard ships comma-separated; splitting on commas and whitespace alike also
  // keeps the space-separated emergency hoard below parseable by the same code.
  for (const part of text.split(/[,\s]+/)) {
    const word = part.trim().toLowerCase();
    if (word && /^[a-z]{3,12}$/.test(word)) seen.add(word);
  }
  return [...seen].sort();
}

/**
 * Build the lexicon from a word list: membership, plus indexes by first letter and by
 * first two letters so the rules can count and draw continuations for any link.
 */
export function createLexicon(words) {
  const set = new Set(words);
  const byPair = new Map();
  const byLetter = new Map();
  for (const word of words) {
    const pair = word.slice(0, 2);
    if (!byPair.has(pair)) byPair.set(pair, []);
    byPair.get(pair).push(word);
    const letter = word[0];
    if (!byLetter.has(letter)) byLetter.set(letter, []);
    byLetter.get(letter).push(word);
  }
  // Start words are mid-length words whose last two letters open many continuations,
  // so a fresh chain always has somewhere to go.
  const starts = words.filter((w) => w.length >= 5 && w.length <= 8 && (byPair.get(w.slice(-2))?.length ?? 0) >= 10);
  return {
    size: set.size,
    has: (word) => set.has(word),
    /** How many hoard words begin with this two-letter link (0 makes a link a dead end). */
    continuationCount: (pair) => byPair.get(pair)?.length ?? 0,
    wordsStartingWith: (pair) => byPair.get(pair) ?? [],
    wordsStartingWithLetter: (letter) => byLetter.get(letter) ?? [],
    /** A start word for a new chain, drawn with the seeded generator. */
    pickStartWord: (random) => starts[Math.floor(random() * starts.length)],
  };
}

/** Load the full hoard from words.txt; fall back to the baked-in emergency hoard. */
export async function loadLexicon() {
  try {
    const response = await fetch('./words.txt');
    if (!response.ok) throw new Error(`words.txt: ${response.status}`);
    const words = parseWords(await response.text());
    if (words.length < 1000) throw new Error('words.txt too small');
    return createLexicon(words);
  } catch {
    return createLexicon(parseWords(FALLBACK_TEXT));
  }
}
