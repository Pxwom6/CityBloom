/**
 * The small print of the town newspaper (City Life, feature 2): letters, small ads, corrections, what people
 * said, the picture's caption and the weather box. The rules are `paper.ts`'s. A letter that complains or
 * praises is only printed when somebody in the city really feels so: its `about` is matched with the mood
 * factors of the home it is signed from (`src/sim/systems/happiness.ts`).
 */
import type { Season, WeatherKind } from './climate';

export interface LetterTemplate {
  /** The mood factor it is about (its label), or null for one that is about nothing. */
  about: RegExp | null;
  /** Of one about nothing at home: the month's news it takes for granted (`lifeTags` in `paperLife.ts`). */
  after?: 'won' | 'lost' | 'trophy' | 'festival' | 'ferry' | 'flash';
  /** Written by a child (their age is printed after their name), or by whoever runs a business. */
  by?: 'child' | 'trade';
  text: string;
}

export const LETTERS: readonly LetterTemplate[] = [
  { about: /no power|power short/i, text: 'I am writing this by candlelight, which is why it slopes.' },
  { about: /no power|power short/i, text: 'My fridge is now a cupboard. Please advise.' },
  {
    about: /no power|power short/i,
    text: 'The lights went out during my speech to the family. When they came back on, so had the television, and I had nobody left.',
  },
  {
    about: /^no water|water short/i,
    text: 'The tap coughed at me this morning and has said nothing since. We are not on speaking terms.',
  },
  {
    about: /^no water|water short/i,
    text: 'I have been washing up in lemonade. The plates have never been happier, but I would like the water back.',
  },
  {
    about: /sewage/i,
    text: 'I wish to complain about the drains. I would have come in person, but you will thank me for not.',
  },
  { about: /polluted tap/i, text: 'Our tap water now has a taste, a colour and, I believe, a plan.' },
  {
    about: /garbage/i,
    text: 'The bins on {street} have been full for so long that we have named one. Morning, Brenda.',
  },
  { about: /garbage/i, text: 'A gull has moved in with my rubbish. They seem very happy. I am not.' },
  {
    about: /flooded/i,
    text: 'I have an indoor pool. I did not want an indoor pool. If anybody does, I have one.',
  },
  {
    about: /no fire station/i,
    text: 'If my house catches fire, am I to walk it to the fire station? It is a long way, and it is a semi.',
  },
  {
    about: /no fire station/i,
    text: 'There is no fire station near us. I have a bucket and a neighbour. The neighbour is not keen.',
  },
  {
    about: /^fire station nearby/i,
    text: 'We live so near the fire station that when the bell goes I am dressed before they are.',
  },
  {
    about: /^fire station nearby/i,
    text: 'I should like to say a word for the fire station round the corner. I have never needed it, and I think of it often.',
  },
  {
    about: /no police/i,
    text: 'Somebody has taken my gnome. He was called Derek, and he was fishing. Could we have a police station?',
  },
  {
    about: /no police|crime/i,
    text: 'I now lock the door, the gate and the biscuit tin. It takes me until lunch to have breakfast.',
  },
  {
    about: /^crime/i,
    text: 'To the person who took my bicycle: it pulls to the left. I did not want you to find out on the big hill.',
  },
  {
    about: /^police nearby/i,
    text: 'The police station round the corner is a great comfort, and so is its vending machine.',
  },
  {
    about: /^police nearby/i,
    text: 'A constable said good morning to me on {street}, and I confessed to three things. Very impressive work.',
  },
  {
    about: /no health/i,
    text: 'The nearest doctor is so far away that I am usually better by the time I get there.',
  },
  {
    about: /sick residents/i,
    text: 'Everybody on {street} has a cold. We gave it to each other all at once, to save time.',
  },
  {
    about: /^health care nearby/i,
    text: 'The doctor told me to put my feet up. My family has asked for that in writing. Would the paper do?',
  },
  {
    about: /^primary|no primary|no school/i,
    text: 'There is no school place for my daughter. She is being very brave about it. I am the one who is home with her.',
  },
  {
    about: /^high school is|^university is|no (high school|university)/i,
    text: 'My son would like to go on with his studies, and we would like him to. It would free up the sofa.',
  },
  {
    about: /^school nearby/i,
    by: 'child',
    text: 'The school is good, but the bell is too near the beginning of the day.',
  },
  {
    about: /^school nearby/i,
    text: 'The children love their school. Please never let it close, including at weekends.',
  },
  {
    about: /without jobs/i,
    text: 'I am looking for work. I can start on Monday, or today, or, if it helps, last week.',
  },
  {
    about: /everyone has a job/i,
    text: 'Everybody in our house has a job now, which is wonderful, but who is letting the cat in?',
  },
  {
    about: /everyone has a job/i,
    text: 'There are four of us in this house, we all have jobs, and I still do not know whose turn it is with the bins.',
  },
  {
    about: /everyone has a job/i,
    text: 'We are all in work, and have to make an appointment to have an argument.',
  },
  {
    about: /long commute/i,
    text: 'I spend so long in the car on the way to work that I have put up curtains.',
  },
  {
    about: /long commute/i,
    text: 'The traffic was so slow this morning that I was overtaken by a pram, and then by the same pram coming back.',
  },
  {
    about: /short commute/i,
    text: 'I live so close to my work that I arrive still holding the toast.',
  },
  {
    about: /short commute/i,
    text: 'My journey to work is now so short that I have started doing it twice.',
  },
  {
    about: /short commute/i,
    text: 'It takes me two minutes to walk to work, and eleven to say good morning to everybody on {street}.',
  },
  {
    about: /short commute/i,
    text: 'I could see my own kettle from my desk. I have now asked to be moved, as it was upsetting us both.',
  },
  {
    about: /few shops/i,
    text: 'I walked to the shops for milk. By the time I was home it was a different sort of milk.',
  },
  {
    about: /^shops nearby/i,
    text: 'I went to the shop on {street} for one egg. They sold me one egg. I have lived in cities where this could not be done.',
  },
  {
    about: /^shops nearby/i,
    text: 'The shop is now so close that we have stopped writing lists, and simply lean out and shout.',
  },
  {
    about: /park nearby/i,
    text: 'I sat in the park for a whole hour and nobody asked me to do anything. I shall be back.',
  },
  {
    about: /park nearby/i,
    text: 'The ducks in our park eat better than I do. I am not complaining. I have simply started going at the same time.',
  },
  {
    about: /festival nearby/i,
    text: 'There was a band outside my window, so I shut the window. There was then a band outside the other window.',
  },
  {
    about: /festival nearby/i,
    text: 'I went out to look at the stalls for five minutes. I have come home with a lamp, a cheese and a hat like a fish.',
  },
  {
    about: /festival nearby/i,
    by: 'child',
    text: 'I had candyfloss and then I had another candyfloss and then I had a lie down.',
  },
  {
    about: /talking about the festival/i,
    text: 'Could anybody who was at the festival please tell me how I came home with a tambourine?',
  },
  {
    about: /talking about the festival/i,
    text: 'I have had the same tune in my head since the festival. I only know one line of it, and so, now, does everyone at work.',
  },
  {
    about: /beach nearby/i,
    text: 'I live so close to the beach that my carpet is now mostly beach.',
  },
  {
    about: /beach nearby/i,
    text: 'I went down to the sand for a bit of peace. So did everybody. It was very peaceful, in rows.',
  },
  {
    about: /beach nearby/i,
    by: 'child',
    text: 'I dug a hole on the beach and my dad fell in it. It was a really good hole.',
  },
  {
    about: /park nearby/i,
    text: 'Somebody has left a kite in the tree in our park. It has been there so long that the tree has started to look proud of it.',
  },
  {
    about: /park nearby/i,
    text: 'I go to the park to be alone with my thoughts. So does Norman. We have agreed on a bench each.',
  },
  {
    about: /polluted air/i,
    text: 'My washing goes out white and comes in with a map on it of where the wind has been.',
  },
  {
    about: /^noise/i,
    text: 'I do not mind the noise. I SAID I DO NOT MIND THE NOISE.',
  },
  {
    about: /feels safe/i,
    text: 'We have a shelter near us now, and I must say the chairs are better than ours.',
  },
  { about: /tired of war/i, text: 'Could the war be kept to weekdays?' },
  {
    about: /tired of war/i,
    text: 'I have knitted something for the other side. I do not know anybody there, so it is a medium.',
  },
  {
    about: /ashamed/i,
    text: 'I should like us to write to them and say that we are sorry. I have a stamp.',
  },
  {
    about: /taxes are high/i,
    text: 'My tax bill came in a very nice envelope, which I also appear to have paid for.',
  },
  { about: /taxes are high/i, text: 'I have now read my tax bill twice, and the ending is still sad.' },
  {
    about: /taxes are low/i,
    text: 'My taxes were so low that I rang up to check. They asked me not to draw attention to it. Sorry.',
  },
  {
    about: /highway/i,
    text: 'We can see the highway from our house, but there is no road to it. We have tried waving.',
  },
  {
    about: /plenty of customers/i,
    by: 'trade',
    text: 'We thank our customers for a very good month, and ask two of them to come back for their umbrellas.',
  },
  {
    about: /plenty of customers/i,
    by: 'trade',
    text: 'It has been so busy in here that we sold the counter. If it was you, we would like it back.',
  },
  {
    about: /too few customers/i,
    by: 'trade',
    text: 'The shop is open. We mention it because nobody seems to have noticed.',
  },
  {
    about: /not enough workers/i,
    by: 'trade',
    text: 'We are looking for staff. No experience needed: we shall all be finding out together.',
  },
  {
    about: /fully staffed/i,
    by: 'trade',
    text: 'Every post here is filled, and the rota finally works. Please could nobody have a baby until June.',
  },
  // About the month's news.
  {
    about: null,
    after: 'won',
    text: 'I shouted so much at the match that I have had to write this down. Could somebody read it to my wife?',
  },
  {
    about: null,
    after: 'won',
    text: 'Will the gentleman I hugged when the goal went in please get in touch? You have my glasses.',
  },
  {
    about: null,
    after: 'lost',
    text: 'I was told that following a team would give me something to do at the weekend. It has given me something to do until Wednesday.',
  },
  {
    about: null,
    after: 'lost',
    text: 'I am not one to blame the referee, and I have written him four pages to say so.',
  },
  {
    about: null,
    after: 'trophy',
    text: 'I have touched the cup. I will not be washing this hand, and I am sorry to everybody at the bakery.',
  },
  {
    about: null,
    after: 'festival',
    text: 'My husband said that he would just look in at the celebrations. He came home at four, in a feather hat, and will not discuss it.',
  },
  {
    about: null,
    after: 'ferry',
    text: 'I get seasick, and so does my friend, but we have both agreed to keep going until the other one says so.',
  },
  {
    about: null,
    after: 'flash',
    text: 'I parked in the riverbed because the sign said that it was dry. I should like a word with the sign.',
  },
  // About nothing at all.
  { about: null, text: 'I agree with last month’s letter, whatever it was.' },
  { about: null, text: 'To whoever waved at me on {street}: I was waving at somebody else. But thank you.' },
  { about: null, text: 'I did not receive your last issue, and so have no complaints about it.' },
  {
    about: null,
    text: 'I wish to report a smell of baking near {street}. Please do not do anything about it.',
  },
  {
    about: null,
    text: 'My neighbour says that he is going to write to you about my hedge. He is wrong about the hedge.',
  },
  {
    about: null,
    text: 'I have found a glove on {street}. It is a left one. I am a patient person, and will wait for the right.',
  },
  {
    about: null,
    text: 'Could whoever is learning the trumpet in {hood} please learn another tune, or the end of this one?',
  },
  {
    about: null,
    text: 'I have counted the lamp posts on {street}, and would be glad to hear from anyone else who has.',
  },
  { about: null, text: 'Why does nobody ever write in with good news? I, for one, am quite well.' },
  {
    about: null,
    text: 'My grandmother says the paper was better before. There was no paper before. She stands by it.',
  },
  {
    about: null,
    text: 'I have lived here since it was a field. I would not go back, but I do sometimes miss the cow.',
  },
  {
    about: null,
    text: 'Is it too late to enter last month’s competition? If there wasn’t one, may I suggest one, and enter it?',
  },
  {
    about: null,
    text: 'I am told the mayor looks down on us from a great height. Would the mayor please look at my gutter while up there?',
  },
  { about: null, text: 'I do not have anything to say. I just like seeing my name in the paper.' },
  {
    about: null,
    text: 'I have been learning to juggle. Would whoever lives below us please accept this apology.',
  },
  {
    about: null,
    text: 'I sent you a letter last month that began “I am never writing to you again”. Please could I have it back?',
  },
  {
    about: null,
    text: 'I lent my neighbour a cup of sugar when we both moved in. I do not want it back. I should just like it mentioned.',
  },
  {
    about: null,
    text: 'We have a pigeon on {street} that walks everywhere. Is it all right? It seems all right.',
  },
  {
    about: null,
    text: 'Your crossword was too hard. My wife tells me that it was a plan of the car park.',
  },
  {
    about: null,
    text: 'Last night I dreamed that I was the mayor. I woke up tired, and had moved the wardrobe.',
  },
  {
    about: null,
    text: 'I have written a poem about {town}. It is forty verses long, and I will be outside your office on Tuesday.',
  },
  {
    about: null,
    text: 'Is there a word for when you wave at a car and it is the wrong car? I need it quite often.',
  },
  {
    about: null,
    text: 'My husband has finished the shelf. I am writing in because he would like somebody to know.',
  },
  {
    about: null,
    by: 'child',
    text: 'When I am the mayor every road will go to my house, and then I will move.',
  },
  {
    about: null,
    by: 'child',
    text: 'Please can the paper have a page for colouring in. I have done this one.',
  },
  {
    about: null,
    by: 'child',
    text: 'I have drawn a map of {town}. My dad says it is better than the real one. It has more dragons.',
  },
  {
    about: null,
    by: 'child',
    text: 'What does the mayor have for tea? I think it is chips. If it is not chips, why be the mayor?',
  },
  {
    about: null,
    by: 'child',
    text: 'I have lost a tooth. If you find it on {street} it is mine and I get the money.',
  },
  {
    about: null,
    by: 'child',
    text: 'I counted all the cars from my window and there were a hundred and then I had to have a bath.',
  },
  {
    about: null,
    by: 'child',
    text: 'Please print this so that my brother can see I am famous. He said I would not be until I was ten.',
  },
];

/**
 * A small ad: printed only in its season, its weather, its land, or a month with a match or a festival in it
 * (`lifeTags` in `paperLife.ts`), when it has one.
 */
export interface AdTemplate {
  text: string;
  when?: Season | 'wet' | 'beach' | 'match' | 'festival' | 'arid' | 'tropical';
}

const ad = (text: string, when?: AdTemplate['when']): AdTemplate => (when ? { text, when } : { text });

export const ADS: readonly AdTemplate[] = [
  ad('For sale: umbrella. Used once, inside out.'),
  ad('Lost: grey cat. Answers to nobody.'),
  ad('Found: grey cat. Will not say whose.'),
  ad('Piano lessons. Also, earplugs.'),
  ad('Jigsaw, 999 pieces.'),
  ad('Wanted: somebody tall, for a shelf.'),
  ad('Sofa. Seats three, or one teenager.'),
  ad('Room to let on {street}. Quiet. Owner is not.'),
  ad('Treadmill, as new. Very, very as new.'),
  ad('Boomerang. No returns.'),
  ad('Bagpipes. Sold by order of the street.'),
  ad('Odd socks matched while you wait. Bring a book.'),
  ad('Gnome seeks garden. Own rod.'),
  ad('Choir seeks a bass. Has eleven sopranos and a headache.'),
  ad('Chess partner wanted. Must be slightly worse than me.'),
  ad('Bicycle. Turns left.'),
  ad('Would whoever borrowed my mower please come back and do the lawn.'),
  ad('Keys found on {street}. Have tried every door. Sorry.'),
  ad('Compass for sale. You will have to find me.'),
  ad('Lost: my place in a good book. Reward.'),
  ad('Tent. Sleeps four who like each other.'),
  ad('Wanted: the other glove.'),
  ad('Antique chair. Do not sit on it. That is how it became cheaper.'),
  ad('Parrot, free. Knows too much.'),
  ad('Small boat. Small hole. Small price.'),
  ad('Gardener. Will speak to your plants. Firmly.'),
  ad('Alarm clock, free to anybody who can stop it.'),
  ad('Map of {town}. Correct when printed.'),
  ad('Reading glasses found. If you can read this, they are not yours.'),
  ad('Babysitter. Ages two to nine, or husbands.'),
  ad('Dance class. Two left feet welcome. Bring a right one if you have it.'),
  ad('Shed for sale. Buyer takes what is in it. We don’t know either.'),
  ad('Quiz team needs somebody good at capitals. ANYONE.'),
  ad('Local history group meets monthly. Nothing has happened yet.'),
  ad('Swap: one trumpet, for anything else.'),
  ad('Tortoise lost in {hood}. Cannot have got far.'),
  ad('Accordion, to a home a long way away.'),
  ad('Yoga in {hood}. Bring a mat, and somebody to help you up.'),
  ad('Painting of {town}. The artist had not seen it.'),
  ad('Wanted: quiet hobby for a loud boy.'),
  ad('Free to good home: a second helping. We made too much.'),
  ad('Removals. No job too heavy. Some too early.'),
  ad('Clock. Right twice a day, and very pleased with itself.'),
  ad('Learn to juggle. Bring three of something you do not need.'),
  ad('Ladder wanted, to get my other ladder down.'),
  ad('Drum kit. Please come soon. — The Neighbours'),
  ad('Cake stall, Saturday. Come early. We have tried them, and will be starting.'),
  ad('Encyclopedias, A to R. After that you are on your own.'),
  ad('Dog walker. Fast, slow, or wherever the dog says.'),
  ad('Evening class: how to say no. Everybody has to come.'),
  ad('Kite. Last seen over {hood}.'),
  ad('Wellington boot. Would suit pirate.'),
  ad('Bread oven, and all the bread you can carry. Please.'),
  ad('Bath, taps, plug. Rubber duck by separate arrangement.'),
  ad('To the person who left a pie on my step: another, please.'),
  ad('Knots tied. Knots untied: ask for our other branch.'),
  ad('Mystery box. We have forgotten.'),
  ad('Singing lessons for shy people. Take a leaflet and hum.'),
  ad('Grandfather clock. Grandfather not included, though he comes round.'),
  ad('Nearly new trousers. Bought for who I was going to be.'),
  ad('Trampoline. Low ceiling forces sale.'),
  ad('Wanted: anyone who remembers what I came in here for.'),
  ad('Stilts. Reason for sale: heights.'),
  ad('Unicycle, or half a bicycle, depending who you ask.'),
  ad('Rocking chair. Slightly over-excited.'),
  ad('Wardrobe. We have looked, and it is just a wardrobe.'),
  ad('Lighthouse keeper seeks work. Will bring own light.'),
  ad('Spare room, spare bed, spare uncle.'),
  ad('Snow shovel to lend. Please. Borrow it. Start with my path.', 'winter'),
  ad('Sledge. One careful owner, one other owner.', 'winter'),
  ad('Hot chocolate on {street}. Follow the steam.', 'winter'),
  ad('Scarf, eleven feet long. I could not find the end.', 'winter'),
  ad('Seedlings, free. We planted too many tomatoes. We always do.', 'spring'),
  ad('Lawnmower for hire. Not before nine, by request of everybody.', 'spring'),
  ad('Nest box to let. One room, own hole.', 'spring'),
  ad('Paddling pool. Fits two adults or one dog.', 'summer'),
  ad('Deckchair. Four hundred positions, none of them right.', 'summer'),
  ad('Courgettes. Take them. We will not ask your name.', 'summer'),
  ad('Leaves, free. Bring a bag. Bring several.', 'autumn'),
  ad('Pumpkin, enormous. Buyer must take the shed door off.', 'autumn'),
  ad('Conker, undefeated. Offers.', 'autumn'),
  ad('Bucket and spade. Not to be separated.', 'beach'),
  ad('Windbreak. Broken by wind.', 'beach'),
  ad('Lost at the match: my voice. If found, please speak quietly to it.', 'match'),
  ad('Rattle, scarf, thermos. Owner taking up chess.', 'match'),
  ad('Found after the festival: one trombone player.', 'festival'),
  ad('Bunting, a mile of it. Tangled.', 'festival'),
  ad('Cactus. Sold as seen, from a distance.', 'arid'),
  ad('Wanted: ice. Must still be ice when it gets here.', 'arid'),
  ad('Umbrella to let by the hour, for the shade.', 'arid'),
  ad('Coconuts. Also, a man who can open coconuts. Also, plasters.', 'tropical'),
  ad('Hammock. Two trees not included.', 'tropical'),
  ad('Woolly hat, unworn. No idea why.', 'tropical'),
  ad('Umbrella repairs. Busy at present.', 'wet'),
  ad('Plans for an ark. Hardly used.', 'wet'),
];

/** Now and then: what the last issue got wrong (`last` is its real headline). */
export const CORRECTIONS: readonly string[] = [
  'Last month’s headline was “{last}”. It still is.',
  'Page two was missing from our last issue. There is no page two.',
  'Last month we promised a prize. We have eaten it.',
  'Our last issue spelled “accommodation” correctly. This was an accident.',
  'We said the meeting was at seven. It was at eight, and is now over.',
  'Last month’s crossword did not appear. It never has. We hope that clears it up.',
  'We called {street} “leafy”. We have been back, and it is “lamp-posty”.',
  'The horoscopes were printed in the wrong order. Please swap with the person on your left.',
  'An advertisement for a cat should have said “lost”, not “for sale”. The cat has asked us to point this out.',
  'Last month’s correction was correct.',
  'The scone recipe should have said “oven”, not “over”. We are sorry about the ceiling.',
  'Readers were asked to turn to page nine. Those who are still turning may stop.',
  'We called the mayor “busy”. This should have read “dizzy”. The mayor has since come down.',
  'A sentence in our last issue had no end. We are still looking for it, and',
  'The photograph on page one was not upside down. The reader was.',
  'We gave the time of high tide. {town} would like to know what for.',
  'Our gardening column told readers to “water the cat”. We meant the mat. We are not sure that is right either.',
  'Last month we thanked everybody. We have since remembered one person, and take it back.',
  'We reported that a dog was “the size of a horse”. It has been measured, and it is a horse.',
  'The knitting pattern was for a jumper with one arm. Two readers have since met, and are very happy.',
];

/** What a resident said of the story that leads, by how it is felt. Signed by somebody who lives here. */
export const QUOTES: Readonly<Record<'any' | 'good' | 'bad', readonly string[]>> = {
  any: [
    '“I saw the whole thing,” said {name} of {address}. “I was facing the other way, but I saw it.”',
    '{name} of {address} had no comment, and went on not having it for some time.',
    '“I told them,” said {name} of {address}, who had told them.',
    'Asked for a view, {name} of {address} pointed at one.',
    '“Is this going in the paper?” asked {name} of {address}. It is.',
    '“I’d have said the same,” said {name} of {address}, who had not been listening.',
    '{name} of {address} asked us to say hello to {name}, of {address}.',
    '“You should have been here yesterday,” said {name} of {address}. We were. It was the same.',
    '“No,” said {name} of {address}, before we had asked anything.',
    '{name} of {address} said a great deal about it, most of it while walking away.',
    '“I’m not one to talk,” said {name} of {address}, and then it was half past four.',
    '{name} of {address} came to the door holding a spoon, and preferred not to discuss either thing.',
  ],
  good: [
    '“About time,” said {name} of {address}, smiling, a thing that several people saw.',
    '“I cried,” said {name} of {address}. “I also cry at adverts.”',
    '“I would have baked something,” said {name} of {address}. “I still might.”',
    '“It’s what this place needed,” said {name} of {address}. “That, and a bench.”',
    '“I’ve told my sister,” said {name} of {address}. “She went very quiet.”',
    '{name} of {address} is thrilled, and has asked not to be made to jump up and down.',
    '“I’ve told the cat,” said {name} of {address}. “It’s the first thing we’ve agreed on.”',
    '“I shall tell my grandchildren,” said {name} of {address}, who has some way to go first.',
  ],
  bad: [
    '“We’ll manage,” said {name} of {address}, managing.',
    '“I have written to the mayor,” said {name} of {address}. “I used capitals.”',
    '{name} of {address} has put the kettle on for anybody who needs it. Nobody has to say anything.',
    '“It could be worse,” said {name} of {address}. “I’d rather nobody told me how.”',
    '“Bring a chair,” said {name} of {address}. “Everybody’s round here anyway.”',
    '{name} of {address} was seen lending out a third umbrella, a torch and a son.',
    '“One thing at a time,” said {name} of {address}, holding five.',
    '“We’ve had worse,” said {name} of {address}. “I can’t think when, but don’t help me.”',
  ],
};

/** Under the picture: where it was taken, and how. */
export const CAPTIONS: Readonly<Record<'day' | 'night', readonly string[]>> = {
  day: [
    '{place}. Not to scale.',
    '{place}, holding still for us.',
    '{place}, from as high as our photographer will go.',
    '{place}. Nobody said cheese.',
    '{place}, as our photographer left it.',
    '{place}. If you are in this picture, wave.',
    '{place}, on its good side.',
    '{place}, seen from a borrowed ladder.',
    '{place}. You had to be there, and if you were, you may be in it.',
  ],
  night: [
    '{place}, after dark. Our photographer’s mother has been told.',
    '{place} by night. The flash was not needed.',
    '{place}, past everybody’s bedtime.',
  ],
};

/** The weather box: the month as it was, by the weather there was most of. */
export const SKIES: Readonly<Record<WeatherKind, readonly string[]>> = {
  clear: [
    'Blue, with nothing to add.',
    'Mostly clear. Suspicious.',
    'Fine. Everybody has said so.',
    'Sunny spells, spelled correctly.',
  ],
  cloudy: [
    'Cloud. Some of it quite good.',
    'Grey, in several shades.',
    'Overcast, but not about anything.',
    'One long cloud, going somewhere else.',
  ],
  rain: ['Wet, then wetter.', 'Rain on and off, but mainly on.', 'Drizzle with ideas.', 'Nice, for ducks.'],
  storm: ['Loud.', 'Flashes, bangs, hats.', 'The sky moved its furniture.'],
  snow: ['White, and in the way.', 'Snow. Walk like a penguin.', 'Crisp, deep and up the trouser leg.'],
  fog: ['We could not see.', 'Fog. We think.', 'Soft edges all round.'],
  heat: ['Hot. Very.', 'Too hot for soup.', 'Like standing near a bus.'],
};

/** What is said of next month, by how its usual weather differs from this month's. */
export const OUTLOOK: Readonly<
  Record<'warmer' | 'same' | 'colder' | 'cooler' | 'nuclear', readonly string[]>
> = {
  warmer: [
    'Next month: warmer.',
    'Next month: one jumper fewer.',
    'Next month: milder. Coats may be left open.',
    'Next month: warm enough to complain about.',
  ],
  same: [
    'Next month: more of this.',
    'Next month: much the same, on a different page.',
    'Next month: see above.',
    'Next month: no change, and none given.',
  ],
  colder: [
    'Next month: colder.',
    'Next month: find the other glove.',
    'Next month: bring the plants in.',
    'Next month: like this, but in a scarf.',
  ],
  cooler: [
    'Next month: not quite so warm.',
    'Next month: cooler, but no need to tell your coat.',
    'Next month: a shade cooler, and more shade.',
  ],
  nuclear: ['Next month: cold. Look in on each other.'],
};

/** Every text here, for whoever wants to know what the paper could have said (`src/client/paperCheck.ts`). */
export const paperTexts = (): string[] => [
  ...LETTERS.map((l) => l.text),
  ...ADS.map((a) => a.text),
  ...CORRECTIONS,
  ...Object.values(QUOTES).flat(),
  ...Object.values(CAPTIONS).flat(),
  ...Object.values(SKIES).flat(),
  ...Object.values(OUTLOOK).flat(),
];
