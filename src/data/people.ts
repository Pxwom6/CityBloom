/**
 * Residents' names, faces, jobs and words (City Life, feature 1): only the words and the choices. Who lives
 * where is worked out on the page by `src/client/people.ts`; the sim knows nothing of any of it.
 *
 * Names are ordinary ones from many places, first and family names drawn apart, so any pairing can come
 * up. A pairing that is a famous person's goes in `AVOID` and is never made. A resident's name is a place in
 * a list of this length: once the game is out with these, change none of them (a longer list would rename
 * everybody, and a player's friend must not wake up as somebody else).
 *
 * The words' rules: a line or two, dry and kind, British; nobody is hurt, ill, sad or frightened, and
 * nothing is said that the city itself didn't do. "They", never "he" or "she": a name says nothing of that.
 */

import type { FestivalId } from './festivals';

const list = (s: string): readonly string[] => s.split(' ');

export const FIRST_NAMES: readonly string[] = list(
  'Abel Adaeze Agnes Aisha Akira Alba Aleksi Alice Amara Amir Anders Anil Anneke Anya Arjun Astrid Awa Basil ' +
    'Beatriz Bela Bilal Bonnie Bram Bronwen Callum Carlos Carmen Cedric Chiara Chidi Chloe Clara Daan Dalia ' +
    'Delphine Desmond Dewi Dilnoza Dora Eamon Edith Eilidh Elif Elsa Emeka Emre Enid Erik Esra Etta Eun-ji Farid ' +
    'Felix Fiona Flora Freya Gareth George Gita Greta Gwen Hamish Hana Harold Hassan Hector Hiroshi Hyun-woo Ida ' +
    'Idris Ines Ingrid Isla Ivo Jamal Jarrah Jasper Jin Joao Jonas Juno Kaia Keiko Kiran Kofi Lars Leila Lerato ' +
    'Linh Lorna Luca Mabel Magda Malik Marek Marta Mateo Maya Meera Mei Milo Mina Mohan Nadia Nell Nia Niamh ' +
    'Nikhil Noor Olek Olive Omar Otis Otto Pablo Paloma Pearl Petra Pia Priya Rafiq Ravi Rhys Rosa Rowan Ruth ' +
    'Sanna Saoirse Selma Sione Soren Stella Tamsin Tariq Tess Thandi Theo Tilda Tomasz Uma Umar Vera Vikram ' +
    'Wanjiru Wendell Wilf Yara Yuki Yusuf Zara Zeynep Zofia',
);

export const FAMILY_NAMES: readonly string[] = list(
  'Abara Achterberg Adeyemi Albrecht Almeida Appleyard Asante Aydin Bakare Banerjee Barrowclough Baxter ' +
    'Beaumont Bellweather Bergstrom Bianchi Birch Blomqvist Bramble Brightwell Cardoso Castellano Chakraborty ' +
    'Chaudhry Cho Chukwu Coppersmith Cotterill Crabtree Dasgupta Delacroix Demir Diallo Dlamini Dobson Doyle ' +
    'Dubois Eklund Eriksen Esposito Fairweather Farrow Featherstone Fernandes Ferreira Finch Fofana Garside ' +
    'Goswami Greenhalgh Gunawan Haddad Halvorsen Hargreave Hashimoto Higginbottom Hoang Holloway Honeycutt ' +
    'Horvat Hussain Ibarra Ito Iyer Jankowski Jensen Joshi Kamau Kapoor Karimov Kaur Kiplagat Kovacs Kowalski ' +
    'Kuroda Larkin Laurent Lindqvist Lockett Mahlangu Malhotra Marchetti Marlowe McAllister Medina Mistry Moana ' +
    'Molina Moreau Mwangi Nair Nakamura Nguyen Nightingale Nkosi Novak Oduya Ogilvie Okafor Okonjo Olsen Ortega ' +
    'Osei Palmqvist Papadakis Park Patel Pemberton Petrov Pickles Pillai Pinheiro Popescu Postlethwaite Quill ' +
    'Quispe Rahman Ramirez Rasmussen Rautio Ravenscroft Rossi Sahin Salazar Sandoval Sato Schneider Sharma ' +
    'Siddiqui Silva Sithole Sorensen Stavros Suzuki Takahashi Tamihana Tanaka Teixeira Thistlewood Thorne Tran ' +
    'Umarov Underhill Vandermeer Varga Vasquez Vieira Virtanen Wainwright Walcott Wambui Weatherby Whitlock ' +
    'Winterbottom Wojcik Yamamoto Yeo Yildiz Zhou Ziegler Zielinski',
);

/** "First Family" pairs never made, because somebody famous has that name (or one very like it). */
export const AVOID: ReadonlySet<string> = new Set(
  (
    'Aisha Rahman|Akira Sato|Akira Suzuki|Amir Hussain|Anders Eklund|Anders Rasmussen|Anil Kapoor|Arjun Kapoor|' +
    'Bela Kovacs|Bela Varga|Callum Doyle|Clara Novak|Carlos Vieira|Elsa Schneider|Emeka Okafor|Emre Demir|' +
    'Felix Finch|Flora Finch|Gita Kapoor|Hiroshi Sato|Hiroshi Yamamoto|Hyun-woo Cho|Ivo Vieira|Joao Almeida|' +
    'Joao Cardoso|Joao Ferreira|Joao Pinheiro|Joao Silva|Joao Teixeira|Joao Vieira|Jonas Eriksen|Lars Rasmussen|' +
    'Luca Rossi|Marta Ortega|Marta Silva|Marta Vieira|Mohan Joshi|Nadia Hussain|Nadia Siddiqui|Nikhil Banerjee|' +
    'Nikhil Chakraborty|Noor Siddiqui|Priya Banerjee|Ravi Kapoor|Ravi Patel|Rosa Park|Soren Rasmussen|' +
    'Stella Kowalski|Theo Walcott|Tomasz Zielinski|Uma Dasgupta|Vera Petrov|Vikram Kapoor|Yuki Ito|' +
    'Yuki Tanaka|Yuki Yamamoto|Yusuf Demir|Yusuf Yildiz'
  ).split('|'),
);

/** What a face is drawn from (`Face` holds a place in each list). Toy colours, as the walkers wear. */
export const FACE = {
  skin: ['#f6d7bd', '#e8b98f', '#c98d5f', '#9b6440', '#6e452c', '#4b2f20'],
  hair: ['#2b2320', '#5a3a24', '#8a5a2b', '#c98a3a', '#e2c27a', '#a5402c', '#c9c9cc'],
  /** Shapes, drawn in `src/ui/People.tsx`. */
  cut: ['short', 'long', 'bun', 'curls', 'plaits', 'fringe', 'bald'] as const,
  hat: ['none', 'none', 'none', 'none', 'none', 'cap', 'beanie', 'sunhat'] as const,
  shirt: ['#c94c4c', '#3f6fb5', '#e0b93a', '#4f9a6a', '#e07b39', '#8e5bb5', '#2f8f95', '#c25a86'],
};
/** The last hair colour is grey: everyone's in the end. */
export const GREY = FACE.hair.length - 1;

/** How old somebody is, for what they do and how they put things. */
export type Stage = 'tiny' | 'child' | 'teen' | 'adult' | 'old';
/** Ages each stage starts at; the last working birthday, and when even the oldest move to the coast. */
export const AGES = { child: 5, teen: 12, adult: 18, graduate: 22, old: 67, coast: 92 };

/** The kinds of place somebody works, and the jobs there. */
export type JobPlace =
  | 'shop'
  | 'store'
  | 'office'
  | 'workshop'
  | 'warehouse'
  | 'factory'
  | 'lab'
  | 'fire'
  | 'police'
  | 'clinic'
  | 'school'
  | 'university'
  | 'library'
  | 'depot'
  | 'rail'
  | 'garden'
  | 'works'
  | 'power'
  | 'hotel'
  | 'airport'
  | 'seaport'
  | 'stadium';

const jobs = (s: string): readonly string[] => s.split('|');
/** All said with "a" or "an" before them. */
export const JOBS: Record<JobPlace, readonly string[]> = {
  shop: jobs(
    'baker|florist|greengrocer|barista|hairdresser|bookseller|cheesemonger|bicycle mender|key cutter|cake decorator|shoe mender|toy seller',
  ),
  store: jobs('window dresser|shop assistant|hat fitter|escalator attendant|gift wrapper|pillow tester'),
  office: jobs(
    'bookkeeper|graphic designer|receptionist|solicitor|planner|web designer|translator|meetings organiser|insurance clerk|puzzle editor',
  ),
  workshop: jobs('joiner|potter|upholsterer|welder|clock mender|sign painter|furniture maker'),
  warehouse: jobs('forklift driver|packer|stock counter|label maker|crate stacker'),
  factory: jobs('machinist|biscuit tester|fitter|quality checker|line manager|button presser|canteen cook'),
  lab: jobs('robot tuner|lab technician|software engineer|battery designer|telescope maker'),
  fire: jobs('firefighter|fire engine driver'),
  police: jobs('police officer|desk sergeant'),
  clinic: jobs('nurse|doctor|receptionist|paramedic'),
  school: jobs('teacher|school cook|music teacher|caretaker|teaching assistant'),
  university: jobs('lecturer|librarian|professor of beetles|lab assistant'),
  library: jobs('librarian|storyteller'),
  depot: jobs('driver|mechanic|timetable planner'),
  rail: jobs('train driver|ticket inspector|platform announcer'),
  garden: jobs('gardener|park keeper'),
  works: jobs('recycling sorter|bin lorry driver|snowplough driver'),
  power: jobs('engineer|electrician'),
  hotel: jobs('chef|porter|pastry cook'),
  airport: jobs('pilot|air traffic controller|baggage handler'),
  seaport: jobs('crane driver|harbour pilot'),
  stadium: jobs('groundskeeper|pie seller|turnstile keeper'),
};

/** What somebody has gone to the shops for. */
export const ERRANDS: readonly string[] = [
  'milk',
  'a birthday card',
  'one lemon',
  'light bulbs',
  'more biscuits',
  'something for tea',
  'a new umbrella',
  'cat food',
  'stamps',
  'a very particular screw',
  'a loaf and a paper',
  'wool',
  'a bigger saucepan',
  'plant food',
  'socks',
  'nothing in particular',
];

/** A line, for anyone or for some ages only. */
export type Line = string | { say: string; who: readonly Stage[] };
const KID: readonly Stage[] = ['child'];
const YOUNG: readonly Stage[] = ['child', 'teen'];
const GROWN: readonly Stage[] = ['teen', 'adult', 'old'];
const kid = (say: string): Line => ({ say, who: KID });
const young = (say: string): Line => ({ say, who: YOUNG });
const grown = (say: string): Line => ({ say, who: GROWN });
const teen = (say: string): Line => ({ say, who: ['teen'] });
const adult = (say: string): Line => ({ say, who: ['adult'] });
const old = (say: string): Line => ({ say, who: ['old'] });

/**
 * What a home's mood factors (`happinessFactors`) sound like in its residents' words: the first pattern that
 * fits the factor's label, a good one or a bad one. A factor with no words here is never spoken of.
 */
export const MIND: readonly { on: RegExp; lines: readonly Line[] }[] = [
  {
    on: /zoo nearby/i,
    lines: [
      grown('You can hear the lions yawn from our kitchen. It’s catching.'),
      grown('We live by the zoo. I say good morning to a giraffe over the fence.'),
      kid('I’ve been to the zoo again. The penguins definitely know my name.'),
    ],
  },
  {
    on: /no power/i,
    lines: [
      grown('We’ve found the candles. We have not found the matches.'),
      grown('No telly, so we’re having a conversation. It’s going fine.'),
      kid('The lights are off, so we’re camping in the front room!'),
    ],
  },
  {
    on: /power shortage/i,
    lines: [
      grown('The lights keep flickering. Very spooky. That will do now.'),
      grown('The toaster and the telly have to take turns.'),
    ],
  },
  {
    on: /no water|water shortage/i,
    lines: [
      grown('Nothing comes out of the taps but a sort of cough.'),
      grown('No water, so no washing up. I’m trying to look upset about it.'),
      kid('I don’t have to have a bath. This is the best day.'),
    ],
  },
  {
    on: /sewage/i,
    lines: [
      grown('Something is up with the drains. We don’t discuss it at dinner.'),
      grown('We’ve bought a lot of candles. The sort that smell of something else.'),
      kid('Our whole street smells and for once it isn’t me.'),
    ],
  },
  {
    on: /polluted tap water/i,
    lines: [
      grown('The tap water has gone an interesting colour. I’m having squash.'),
      grown('The tea tastes of pond. A nice pond, but still.'),
      grown('We’re boiling everything now. Even the squash.'),
      grown('There are bits in the tap water. I’ve started to recognise them.'),
      kid('Our bath water is a potion now.'),
    ],
  },
  {
    on: /garbage/i,
    lines: [
      grown('The bins have become a sort of hill. The children have named it.'),
      grown('A fox has moved into our bins. He seems very settled.'),
      kid('Our bin mountain is taller than me!'),
    ],
  },
  {
    on: /^flooded/i,
    lines: [
      grown('The sofa’s upstairs, and so are we. The view’s better, to be fair.'),
      kid('There’s a duck in the hall! Can we keep him?'),
    ],
  },
  { on: /on fire/i, lines: ['We’re all out on the pavement in our slippers. Everyone’s fine.'] },
  {
    on: /no fire station/i,
    lines: [
      grown('The nearest fire engine is miles off. I’ve hidden the toaster.'),
      grown('There’s no fire station near us. I blow out the candles twice.'),
    ],
  },
  {
    on: /fire station nearby/i,
    lines: [
      grown('Nice to hear a fire engine go by. Nicer when it keeps going.'),
      kid('I waved at the fire engine and it did the NOISE.'),
    ],
  },
  {
    on: /no police/i,
    lines: [
      grown('My garden gnome has gone, and nobody came to take a statement.'),
      grown('No police round here. The cat’s doing what she can.'),
    ],
  },
  {
    on: /police nearby/i,
    lines: [
      grown('A police officer said good morning. I said I hadn’t done anything.'),
      kid('A police officer let me try the hat on.'),
    ],
  },
  {
    on: /crime/i,
    lines: [
      grown('Somebody has pinched my bicycle bell. Just the bell.'),
      grown('One gnome is missing. The other gnome isn’t talking.'),
    ],
  },
  {
    on: /no health care/i,
    lines: [
      grown('It’s a long old way to a doctor from here. I’m eating an apple.'),
      grown('No clinic near us. I’ve bought a scarf, to be on the safe side.'),
    ],
  },
  {
    on: /health care nearby/i,
    lines: [
      grown('The clinic has a fish tank. I’m perfectly well. I just like the fish.'),
      kid('The clinic has plasters with dinosaurs on. I’ve got four.'),
    ],
  },
  {
    on: /primary school|high school/i,
    lines: [
      adult('There’s no school place going, so the kitchen has been reorganised. By a six-year-old.'),
      kid('There’s no room for me at the school. I’m being ever so brave about it.'),
      teen('No school place yet. I’m heartbroken. Look at my heartbroken face.'),
    ],
  },
  { on: /university/i, lines: [teen('I’d go to university if there was a seat. Or a chair. I’d stand.')] },
  {
    on: /school nearby/i,
    lines: [
      kid('We’ve got a class hamster. He’s called Mayor, after you.'),
      adult('The school run is a school stroll. I’m never moving.'),
      teen('School’s round the corner. I’m still late. It’s a gift.'),
    ],
  },
  {
    on: /wet today/i,
    lines: [
      grown('Bit damp for the park today. The ducks are thrilled.'),
      kid('The slide is wet, which makes it FASTER.'),
    ],
  },
  {
    on: /park nearby/i,
    lines: [
      grown('Had my sandwich in the park. So did a pigeon. Same sandwich.'),
      kid('There’s a park! I’ve been on everything twice!'),
      old('There’s a bench in that park with my name on it. Not officially.'),
    ],
  },
  {
    on: /polluted air/i,
    lines: [
      grown('The washing comes in greyer than it went out.'),
      grown('I opened a window for some fresh air. I’ve shut it again.'),
      kid('The sky is a funny colour, so I drew it in brown.'),
    ],
  },
  {
    on: /^noise/i,
    lines: [
      grown('Pardon? You’ll have to speak up. It’s ever so loud here.'),
      kid('I can shout louder than our whole street. Listen.'),
    ],
  },
  { on: /fallout/i, lines: [grown('We’re keeping the windows shut for now, thank you.')] },
  { on: /feels safe/i, lines: [grown('There’s a shelter round the corner. It’s mostly full of chairs.')] },
  { on: /tired of war/i, lines: [grown('I’d love a month with nothing in the news but a lost cat.')] },
  { on: /ashamed/i, lines: [grown('I’d rather talk about something else, if it’s all the same.')] },
  {
    on: /without jobs/i,
    lines: [
      adult('Not enough work about. My interview shirt is ironed and ready.'),
      adult('I wrote to forty firms. One wrote back: no, but ever so nicely.'),
    ],
  },
  {
    on: /everyone has a job/i,
    lines: [
      adult('I’ve got a job, and a mug with my name on. Sorted.'),
      adult('Work’s going well. I’ve been trusted with the label printer.'),
    ],
  },
  {
    on: /short commute/i,
    lines: [
      adult('My way to work is exactly one song long.'),
      adult('I can leave at five to nine and still be early. It annoys people.'),
    ],
  },
  {
    on: /long commute/i,
    lines: [
      adult('I’ve finished three audiobooks in this traffic. This month.'),
      adult('I know the back of that lorry better than my own kitchen.'),
    ],
  },
  {
    on: /few shops/i,
    lines: [
      grown('We’re out of milk. That’s the day gone, then.'),
      grown('The nearest shop is so far off that ice cream comes home as soup.'),
    ],
  },
  {
    on: /shops nearby/i,
    lines: [
      grown('I popped out for milk and came back with a lamp.'),
      adult('The shops are two minutes away. My wages are one minute away.'),
      kid('The shop has seven kinds of crisps.'),
    ],
  },
  {
    on: /festival nearby/i,
    lines: [
      'There’s bunting up! I do like bunting.',
      grown('There’s a band outside. We’ve given up on the television.'),
      grown('I only went out for milk, and I’ve come home with a prize.'),
      kid('I can smell sausages and hear a DRUM.'),
    ],
  },
  {
    on: /talking about the festival/i,
    lines: [
      grown('I’m still finding confetti. Some of it’s in the toaster.'),
      grown('I’m having a quiet sit down. It was a very good festival.'),
      kid('I’m going to talk about it until there’s another one.'),
    ],
  },
  {
    on: /high street nearby/i,
    lines: [
      'I only went out for bread. That was three hours ago.',
      grown('I sat down for one coffee. They brought me somebody’s birthday cake.'),
      grown('I’ve walked up and down it twice, and I’d do it again.'),
      kid('I got wet in the fountain. It was an accident. Both times.'),
    ],
  },
  {
    on: /beach nearby/i,
    lines: [
      'There’s still sand in my shoes. Worth it.',
      grown('There’s sand in the hall. There’s always sand in the hall. I don’t mind.'),
      grown('It’s five minutes to the beach, and forty to find the towel.'),
      kid('I’m nearly all sand.'),
    ],
  },
  {
    on: /taxes are high/i,
    lines: [
      adult('I opened the tax bill. Then I closed it again.'),
      adult('Taxes are up. We’ve gone back to the plain biscuits.'),
    ],
  },
  { on: /taxes are low/i, lines: [adult('Taxes are low. I’ve started buying the good biscuits.')] },
  { on: /no road link/i, lines: [grown('There’s no road out of here. I’ve started waving at birds.')] },
];
/** The neighbourhood's own factor swings either way under one name. */
export const MIND_PLACE = {
  good: [
    grown('People say good morning round here, and they seem to mean it.'),
    grown('I like it here. Even the pigeons look well.'),
  ],
  bad: [
    grown('It could do with a bit of love round here. And a bench.'),
    grown('It’s not a pretty street, but it’s got personality. That’s what we tell people.'),
  ],
} satisfies Record<string, readonly Line[]>;

/** What is on anyone's mind when nothing about the home is; and all a very small person ever says. */
export const MIND_ANY: Record<Stage, readonly string[]> = {
  tiny: ['Dog!', 'Again!', 'I found a snail.', 'No.', 'This is my stick.', 'Where does the moon go?'],
  child: [
    'I can hold my breath for eleven. Want to see?',
    'When I grow up I’m going to be a bus.',
    'I’ve got a loose tooth and everyone has to look at it.',
    'I know a fact about sharks.',
    'My best friend is Olek. Or it was on Tuesday.',
  ],
  teen: [
    'I’m not cross. This is just my face.',
    'I could run this town. After lunch.',
    'It’s fine.',
    'I’ve started a band. We need instruments.',
  ],
  adult: [
    'I went upstairs for something. It’ll come to me.',
    'I’m thinking of growing a marrow.',
    'I’ve got a drawer for batteries and a drawer for flat batteries, and I’ve mixed them up.',
    'Mustn’t grumble. I’ve got a list, though.',
    'I’ve been meaning to fix that shelf since we moved in.',
  ],
  old: [
    'I remember when this was all fields. It wasn’t that long ago.',
    'I’ve taken up bowls. I’m ruthless.',
    'You’re the mayor? You look about twelve.',
    'I’m knitting something. I’ll know what when it’s finished.',
  ],
};
/** With a battle on in the city. */
export const MIND_BATTLE: readonly Line[] = [
  'We’re under the stairs. Somebody remembered the biscuits.',
  'I’ve told them all it’s very noisy fireworks.',
  'Come on, our side!',
];

/** What can go in a followed person's diary. */
export type DiaryKind =
  | 'met'
  | 'movedIn'
  | 'birthday'
  | 'school'
  | 'highSchool'
  | 'university'
  | 'graduated'
  | 'leftSchool'
  | 'job'
  | 'jobAway'
  | 'jobBack'
  | 'promoted'
  | 'laidOff'
  | 'workShut'
  | 'workFire'
  | 'retired'
  | 'powerCut'
  | 'waterOut'
  | 'rubbish'
  | 'flood'
  | 'fire'
  | 'fireNear'
  | 'homeWorks'
  | 'newShop'
  | 'newWork'
  | 'newHomes'
  | 'newPark'
  | 'newSchool'
  | 'newService'
  | 'newSight'
  | 'snow'
  | 'heat'
  | 'storm'
  | 'milestone'
  | 'vote'
  | 'match'
  | 'matchWon'
  | 'matchLost'
  | 'matchDrawn'
  | 'finalLost'
  | 'bottom'
  | 'notBottom'
  | 'title'
  | 'launch'
  | FestivalId
  | 'festivalOff'
  | 'ferry'
  | 'beachShut'
  | 'beachOpen'
  | 'beachDay'
  | 'flashFlood'
  | 'battle'
  | 'spring'
  | 'summer'
  | 'autumn'
  | 'winter'
  | 'desert'
  | 'island'
  | 'thought'
  | 'movedAway'
  | 'postcard'
  | 'cameBack';

/**
 * The words for each kind, `{street}` and the like filled in from the entry's facts. Several to a kind, so
 * a long life doesn't repeat itself; which one an entry has is part of the entry, so once the game is out
 * with these, add to the end of a list and never reorder it.
 *
 * It is their own diary, so it is "I" and "we"; the player is the mayor. A line may use only the facts its
 * kind is given (`DIARY_FACTS`).
 */
export const DIARY: Record<DiaryKind, readonly Line[]> = {
  met: [
    grown('Met the mayor on {street}. Shorter than I’d expected, or possibly further away.'),
    grown('The mayor said hello on {street}. I said “you too”. Nobody knows why.'),
    grown('Met the mayor on {street}. I was carrying a marrow at the time.'),
    grown('The mayor stopped to talk on {street}. I mentioned the bins. I always mention the bins.'),
    kid('I met the MAYOR on {street}! I showed them my best stick.'),
    kid('The mayor said hello to me on {street}. I told them my fact about sharks.'),
    grown('Met the mayor on {street}. I had a whole speech ready. I said “nice weather”.'),
    grown('The mayor waved to me on {street}. I was halfway through a yawn. It’s done now.'),
    grown(
      'Shook hands with the mayor on {street}. They have the hands of somebody who draws a lot of roads.',
    ),
    grown('Met the mayor on {street}. I told them it wants a bench. I think it went in.'),
  ],
  movedIn: [
    grown('Moved in to {street}. The kettle was unpacked first, as is right.'),
    grown('Moved in to {street}. Nine boxes say KITCHEN. None of them is the kitchen.'),
    kid('We live on {street} now. I’ve bagsied the best bedroom.'),
    grown('Moved in to {street}. Three neighbours came to say hello, and one cat. The cat has stayed.'),
    grown(
      'Moved in to {street}. The sofa wouldn’t go through the door, and then it did. We don’t discuss how.',
    ),
    grown('Moved in to {street}. Had chips for tea, off a box, on the floor. Best meal in years.'),
    grown('Moved in to {street}. I’ve tried every light switch twice. One of them does nothing at all.'),
  ],
  birthday: [
    grown('{age} today. I asked for no fuss and got exactly the right amount of fuss.'),
    grown('Turned {age}. There was cake. There is no longer cake.'),
    grown('{age} today, and I still can’t whistle.'),
    {
      say: 'Happy birthday to me: {age}. I got socks. I’m at an age where I was pleased.',
      who: ['adult', 'old'],
    },
    grown('{age}! I don’t feel a day over yesterday.'),
    grown('My birthday. {age} candles is a lot of candles. The smoke alarm agreed.'),
    grown('Turned {age} on {street}. The neighbours sang, some of them the right song.'),
    young('I’m {age}! I had a cake shaped like a digger.'),
    young('I’m {age} now. That’s nearly in charge.'),
    kid('I am {age}. I’ve been waiting for this for a YEAR.'),
  ],
  school: [
    kid('First day at school on {street}. I was very brave. My bag is bigger than me.'),
    kid('I go to school now, on {street}. I’ve got a peg with my name on.'),
  ],
  highSchool: [
    young('Started at the high school on {street}. My blazer is three sizes too big, on purpose apparently.'),
    young('First day at the high school on {street}. Got lost twice. Met a skeleton (it’s for science).'),
  ],
  university: [
    grown('Started at the university on {street}. I own one saucepan and big ideas.'),
    grown('I’m a student now, at the university on {street}. I’ve bought a scarf.'),
  ],
  graduated: [
    grown('Finished university! I have a certificate and, for one afternoon, a hat.'),
    grown('That’s university done. I know a great deal about one thing.'),
  ],
  leftSchool: [
    grown('Last day of school. I’ve kept the ruler.'),
    grown('Left school today. Said goodbye to the hamster.'),
  ],
  job: [
    grown('New job! I’m {a} at the {place} on {street}. I’ve already got a favourite mug.'),
    grown('Started as {a} at the {place} on {street}. Learned nine names. Forgot eight.'),
    grown('I’m {a} now, at the {place} on {street}. I’ve been given a badge and a chair that goes round.'),
  ],
  jobAway: [
    grown('Found work in the next town. The sandwiches are better there. I’ve told no one.'),
    grown('Working over in the next town now. I wave at our sign on the way out.'),
  ],
  jobBack: [
    grown('Back at the {place} on {street}. Same mug. Somebody’s adjusted my chair.'),
    grown('The {place} has asked me back! They’d kept my mug. I’d kept their stapler.'),
    grown('I’ve got my old job back at the {place}. We all pretended I’d been on holiday.'),
  ],
  promoted: [
    grown('They’re making the {place} bigger, and I’ve been promoted. New badge, same stairs.'),
    grown('Promoted! The {place} on {street} is growing, and I get a key to a cupboard.'),
  ],
  laidOff: [
    grown('The job’s come to an end. I have never been so on top of the washing-up.'),
    grown('Between jobs for a bit. The shed has never looked better.'),
  ],
  workShut: [
    grown('The {place} on {street} has shut. We each took a plant home.'),
    grown('That’s the {place} closed, then. We had a good tea and swapped numbers. Something will turn up.'),
  ],
  workFire: [
    grown('Fire at the {place}! We stood in the car park and counted each other twice. All there.'),
    grown('Small fire at work. I rescued the good stapler.'),
  ],
  retired: [
    grown('Retired today. They gave me a clock, now that I needn’t know the time.'),
    grown('My last day at work. I’m going to have a second breakfast, and then I’ll see.'),
  ],
  powerCut: [
    grown('The lights went out on {street} for {hours}. We played cards by torchlight. I was cheated.'),
    grown('No power for {hours}. The ice cream had to be eaten. Somebody had to do it.'),
    grown('{hours} without the lights. Turns out the neighbours are very nice.'),
    grown('Power cut, {hours} of it. I read a whole book. Well, I held one.'),
    young('It was all dark for {hours}! We did shadow puppets. I did a rabbit. I only know the rabbit.'),
  ],
  waterOut: [
    grown('No water on {street} for {hours}. I have never looked at a bath with such love.'),
    grown('The taps were off for {hours}. I made one cup of tea last an afternoon.'),
    kid('No baths for {hours}!'),
  ],
  rubbish: [
    grown('The bins on {street} have joined up. I think they’re organising.'),
    grown('Nobody’s come for the rubbish on {street}. A fox came. He didn’t want it either.'),
  ],
  flood: [
    grown('{street} was a river today. A duck looked in and seemed disappointed.'),
    grown('Water on {street}. We carried the sofa upstairs, and have agreed it lives there now.'),
    kid('{street} was a river! I sailed my welly all the way down it.'),
  ],
  fire: [
    grown('A bit of a fire at ours. Everyone’s out and fine. The toaster has been spoken to.'),
    grown('Fire at home! All safe on the pavement in our slippers. I met the whole street.'),
    kid('A real fire engine came to OURS. Everybody’s fine. I got to see the hose.'),
  ],
  fireNear: [
    grown('Fire at the {place} on {street}. We stood outside with a flask and were no help at all.'),
    grown('A fire engine came for the {place} on {street}. Lovely and shiny. I offered them a biscuit.'),
    grown('Fire at the {place} on {street}. All out, all fine. I’ve lent somebody my dressing gown.'),
    kid('There was a fire engine on {street} and it was REALLY LOUD.'),
  ],
  homeWorks: [
    grown('Builders are making our place bigger. I’ve made forty cups of tea.'),
    grown('Scaffolding up on {street}. It’s ours. We’re going up in the world.'),
    kid('There’s a digger at ours! I’ve named it.'),
  ],
  newShop: [
    grown('There’s {a} on {street} now. I went in for nothing and came out with nine things.'),
    grown('The {place} on {street} opened. I was fourth through the door. I’d been aiming for third.'),
    young('There’s a new {place} on {street}. I’ve spent all my money already. Good.'),
  ],
  newWork: [
    grown('There’s {a} open on {street} now. Lots of people in hats walking about looking pleased.'),
    grown('They’ve finished the {place} on {street}. It hums. I’ve started humming back.'),
  ],
  newHomes: [
    grown(
      'New neighbours on {street}. I took round a cake. They brought round a cake. We are up to our necks in cake.',
    ),
    grown('Somebody’s moved in on {street}. They have a piano. I hope they can play it.'),
    grown('New people on {street}. We’ve nodded. In a year or two we may speak.'),
    kid('There are new people on {street} and they’ve got a DOG.'),
  ],
  newPark: [
    grown('There’s {a} by us now. I walked round it twice, being a jogger.'),
    grown('Went to see the new {place}. Sat down. Very good place for that.'),
    kid('There’s a new {place}! I ran all the way round it and then I fell over and it was brilliant.'),
  ],
  newSchool: [
    grown('The {place} on {street} has opened. You can hear break time from our kitchen. I like it.'),
    kid('They’ve built {a} on {street}. I’ve seen it and it’s got a big door.'),
  ],
  newService: [
    grown('We’ve got {a} on {street} now. I feel better already, and I felt fine.'),
    grown('The {place} on {street} is open. I went to have a look and they gave me a leaflet.'),
  ],
  newSight: [
    grown('Went to see the {place}. Took one good photograph and eleven of my thumb.'),
    grown('The {place} is finished! The whole town came to look up at it.'),
    kid('I’ve seen the {place}. It’s the biggest thing I’ve ever seen, and I’ve seen a cow.'),
  ],
  snow: [
    grown('It’s snowing. Built a snowman on {street}. He looks a bit like the mayor.'),
    grown('Snow on {street}. Everybody’s walking like penguins and saying good morning.'),
    grown('Snowed in, nearly. I’ve made soup. It’s mostly for the look of the thing.'),
    kid('SNOW! I made a snow dog. He can’t come in.'),
    kid('It snowed and I caught some on my tongue. It tastes of nothing. Ten out of ten.'),
  ],
  heat: [
    grown('Too hot to think. I’ve got my feet in the washing-up bowl.'),
    grown('Heatwave. The whole of {street} is sitting on its doorsteps.'),
    grown('It’s so hot the butter has given up.'),
    kid('It’s so hot we had ice lollies for BREAKFAST.'),
  ],
  storm: [
    grown('Big storm. Counted from the flash to the bang, and then ran out of numbers.'),
    grown('Thunder all evening on {street}. The cat has moved into the wardrobe.'),
    grown('Thunder. I said “that was close” after every one. None of them was.'),
    grown('Storm in the night. Got up to shut the window, and stayed up to watch.'),
    kid('There was thunder and I wasn’t scared and I’ve told everyone.'),
  ],
  milestone: [
    grown('There are {people} of us in town now. I know at least nine.'),
    grown('{people} people live here now. I’d like it noted that I was here first. Roughly.'),
    kid('There are {people} people in our town. I counted. Not all of them.'),
  ],
  vote: [
    adult('Voted today. It’s a secret. I liked the pencil on a string.'),
    adult('Went to vote. Met everybody I know in the queue, and one I’d been avoiding.'),
    old('Voted. I’ve voted in every one. I like the little booth.'),
  ],
  match: [
    grown('Match day. The town went very quiet, and then very loud.'),
    grown('Went to the match. The pie was hot in the middle and cold at both ends. Perfect.'),
    grown('Off to the match in my good scarf. Came back in somebody else’s.'),
    grown('Went to the match with next door. We agreed about everything but the referee.'),
    kid('I went to the match and shouted so much I’ve run out.'),
  ],
  matchWon: [
    grown('We beat {them} {score}! I hugged a stranger. We’re having tea on Thursday.'),
    grown('{score} against {them}. I’ve not stopped singing. I’ve been asked to.'),
    grown('Beat {them} {score}. I’ll be modest about it in a day or two.'),
    grown('We won, {score}. I didn’t see the goals. I had my hands over my eyes, for luck.'),
    grown('We won! {score}! I’ve told the postman, the cat and a man with a ladder.'),
    grown('Won {score}. I’ve kept the ticket. I keep all the tickets. There’s a drawer.'),
    grown('{them} went home very quiet. {score}. I’ve been smiling since about five o’clock.'),
    kid('WE WON {score}! I shouted the loudest and a man moved seats.'),
    kid('We won {score}. My voice has gone, but I can still do the arms.'),
  ],
  matchLost: [
    grown('Lost to {them}, {score}. We were the better side, in spirit.'),
    grown('{them} won, {score}. The pies were good. I’m choosing to remember the pies.'),
    grown('We lost {score}. I’ve taken the scarf off the hook and put it in the drawer, to think.'),
    grown('Lost {score}. I blame the socks. I’ve put them outside.'),
    grown('{score} to {them}. We walked home the long way and nobody said a word, very kindly.'),
    kid('We lost {score} but I got a scarf, so really I won.'),
    kid('We lost {score}, so we had chips to feel better. I think we should lose more.'),
  ],
  matchDrawn: [
    grown('{score} with {them}. Nobody’s happy, but nobody’s cross. I’ll take it.'),
    grown('Drew {score} with {them}. Came home and couldn’t decide about tea either.'),
    grown('{score}. I clapped both lots. It seemed only fair.'),
    kid('It was {score} so nobody won, so I said I did.'),
  ],
  /** Finals day, when it doesn’t go our way, and the match to stay off the bottom. */
  finalLost: [
    grown('Lost the final to {them}, {score}. We clapped them off, and then had a very long sit down.'),
    grown('Second, then. Second’s good. I’ve said so nine times, and I nearly mean it.'),
    kid('We didn’t win the cup, so I’ve made us one. It’s a yoghurt pot.'),
  ],
  bottom: [
    grown('We’ve come last. There’s a wooden spoon for it. It’s a very nice spoon.'),
    grown('Bottom of the league. The only way is up, or staying here, which is cosy.'),
    kid('We came last and we get a SPOON.'),
  ],
  notBottom: [
    grown('Beat {them} {score}, so we’re not bottom. I’ve never heard singing like it.'),
    grown('Second from bottom! You’d think we’d won the cup.'),
    kid('We’re not last! I’ve told everybody on {street}, and some of them twice.'),
  ],
  title: [
    grown('We won the {title}! There’s an open-topped bus. I waved at it. It’s empty, it’s for later.'),
    grown('We’ve won the {title}! I’ve been singing out of the window. I only know the middle bit.'),
    grown('We won the {title}. I’ve hugged people I’ve been avoiding since March.'),
    grown('The {title} is ours! Nobody on {street} has gone to bed. Somebody’s brought a trombone.'),
    kid('We won the {title}! I’ve run round the garden eleven times and I’m going again.'),
    kid('We won the {title} and I was allowed to stay up and be silly.'),
  ],
  launch: [
    grown('Watched the rocket go up from {street}. I said “wow” out loud, to nobody.'),
    kid('I SAW THE ROCKET. I waved and it definitely saw me.'),
  ],
  /** The festivals, each written of when it is over. */
  newyear: [
    grown('Fireworks for New Year. Everybody said “ooh”. I like to think mine was the best “ooh”.'),
    grown('Saw the year in with a stranger’s flask. We’re friends now. I’ve still got the flask.'),
    grown('Happy New Year. I’ve resolved to finish the shelf.'),
    grown('Stood on the step in my slippers for the fireworks. Best seat in town.'),
    grown('The rockets woke next door’s baby, who said “ooh” as well. So that’s everybody.'),
    kid('FIREWORKS! I stayed up for all of them. The last one was the size of the sky.'),
    kid('I saw the new year come in. It looks the same as the old one, but louder.'),
    kid('I wrote my name with a sparkler. It only stays up for the first bit.'),
  ],
  blossom: [
    grown('Blossom Day. Lay on a rug and looked up until there were petals in my tea.'),
    grown('Blossom Day. Nine of us, one rug. We know each other much better now.'),
    grown('Sat under a tree for Blossom Day. A wasp came. We made it a sandwich of its own.'),
    grown('Blossom Day. I took the potato salad. So did everybody.'),
    grown('Blossom in my hat, blossom in the teapot, blossom in the cat. A good day.'),
    kid('I caught eleven petals on Blossom Day and I’m keeping them in my shoe.'),
    kid('I climbed the blossom tree and it snowed on everybody. They said thank you, mostly.'),
  ],
  midsummer: [
    grown('Went to the street fair and won a coconut. I’ve no idea how you get into one.'),
    grown('Danced at the street fair. It was a small crowd by the band, so I’ve been seen.'),
    grown('Popped out to the fair for ten minutes. Home at eleven, in a hat.'),
    grown('Street fair. The band knows four songs, and I now know three of them.'),
    grown('Guessed how many beans were in the jar at the fair. There were more.'),
    kid('I got my face painted as a tiger at the fair and I’m not washing it off.'),
    kid('I had candyfloss at the fair. It’s in my hair. I’m saving it.'),
  ],
  harvest: [
    grown('Harvest market. I was beaten by a marrow the size of a canoe.'),
    grown('Harvest market. Bought one pumpkin. We had to wheel it home in next door’s pram.'),
    grown('Tried every jam at the Harvest market. I may be up for some time.'),
    grown('Entered my marrow at the Harvest market. It came fourth. There were four.'),
    grown('Only bought a leek at the Harvest market. They wrapped it so nicely that it’s in a vase.'),
    kid('I guessed the weight of a pig at the Harvest market. I was only out by one pig.'),
    kid('I went to the Harvest market and stroked a goat. It ate my ticket.'),
  ],
  lights: [
    grown('Went round the Winter lights with a hot chocolate in each hand. One was for somebody else.'),
    grown('Winter lights. Even next door’s teenager said “wow”, and then looked round to see who’d said it.'),
    grown('Home from the Winter lights. I’ve been looking at our one lamp. It’s doing its best.'),
    grown('Winter lights. Somebody started singing, and then we all had to.'),
    grown('Stood under the biggest tree at the Winter lights until my tea went cold. Worth it.'),
    kid('There were a MILLION lights. I counted up to forty and then it was obvious.'),
    kid('I saw the Winter lights from on top of somebody’s shoulders. I think they were ours.'),
  ],
  townday: [
    grown('Town Day. Cake for everybody. I had a corner, which is the best bit, and told no one.'),
    grown('Town Day. The mayor’s speech was four words long. We cheered every one of them.'),
    grown('Happy birthday, town. I clapped until my hands were the colour of the bunting.'),
    grown('Town Day. I was put in charge of the cake. It was a short job.'),
    grown('Town Day. Waved at the mayor. The mayor waved back, or was swatting something.'),
    kid('It was the town’s birthday and we ate its cake. It didn’t mind.'),
    kid('On Town Day I waved a flag for so long that my arm’s still doing it.'),
  ],
  festivalOff: [
    grown('The party’s been called off. I’d ironed a shirt. I’m wearing it anyway, to do the bins.'),
    grown('No celebrations after all. We had our own in the kitchen. It was mostly crisps.'),
    kid('They called it off, so I did my own parade round the table. I was all of it.'),
  ],
  ferry: [
    grown('There’s a ferry now! I went there and back, for the going there and back.'),
    grown('Took the new ferry. Stood at the front the whole way. Somebody has to.'),
    kid('There’s a BOAT and you can just GO ON IT. I was the captain. There was another one, but I was too.'),
  ],
  beachShut: [
    grown('The beach is shut. The water’s gone a colour I’d call “no”.'),
    grown('They’ve closed the beach until the water’s clean. I’ve told my bucket.'),
    kid('We’re not allowed on the beach, so I’ve made one in the bath.'),
  ],
  beachOpen: [
    grown('The beach is open again. Went in up to the ankles and told everyone it was lovely.'),
    grown('The water’s clean again. I’ve been in, and I’ve come out, and I’ll be warm by Friday.'),
    kid('The beach is BACK! I dug so far down I found some more beach.'),
  ],
  beachDay: [
    grown('Down to the beach. Read the same page of my book four times, so it’s working.'),
    grown('Beach today. I’ve brought most of it home with me.'),
    grown('Paddled. Shrieked. Paddled again.'),
    grown('Fell asleep on the beach with my hat half on. I’m now two colours.'),
    kid('I made a sandcastle with a moat, a flag and a CAR PARK.'),
    kid('I buried my dad’s feet at the beach. He’s got new ones made of sand.'),
    teen('Went to the beach. Sat there fully dressed. It was a statement.'),
  ],
  flashFlood: [
    grown('There’s water coming down the dry riverbed. We’ve moved the car, the bins and next door’s gnome.'),
    grown('They say the river’s on its way. Half of {street} has gone up the hill with chairs, to watch.'),
    kid('There’s going to be a river where there isn’t one! I’ve got my wellies on already.'),
  ],
  battle: [
    grown('A noisy night. We sat under the stairs and played I-spy. It was mostly “stairs”. All fine.'),
    grown('Sat out the battle at home with the neighbours and a big pot of tea. Everyone’s all right.'),
  ],
  spring: [
    grown('Nothing happened on {street} this month. Perfect.'),
    grown('There’s a daffodil on {street}. We’ve all been out to look at it.'),
    grown('Spring clean. I’ve found the thing I bought the other thing to replace.'),
    grown('Put my big coat away. It rained within the hour.'),
    grown('There’s a robin nesting in next door’s gutter. We’re all pretending not to look.'),
    grown('Washed the windows. There’s a whole street out there.'),
    kid('I planted a seed. I’ve checked it nine times today.'),
    kid('There are ducklings! There are SEVEN! I’ve named them all Gary.'),
    kid('I found a worm on {street} and moved it somewhere nicer.'),
    teen('Revised in the garden. Mostly I revised the garden.'),
  ],
  summer: [
    grown('Sat outside until ten. {street} smelled of cut grass and somebody’s barbecue.'),
    grown('I’ve grown a tomato. Just the one. I’m not ready to eat him.'),
    grown('Quiet month. I’ve been learning the ukulele. The neighbours know.'),
    grown('Cut the grass. Next door cut theirs. It’s a sort of conversation.'),
    grown('Every front door on {street} was open today. I counted four different radios.'),
    grown('Went for an ice cream. Saw the queue. Joined the queue. No regrets.'),
    kid('We had a water fight on {street}. I won, because I had the hose.'),
    kid('I learned to ride my bike on {street}! I haven’t learned to stop.'),
    kid('I stayed out until the street lamps came on. ALL of them.'),
    teen('Did absolutely nothing all month, and I was brilliant at it.'),
  ],
  autumn: [
    grown('Swept the leaves on {street}. The wind put them back, only neater.'),
    grown('Found last winter’s coat. There’s a biscuit in the pocket. Still good.'),
    grown('The clocks have changed and I’ve changed all of them but the oven.'),
    grown('Somebody on {street} has left a box of free apples on the wall. I’ve had nine.'),
    grown('Made soup out of everything left in the garden. It was mostly marrow.'),
    grown('Bought new boots for the puddles. Went and found a puddle.'),
    kid('I found the best conker on {street}. I’m not telling you where I keep it.'),
    kid('I jumped in all the leaves on {street}. There was a puddle under one.'),
    kid('I’ve collected forty-one leaves. This one is the best one.'),
    teen('New school shoes. I look like a solicitor from the ankles down.'),
  ],
  winter: [
    grown('Dark by teatime. Lit the lamps on {street}, or somebody did. Very cosy.'),
    grown('Finished a jigsaw. There’s a piece missing. I know who sat on it.'),
    grown('A quiet month. I’ve worn the same jumper for most of it, and it has stopped asking.'),
    grown('Frost on {street}. Everybody’s out scraping and saying “fresh, isn’t it”.'),
    grown('Found my gloves. Both of them. I’ve told everyone.'),
    grown('Bought a new calendar. It has tractors on.'),
    kid('I can see my breath! I’m a dragon.'),
    kid('I made paper snowflakes for all the windows, and next door’s windows.'),
    kid('I’m a sheep in the play. I’ve got one line. It’s “baa”.'),
    teen('Dark when I got up, dark when I got in. Very dramatic of it.'),
  ],
  /** A quiet month in the desert, and on the islands: no daffodils, no frost, no leaves to sweep. */
  desert: [
    grown('Hung the washing out. The first sock was dry before I’d got to the second.'),
    grown('Found a patch of shade on {street}. I’m not telling anyone where.'),
    grown('There’s a cactus outside that looks just like my uncle. I’ve started nodding to it.'),
    grown('Swept the sand out of the front door. The wind’s bringing it round to the back.'),
    grown('It clouded over for ten minutes. The whole of {street} came out to look.'),
    grown('Cool this morning. I had the good blanket on for nearly a quarter of an hour.'),
    grown('So many stars over {street} tonight. I’ve named one after the kettle.'),
    grown('Quiet month. A tumbleweed came past. We didn’t speak.'),
    kid('I saw a lizard on {street} and it saw me and we both ran away.'),
    kid('I fried an egg on the pavement! It had a bit of pavement in it.'),
    kid('I gave the cactus a hat. I was very careful.'),
    teen('Nothing to do here. Watched the mesa go orange. Fine, that was quite good.'),
  ],
  island: [
    grown('Windows open, fan on, feet up. That’s me until about Thursday.'),
    grown('It rained for exactly as long as it took to get the washing in. Then it stopped.'),
    grown('A coconut came down on {street}. Everyone’s fine. The bin’s a different shape.'),
    grown('Somebody on {street} has a parrot. It knows my name, and what I said about the fence.'),
    grown('Wore shoes today, for a change. I didn’t care for it.'),
    grown('The tide brought in a very good stick. I’ve kept it.'),
    grown('You can smell the sea from {street}. And next door’s barbecue. Mostly the barbecue.'),
    grown('A quiet month. I’ve been watching a crab. I think the crab’s been watching me.'),
    kid('I found a crab and it walks like me when I need the toilet.'),
    kid('I know the names of all the islands. I named most of them.'),
    kid('I’m learning to swim. I can do the legs. Dad does the rest.'),
    teen('Sunset again. Everybody on {street} took the same picture.'),
  ],
  /** What was on their mind (`MIND`), kept as it was said. */
  thought: ['{said}'],
  movedAway: [
    'We’ve moved away from {street}. The neighbours waved until the van was round the corner. So did we.',
    'Goodbye, {street}. We’re off to live by the sea. I’ve labelled the boxes properly this time.',
    'Last day on {street}. My cousin has a spare room and a very big table. We’ll be all right.',
  ],
  postcard: [
    'A postcard: “It’s lovely here. The bins come on Thursdays. We talk about {street} all the time.”',
    'A postcard, with a donkey on it: “All well! The sofa fits. Say hello to {street} from us.”',
  ],
  cameBack: [
    'We’re back on {street}! The curtains still fit.',
    'Moved back in to {street}. Everything’s where we left it, including next door’s cat.',
  ],
};

/** The facts each kind's lines may use: anything else would print a hole (tests/people.test.ts). */
export const DIARY_FACTS: Partial<Record<DiaryKind, readonly string[]>> = {
  birthday: ['street', 'age'],
  job: ['street', 'place', 'a'],
  jobBack: ['street', 'place'],
  /** (Where it was, for when they are asked back.) */
  laidOff: ['street', 'place', 'at'],
  promoted: ['street', 'place'],
  workShut: ['street', 'place'],
  workFire: ['street', 'place'],
  powerCut: ['street', 'hours'],
  waterOut: ['street', 'hours'],
  fireNear: ['street', 'place'],
  newShop: ['street', 'place', 'a'],
  newWork: ['street', 'place', 'a'],
  newPark: ['street', 'place', 'a'],
  newSchool: ['street', 'place', 'a'],
  newService: ['street', 'place', 'a'],
  newSight: ['street', 'place'],
  milestone: ['street', 'people'],
  matchWon: ['street', 'them', 'score'],
  matchLost: ['street', 'them', 'score'],
  matchDrawn: ['street', 'them', 'score'],
  finalLost: ['street', 'them', 'score'],
  notBottom: ['street', 'them', 'score'],
  title: ['street', 'title'],
  thought: ['said'],
};

/**
 * Game months before a kind may be written again (one everybody would write about: snow, a fire engine), so
 * that a diary is not a log. None: as often as it happens.
 */
export const DIARY_REST: Partial<Record<DiaryKind, number>> = {
  fire: 2,
  fireNear: 8,
  powerCut: 3,
  waterOut: 4,
  rubbish: 10,
  flood: 5,
  homeWorks: 4,
  promoted: 6,
  newShop: 7,
  newWork: 12,
  newHomes: 14,
  newPark: 5,
  newSchool: 8,
  newService: 8,
  newSight: 5,
  snow: 9,
  heat: 9,
  storm: 11,
  match: 13,
  matchWon: 5,
  matchLost: 9,
  matchDrawn: 9,
  launch: 12,
  beachDay: 9,
  festivalOff: 6,
  flashFlood: 14,
  battle: 3,
  // (Nobody is laid off within five months of the last time, and each has to be told: they get the job back after.)
  laidOff: 4,
  workFire: 5,
};

/** People that can be followed at once, and entries kept for each (the oldest go first). */
export const FOLLOW = { most: 6, entries: 60 };
