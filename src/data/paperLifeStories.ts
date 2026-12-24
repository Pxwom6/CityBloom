/**
 * The town newspaper's stories of what City Life brought (feature 2, at the join-up): festivals, match days,
 * the ferry, the beach, the two new lands and the mayor's stickers. The rules are `paper.ts`'s and the facts
 * `paperStories.ts`'s; `src/client/paperLife.ts` finds the news. Festivals and matches come round every year,
 * so there are more words for them than for most.
 *
 * Each entry: the kind, the tags it wants (`!tag`: without it), and then headlines with their stories.
 */
import type { StoryKind } from './paper';

type Told = [kind: StoryKind, when: string, ...words: [headline: string, body: string, after?: string][]];

export const LIFE_STORIES: readonly Told[] = [
  // ——— Festivals, each by its name, once it is over ———
  [
    'festival',
    'newyear',
    [
      'Happy New Year, says sky',
      'It said so for some time, in red, green and gold. {visitors} visitors came to look up, and the {paper} would like its neck back.',
    ],
    [
      'Year starts with a bang, then several more',
      'The rockets went up over {hood} and everybody said “ooh”. One man on {street} said “aah”, and has been asked to learn the words.',
    ],
    [
      'New year arrives on time',
      '{town} counted down from ten, and got there together at the second try. The old year has been thanked, and shown to the gate.',
    ],
    [
      'Resolutions made; two kept',
      '{visitors} visitors helped to see the year in. By the last rocket {town} had promised to take up running. By breakfast it had taken up sitting.',
    ],
  ],
  [
    'festival',
    'blossom',
    [
      'Petals in the tea, and nobody minds',
      '{town} spent Blossom Day on a rug. {visitors} visitors joined it, nearly all of them with the same potato salad.',
    ],
    [
      'Tree looked at',
      'It was Blossom Day, so then another one was. By four o’clock {town} had looked at all of them and agreed on a favourite, which has been told.',
    ],
    [
      'Wasp comes to picnic',
      'It was Blossom Day, and the wasp had been expected. {visitors} visitors came as well, and took less of the jam.',
    ],
    [
      'Rug shortage in {hood}',
      'On Blossom Day every rug there was out on the grass. They are all home again now, and some of the grass has gone with them.',
    ],
  ],
  [
    'festival',
    'midsummer',
    [
      'Band plays all four songs',
      'It then played them again, as {visitors} visitors had come to the street fair and nobody wanted to go home. The third one is now stuck in {hood}.',
    ],
    [
      'One coconut falls',
      'The man at the stall says that they are not glued on, and that he would rather not be asked again. {visitors} visitors came to the street fair, and all of them asked.',
    ],
    [
      'Fair puts stalls where the cars go',
      'The cars went where the stalls weren’t. {town} liked it better that way round, but would need {street} back by Monday, please.',
    ],
    [
      'Face painting gets out of hand',
      '{town} went home from the street fair as eleven tigers, four butterflies and one very small bank manager. Some of it has not come off.',
    ],
  ],
  [
    'festival',
    'harvest',
    [
      'Largest marrow wins, says nothing',
      'It took first prize at the Harvest market, and was clapped all the way to the car. The runner-up is now soup, and would like that taken as a comment.',
    ],
    [
      '{visitors} come for pumpkins',
      'They went home from the Harvest market by the barrow. One is to be a carriage, four are lanterns, and the rest will be soup until about March.',
    ],
    [
      'Jam judged',
      'The judges at the Harvest market tried nineteen. They have asked for a glass of water, a chair and, if it is no trouble, some toast.',
    ],
    [
      'Scone question settled, then reopened',
      'Both kinds of people came to the Harvest market: jam first, and cream first. The {paper} has readers on each side, and did not see anything.',
    ],
  ],
  [
    'festival',
    'lights',
    [
      'Somebody finds the switch',
      'Every tree in the park came on at once, and {visitors} visitors said “oh”. The one that stays dark each year was given a hug and a new fuse.',
    ],
    [
      'Winter lights seen from next town',
      'They rang up to ask if we were all right. We told them that we had never been better, and that there was hot chocolate.',
    ],
    [
      'One bulb out; {town} looks for it',
      'If one goes they all go, and one went. It was found after an hour on the last tree anybody tried, which was the first.',
    ],
    [
      'Winter lights go on; so does the queue',
      'The queue was for hot chocolate, and {visitors} visitors were in it. By the time they reached the front it was warm chocolate, but nobody liked to say.',
    ],
  ],
  [
    'festival',
    'lights warm',
    [
      'Winter lights, without the winter',
      'It was {high} in {town}, and the trees were lit up as if somebody had told them the month. The snowman is inflatable, and has been moved into the shade.',
    ],
    [
      'Lights go up palm tree; so does somebody',
      'It took eleven people, two ladders and a good deal of pointing. {visitors} visitors came to see the Winter lights, and to help him down.',
    ],
    [
      'Hot chocolate served cold',
      'It was {high}, and nobody could face the other sort. {visitors} visitors came to the Winter lights, and fanned each other with the leaflet.',
    ],
  ],
  [
    'festival',
    'townday',
    [
      '{town} is {years} old, and has the icing to prove it',
      'It was Town Day. The cake came in eleven pieces, held together by hope, and {visitors} visitors were each given some to hold.',
    ],
    [
      'Happy birthday to us',
      '{visitors} visitors came to Town Day to wish {town} well. It blew the candles out at the third go, and will not say what it wished for, but it keeps looking at the roads.',
    ],
    [
      'Cake shared out fairly, with sums',
      'Town Day’s cake was cut into {residents} pieces, and then {visitors} more for the visitors. The last few were eaten with tweezers.',
    ],
    [
      'Town Day speech a success',
      'It was four words long, and the last of them was “cake”. {town} clapped for longer than the mayor had talked, which is the right way round.',
    ],
  ],
  [
    'festival',
    'first !off !cut',
    [
      'A first for {town}: {name}',
      'Nobody knew the rules, so everybody made one up. {visitors} visitors came, and {town} has already decided that it has always done this.',
    ],
    [
      'Party held, on purpose this time',
      '{Festival} was the first of its kind here, and {visitors} visitors came. Earlier gatherings in {town} have mostly been queues.',
    ],
    [
      '{town} tries {festival}, likes it',
      'It was the first time, and nobody had been sure what to wear. {visitors} visitors came in all of it.',
    ],
  ],
  [
    'festival',
    'wet !off !cut',
    [
      'Rain comes too, stays to the end',
      '{visitors} visitors spent {festival} under umbrellas, tables and, in one case, the tuba. All agreed that it had been lovely, and that they could not feel their socks.',
    ],
    [
      'Damp, but not put off',
      '{town} held {festival} in the rain, because it had said that it would. The bunting has run, and part of {hood} is now slightly blue.',
    ],
  ],
  [
    'festival',
    'snow !off !cut',
    [
      'Snow comes down just as the band stops',
      'Nobody admits to having arranged it. The {visitors} visitors at {festival} stood quite still for a moment, and then somebody got one down the neck.',
    ],
  ],
  [
    'festival',
    'cut',
    [
      '{name}: cut short',
      'It was in full swing, and then it wasn’t: {why}. Everybody helped to carry the tables, and nobody has said whose idea it was to dance on them.',
    ],
    [
      'Party stops in the middle of a song',
      'It was {festival}, and then it was over: {why}. The band says that the last verse is the best one, and can be heard on request.',
    ],
  ],
  [
    'festival',
    'off',
    [
      'No {name} this year',
      'It was called off: {why}. The bunting has gone back in its box, and {hood} is trying not to look at the box.',
    ],
    [
      '{name} called off',
      'We are told that {why}. {town} had already practised the cheering, and did it anyway, indoors.',
    ],
    [
      'Bunting put away unhung',
      '{Festival} did not happen: {why}. One party, unused, is free to anybody who can collect it.',
    ],
  ],

  // ——— Match days ———
  [
    'match',
    'won',
    [
      '{us} win; {town} unbearable',
      'It was {score} against {them}. Strangers hugged on {street}, and have since had to be introduced.',
    ],
    [
      'Man hugs turnstile',
      '{us} beat {them} {score} in front of {crowd} people. The turnstile is said to be taking it one game at a time.',
    ],
    [
      '{them} go home quietly',
      'They lost {score}, and left their end of the ground very tidy. The {paper} thanks them for both.',
    ],
    [
      'Goals heard in {hood}',
      'You could hear them indoors, with the radio on and somebody hoovering. {us} beat {them} {score}, and tea was late all over {town}.',
    ],
    [
      'Lucky socks win again',
      '{us} beat {them} {score}. The owner of the socks has worn them to every match, and has a row to himself.',
    ],
    [
      'Referee has good game, say {crowd}',
      'They do not always. {us} won it {score}, and several people have offered him a lift home to somewhere quite far away.',
    ],
    [
      'Table cut out and put on fridge',
      '{us} beat {them} {score}, and are now {place} of six. All over {hood}, children’s drawings have been moved down to make room.',
    ],
    [
      'Three points, one scarf, no voice',
      'That is what a reader on {street} brought home. {us} won {score}, and the scarf turned out to be somebody else’s.',
    ],
  ],
  [
    'match',
    'won late',
    [
      'Winner comes as car park fills',
      '{us} beat {them} {score} with a goal in the {minute} minute. Those who had left to miss the traffic heard it from the traffic.',
    ],
  ],
  [
    'match',
    'won behind',
    [
      'Crowd leaves early, runs back',
      '{us} were behind, and then they were not. They beat {them} {score}, and the turnstiles were asked to go the other way.',
    ],
  ],
  [
    'match',
    'won big',
    [
      'Scoreboard not ready for this',
      '{us} {home}, {them} {away}. The man who works it had to send out for another number, and {hood} has been going over each goal with the salt and pepper pots.',
    ],
  ],
  [
    'match',
    'lost',
    [
      'Ground beautifully kept, say supporters',
      'Asked about anything else, they looked at their shoes. {them} won {score}.',
    ],
    [
      '{us} lose, but look at those shirts',
      'They are lovely shirts. {them} won {score}, and had the ball for so long that ours are hardly creased.',
    ],
    [
      'Supporters to try different socks',
      'The old ones did not work. {us} went down {score} to {them}, and a sock has been seen on its own in a bin on {street}.',
    ],
    [
      'Moral victory claimed',
      'It does not count in the table. {them} won the other sort, {score}, and took it home on the coach.',
    ],
    [
      'Referee needs glasses, say {crowd}',
      'The {paper} has met him, and he was wearing some. {us} lost {score} to {them}, fairly, and will be saying so by about Thursday.',
    ],
    [
      'Long walk home gets longer',
      '{us} lost {score}. There were {crowd} people in the ground, and nobody on {street} will admit to having been one of them.',
    ],
    [
      'There is always the next one',
      '{us} lost {score} to {them}, and are {place} of six. It is a very close table, if you stand far enough back from it.',
    ],
  ],
  [
    'match',
    'lost big',
    [
      'Score withheld at editor’s request',
      'He was there. {them} were very good, {us} were also there, and if you must know it was {score}.',
    ],
  ],
  [
    'match',
    'drew !goalless',
    [
      'Draw pleases {crowd} people, a bit',
      'It finished {score}. {town} and the visitors both went home half happy, and are now arguing over which half.',
    ],
    [
      'Points shared; last biscuit isn’t',
      '{us} and {them} finished {score}. Talks over the biscuit went on a good deal longer than the match.',
    ],
    [
      'Nobody wins, everybody has a theory',
      '{us} drew {score} with {them}. The {paper} has heard eleven ways that it could have been won, four of them from the same man.',
    ],
  ],
  [
    'match',
    'drew goalless',
    [
      'Nil–nil, and every minute of it',
      '{crowd} people watched {us} and {them} not score. A good many stayed right to the end, in case it was being saved up.',
    ],
    [
      'Goal nets as good as new',
      'Nobody had troubled them. {us} and {them} finished without a goal between them, and both keepers have asked for something to read next time.',
    ],
  ],
  [
    'match',
    'unbacked',
    [
      'Team asked to bring own oranges',
      'The council had promised {us} its backing, and then found on the day that {why}. The players had a whip-round, and have bought an orange.',
    ],
  ],
  // Finals day, and the league.
  [
    'match',
    'cup won',
    [
      '{town} wins the cup!',
      '{us} beat {them} {score} in the final. The cup has been round {hood} on top of a bus, been kissed by most of it, and has already had cereal in it.',
    ],
    [
      'The cup is ours',
      'It was {score} against {them}, with {crowd} people there to see it, and then nobody went home. The cup is smaller than expected, and is being held up very close to cameras.',
    ],
    [
      'Shop window cleared for cup',
      '{us} beat {them} {score} to win it. It will stand on {street} for anybody to look at, in place of a cake, which has been eaten to make room.',
    ],
  ],
  [
    'match',
    'cup won pens',
    [
      'Cup won from twelve yards',
      '{us} and {them} could not settle it, and it went to penalties: {pens} to us. {crowd} people watched through their fingers, and can tell you a lot about the fingers.',
    ],
  ],
  [
    'match',
    'cup lost',
    [
      'So near',
      '{us} lost the cup final {score} to {them}. They were clapped all the way home, and somebody has been round with a pie.',
    ],
    [
      'Cup seen close up',
      'It was being carried past us at the time. {them} won the final {score}, and {us} were second, which in most things is very good.',
    ],
    [
      'Cabinet bought too soon',
      '{town} has a lovely cabinet and nothing to put in it. {them} won the cup final {score}. Suggestions so far include a plant.',
    ],
  ],
  [
    'match',
    'plate won',
    [
      '{us} win a plate',
      'It is for coming third, and they beat {them} {score} to get it. It is very shiny, and somebody had to be stopped from putting a sandwich on it.',
    ],
  ],
  [
    'match',
    'plate lost',
    [
      'Plate goes to {them}',
      'They won it {score}. {us} finish fourth, and {town} will go on using its own plates.',
    ],
  ],
  [
    'match',
    'spoon won',
    [
      'No wooden spoon for {town}',
      '{us} beat {them} {score} in the match that nobody wants to be in, and so finish second from bottom. There was singing.',
    ],
  ],
  [
    'match',
    'spoon lost',
    [
      'Wooden spoon comes to {town}',
      '{them} won {score}, which leaves {us} last. It is a very nice bit of wood, and soup has never been stirred so well.',
    ],
  ],
  [
    'match',
    'league',
    [
      'Champions!',
      'Nobody can catch {us} now. The league table has been printed large, and put up in several places where tables are not usually put.',
    ],
    [
      '{us} win the league',
      'They are top of six, after a whole season of it. {town} sang until late, and knew nearly all of the second verse.',
    ],
    [
      'League won; hats thrown',
      'They went up all over {hood}, and came down on other people. {us} are champions, and everybody would like their own hat back.',
    ],
  ],

  // ——— The ferry ———
  [
    'ferry',
    'first !island',
    [
      'First ferry sails',
      'It left on time, turned round once so that everybody could wave, and got there. The driver would like to be called the captain, and now is.',
    ],
    [
      'Gangway lowered; {hood} walks up it',
      'The ferry is running. Those on board waved to those on shore, who waved back, and this went on for longer than the crossing did.',
    ],
    [
      '{town} finds short cut with fish in it',
      'The new ferry goes from near {street}, straight over the water. People who used to drive round have been across and back three times, to be sure.',
    ],
  ],
  // (A shore with a road on it and none to it: only the boat goes there.)
  [
    'ferry',
    'first island',
    [
      'Far shore no longer just a view',
      'A ferry sails to it now, and there is a street at the other end. The first people to move in went over with a kettle, two chairs and a cat that has asked to be taken home.',
    ],
    [
      'Island joins {town}; timetable attached',
      'There is no road to it and no plan to miss one. Everything over there arrives by boat, apart from the gulls, who say they were first.',
    ],
    [
      'Estate agent seasick',
      'He took the first ferry across to show somebody the plots on the far side. She is moving in on Tuesday. He is walking up and down until it stops.',
    ],
  ],
  [
    'ferry',
    'running island',
    [
      'Islanders make {riders} trips a day',
      'There is no other way over, so everybody on the ferry knows everybody else on the ferry. Newcomers are given a seat, a biscuit and the news.',
    ],
    [
      'Piano arrives by boat',
      'It went over on the van deck, and was played on the way. {riders} trips a day are made to the island and back, most of them more quietly.',
    ],
    [
      'Last boat waits for man with cake',
      'It left four minutes late, and he shared it. {town}’s islanders make {riders} trips a day by ferry, and have asked if he could be late again.',
    ],
  ],
  [
    'ferry',
    'running !island',
    [
      '{riders} trips a day by water',
      'Half of the ferry’s passengers sit inside with the {paper}. The other half stand at the front, being the captain.',
    ],
    [
      'Gull takes ferry to work',
      'It goes over on the rail every morning and comes back at five. People make {riders} trips a day on the same boat, and sit down.',
    ],
    [
      'Hat gets there first',
      'It blew off the ferry and was waiting on the pier. {riders} trips a day are made on {town}’s boats, nearly all of them with the hat on.',
    ],
    [
      'Ferry passenger not getting off just yet',
      'She only came for the one crossing, but it is such a nice boat. {riders} trips a day are made on the water here, and some of them are hers.',
    ],
  ],

  // ——— The beach ———
  [
    'beach',
    'new',
    [
      '{town} has a beach',
      'It was there all along, with grass on. Buckets have sold out near {street}, and the {paper} asks its readers to share a spade.',
    ],
    [
      'Sand found on {street}',
      'It was also found in the bath, the bed and the butter. {town}’s new beach is open, and has started to get about.',
    ],
    [
      'Beach opens; {hood} takes off its shoes',
      'It did so all at once, and will be sorting them out for some time. One reader has been buried up to the neck, at his own request, and has asked for a newspaper.',
    ],
  ],
  [
    'beach',
    'sunny',
    [
      'Room on beach for one more towel',
      'It was {high}, and {town} lay down in rows. The one more towel has been taken by a dog.',
    ],
    [
      'Sandcastle passed by council',
      'It has a moat, four towers and a flag. The mayor looked at it for some time, and asked who had done the roads.',
    ],
    [
      'Water lovely once you’re in, says man not in',
      'He has been saying so from a deckchair for most of {month}. {town}’s beach has been busy, and nobody has believed him yet.',
    ],
    [
      'Gull has ice cream',
      'It was somebody else’s. The beach was full at {high}, everybody saw, and nobody laughed until the gull had gone, out of respect.',
    ],
    [
      'Hole dug',
      'It was on the beach, it was very deep, and by lunchtime there were four children and a grandfather in it. They were all out again for tea.',
    ],
    [
      'Deckchair wins again',
      'A reader took one on at the beach this month, and was folded up twice. He would like it known that it started it.',
    ],
  ],
  [
    'beach',
    'dirty',
    [
      'Crab moves out',
      'It went up {street} at a walking pace, sideways, with its things. The beach is shut until the water is clean again, and the crab has left an address.',
    ],
    [
      'Buckets and spades handed in',
      'Dirty water has shut the beach. The children of {hood} have drawn the mayor a picture of where it is coming from, with arrows.',
    ],
    [
      'Beach shut, says sign',
      'It says that the water is not fit to paddle in. {town} has a nose, and had been told already. The mayor is asked what runs into it.',
    ],
  ],
  [
    'beach',
    'clean',
    [
      'Crab back',
      'It has its old spot, and says that the place has been kept nicely. The water is clean, the beach is open, and everybody else may come too.',
      'Crab moves out',
    ],
    [
      'You may now paddle',
      'The water is clean again. {hood} went in up to the knees and made the noise that people make.',
    ],
    [
      'Sign comes down; towels go down',
      'The beach is open again, with clean water beside it. The council would like to be thanked, and a child has given it a shell.',
    ],
  ],

  // ——— The desert and the islands ———
  [
    'weather',
    'flash',
    [
      'Dry riverbed turns out to be a riverbed',
      'A storm broke over the mesas, and the water came down it a few hours later. {town} had been told, and stood well back with its shopping.',
    ],
    [
      'Flash flood: a short history',
      'Dust. Storm. River. Ducks. Dust. The whole of it took less than a day, and the ducks have not said how they knew.',
    ],
    [
      'River visits for the afternoon',
      'It came down from the mesas, went through the place where it used to live, and left before supper. The cactuses have had a drink, and look surprised.',
    ],
  ],
  [
    'weather',
    'flashsoon',
    [
      'Everybody off the riverbed, please',
      'A storm has broken over the mesas, and the water is on its way down as we go to press. If you have parked in the dry river, it is about to stop being either.',
    ],
  ],
  [
    'weather',
    'downpour',
    [
      'Rain!',
      'It came down on {town}, and people ran outside to be in it. Several umbrellas were put up the other way round, to catch some.',
    ],
    [
      'Cloud does what it had been hinting at',
      'It rained, on {street} and everywhere else. The desert smelled wonderful for an hour, and then went back to work.',
    ],
  ],
  [
    'season',
    'arid hot',
    [
      'Summer reaches desert; desert hardly notices',
      'It was hot, and now it is hot and official. {town} has moved lunch indoors, and supper to about eleven.',
    ],
    [
      'Shadow on {street} well attended',
      'It falls beside the wall from two until six. Those already in it are asked to budge up.',
    ],
  ],
  [
    'season',
    'arid cool',
    [
      'Cardigan seen',
      'It was on {street} first thing, and had been taken off by ten. That was winter, and the {paper} hopes that you enjoyed it.',
    ],
    [
      'Desert has a nip in it',
      'It comes out at night. Residents of {hood} have been seen in socks, and one of them in a pair.',
    ],
  ],
  [
    'season',
    'arid mild',
    [
      'Cactus on {street} flowers',
      'It does this when it likes, for about a day. Everybody has been to say well done, and nobody has done so with a hug.',
    ],
    [
      'Tumbleweed has right of way',
      'It crossed {street} without looking. Three cars stopped for it, and one of them waved.',
    ],
    [
      'Lizard keeps own hours',
      'It is on the wall in {hood} from nine until the sun goes round, and it does not do weekends. The {paper} admires a professional.',
    ],
  ],
  [
    'season',
    'tropical',
    [
      'Season changes; {town} asks which way',
      'It was warm, and it is now also warm. A resident of {street} has put on the other sandal, to mark the occasion.',
    ],
    [
      'Coconut comes down by itself',
      'Nobody was under it, which is how everybody would like things to stay. Please sit beside a palm, and not below it.',
    ],
    [
      'Jumper seen',
      'It was in a suitcase, and the suitcase was a visitor’s. A small crowd on {street} asked what it was for.',
    ],
    [
      'Parrot learns to say “mind the step”',
      'It picked it up on {street}, from somebody who says it a good deal. The step is being looked at.',
    ],
    [
      'Tide comes in, goes out again',
      'It did this twice a day for the whole of {month}. People near the shore call it reliable, if a little damp.',
    ],
  ],

  // ——— The mayor’s sticker book ———
  [
    'sticker',
    'one !shiny',
    [
      'Mayor wins a sticker',
      'It is “{sticker}”, and it has gone in the book. The mayor showed it to the whole of {street}, and then went round again in case anybody had been out.',
    ],
    [
      'Council meeting stops for sticker',
      'The mayor has won “{sticker}”, and wished everybody to see it. The drains were talked about afterwards, briefly, and in a better mood.',
    ],
    [
      'Small round thing makes mayor happy',
      'It is a sticker, and it is called “{sticker}”. Nobody at the council may now say the words “only a sticker”.',
    ],
    [
      'New sticker nearly straight',
      'The mayor stuck “{sticker}” in the book at the first try, with a tongue out for balance. It is a good one, and it is staying where it is.',
    ],
  ],
  [
    'sticker',
    'one shiny',
    [
      'Mayor wins a shiny one',
      '“{sticker}” has a gold edge, and it glitters if you tilt it. It has been tilted for most of {month}.',
    ],
    [
      'Gold-edged sticker for mayor',
      'It is “{sticker}”, and they are hard to come by. The book has been left open on the desk, facing the door.',
    ],
  ],
  [
    'sticker',
    'many',
    [
      'Mayor needs bigger book',
      '{Count} new stickers went in this month, “{sticker}” among them. The mayor has one on each sleeve as well, and has not noticed the one at the back.',
    ],
    [
      '{Count} stickers in one month',
      'One of them was “{sticker}”. The mayor has been told that nobody likes a show-off, and has shown it to them as well.',
    ],
  ],
];
