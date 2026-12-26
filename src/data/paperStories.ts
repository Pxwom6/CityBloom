/**
 * The town newspaper's stories (City Life, feature 2). What may be said, and how, is at the top of
 * `paper.ts`; which facts each kind of news brings is `FACTS` below, and `src/client/paperNews.ts` finds
 * them. Read a year of them in a row with `npx tsx scripts/dev/paper.ts` before adding more: a line has to
 * be true, kind and worth its place.
 */
import { gapsIn, type StoryKind, type StoryTemplate } from './paper';
import { LIFE_STORIES } from './paperLifeStories';

/** Facts any story may use, whatever it is about. */
export const COMMON_FACTS = [
  'town',
  'kind',
  'residents',
  'people',
  'month',
  'paper',
  'street',
  'hood',
] as const;

/** The facts each kind of news brings of its own (some only with a tag: `paperNews.ts`). */
export const FACTS: Partial<Record<StoryKind, readonly string[]>> = {
  first: ['years'],
  milestone: ['rank'],
  anniversary: ['years', 'Years', 'nth'],
  disaster: ['what', 'What', 'Fallen'],
  project: ['building', 'Building', 'aBuilding'],
  works: ['building', 'Building'],
  opening: ['building', 'Building', 'aBuilding'],
  openings: ['count', 'Count', 'List'],
  moved: ['building', 'Building'],
  closing: ['building', 'Building'],
  cleared: ['buildings', 'Buildings'],
  election: ['share'],
  weather: ['high', 'low'],
  homes: ['newcomers', 'leavers'],
  fire: ['fires', 'Fires', 'lost', 'Lost'],
  empty: ['buildings', 'Buildings'],
  roads: ['count', 'Count'],
  traffic: ['cars', 'minutes'],
  buses: ['riders'],
  jobs: ['jobless', 'vacancies'],
  visitors: ['visitors'],
  mood: ['mood'],
  war: ['neighbour', 'line'],
  atom: ['neighbour', 'line', 'fled'],
  money: ['treasury', 'amount', 'mark'],
  policy: ['policy'],
  deal: ['neighbour', 'goods'],
  neighbour: ['neighbour', 'theirs'],
  complaint: ['buildings', 'Buildings'],
  person: ['name', 'line'],
  festival: ['name', 'festival', 'Festival', 'visitors', 'years', 'high', 'why'],
  match: ['us', 'them', 'score', 'home', 'away', 'crowd', 'place', 'minute', 'pens', 'why'],
  ferry: ['riders'],
  beach: ['high'],
  sticker: ['sticker', 'count', 'Count'],
};

export const STORIES: StoryTemplate[] = [];

/**
 * The words for a kind of news (told only with the tags in `when`): each a headline and a story, and the
 * headline of the story before it that it carries on, if it does.
 */
function tell(kind: StoryKind, when: string, ...words: [string, string, string?][]): void {
  const tags = when.split(' ').filter(Boolean);
  for (const [headline, body, after] of words) {
    const follows = after && STORIES.find((t) => t.kind === kind && t.headline === after)!.id;
    const n = STORIES.filter((t) => t.kind === kind).length + 1;
    STORIES.push({
      id: `${kind}-${n}`,
      kind,
      headline,
      body,
      needs: gapsIn(`${headline} ${body}`),
      ...(tags.length ? { when: tags } : {}),
      ...(follows ? { follows } : {}),
    });
  }
}

// ——— A quiet month ———
// (`lead`: it says that nothing happened, so it stands at the top of the page or not at all.)
tell(
  'quiet',
  'lead',
  [
    'Nothing happens in {town}',
    'Residents of {town} report a month without incident. A committee has been formed to look into it.',
  ],
  [
    '{month} passes without a scratch',
    'It was here, it did its job and it left. Residents say they hardly noticed it, which is how they like a month to behave.',
  ],
  [
    'Everything fine, say {people}',
    'The {paper} knocked on every door in {town} to ask whether anything had happened. They said no, and could we please stop knocking.',
  ],
  [
    '{town} exactly as you left it',
    'Anyone who has been away for {month} need not worry. The roads go where they went, and your neighbour still has your ladder.',
  ],
  [
    'This space to let',
    'Owing to a calm {month}, the front page is free. Readers with news should bring it to the office. Readers with cake should come first.',
  ],
  [
    'Weather discussed',
    'Residents of {town} agreed that there had been some. A full account is at the foot of this page, for anyone who missed it.',
  ],
  [
    'Good month for sitting down',
    'With little else going on, {town} sat. Those who know about these things say it sat very well.',
  ],
  [
    'Editor tidies desk',
    'With no news in, the {paper} turned out its drawers. We found eleven pencils, a scone and the minutes of a meeting that everybody thought somebody else had.',
  ],
  [
    'We rang round',
    'The {paper} telephoned {street}, {hood} and a wrong number to ask for news. The wrong number was the most help, and sends its best to everyone.',
  ],
  [
    'No news is good news, and here is a page of it',
    'It has been a calm {month} in {town}. If something happens between our printing this and your reading it, please say that you heard it here first.',
  ],
);
tell(
  'quiet',
  '',
  [
    'Street of the month: {street}',
    'The judges admired its kerbs, its lamp posts and its steady refusal to be in the news. {street} wins nothing, but it knows now.',
  ],
  [
    'Cat seen on {street}',
    'It was also seen leaving {street}. The {paper} is not ready to call this a pattern.',
  ],
  [
    'Reporter sent to {street} finds {street}',
    'It was exactly where the map said. Our reporter stayed an hour in case of developments. There were none, though a hedge was noted.',
  ],
  [
    'Local wall still up',
    'The wall, on {street}, was up last month as well. Neighbours call it reliable and would recommend it to others.',
  ],
  [
    'Queue forms on {street}, then stops',
    'Four people joined it before anyone asked what it was for. It was not for anything. All four said it had been nice to get out.',
  ],
  [
    'Rumour in {hood} turns out to be the wind',
    'It had been going round the houses since the start of {month}. “We thought it was about the bins,” said one neighbour. It was not about the bins.',
  ],
  [
    'Mayor seen thinking',
    'The mayor was seen looking down at {hood} from a great height for some time. Nothing has come of it yet. Residents are standing by.',
  ],
  [
    'Pigeon on {street} gets a name',
    'After a month of talks it is to be called Gerald. Gerald was not consulted, and has moved to the next roof.',
  ],
  [
    'Kettle boils in {hood}',
    'It had been expected for some minutes. Tea followed, and sources close to the pot say there was enough for everyone.',
  ],
  [
    'Bench on {street} sat on',
    'It was free, it was dry and it was the right height. The {paper} understands it will be sat on again.',
  ],
  [
    'Lamp post on {street} comes on, goes off',
    'It did this every night of {month} without being asked. The {paper} feels that somebody should say thank you.',
  ],
  [
    'Two people on {street} have same hat',
    'They met on Tuesday. After a silence it was agreed that one would go round by {hood} until the spring.',
  ],
  [
    'Door held open on {street}',
    'It was held for somebody still quite far off, who then had to run. Both parties said thank you, several times, and neither has gone out since.',
  ],
  ['Man looks for glasses', 'They were on his head. {town} asks for privacy for him at this time.'],
  [
    'Plans for {month} went to plan',
    'There were not many of them. The mayor is thought to be saving up a big one, and {hood} has been told to look surprised.',
  ],
  [
    'Dog on {street} knows something',
    'It has been looking at the same gate for a month. Nobody else can see anything the matter with the gate. The {paper} is with the dog.',
  ],
  [
    'Ladder on {street} goes back to owner',
    'It has been away for so long that it had to be introduced to the shed. Nobody is saying whose turn it is to borrow it next.',
  ],
  [
    'Four people whistle same tune',
    'None of them had met. It began on {street} on a Monday and had reached {hood} by the Wednesday. Nobody knows what it is called, and now nobody can stop.',
  ],
  ['Scarecrow in {hood} promoted', 'He was outstanding in his field.'],
  [
    'Large marrow seen in {hood}',
    'It was being wheeled along {street} under a blanket. The {paper} expects to see it again at a show, winning, while its owner says that it is nothing really.',
  ],
  [
    'Window on {street} has cake in it',
    'The cake was cooling. By four o’clock eleven people had found a reason to walk past, and one had found a reason to walk past twice.',
  ],
);

// ——— The paper itself ———
tell(
  'first',
  '!old',
  [
    '{town} gets a newspaper',
    'This is it. It has one page, {people} to read it and a firm rule of printing only what happened. Slow months will be printed slowly.',
  ],
  [
    'Welcome to page one',
    'The first issue of the {paper} goes out to everybody in {town}, all {residents} of them. The editor thanks anyone who has done something worth writing down, and asks the rest to try.',
  ],
  [
    'Extra! Extra! First edition!',
    'There is no second edition. {town} now has {people} and one newspaper, which for the moment is more newspaper than news.',
  ],
);
tell(
  'first',
  'old',
  [
    '{town} gets a newspaper at last',
    'It has taken {years}. A great deal must have happened in that time, and the editor is sorry to have missed it. We start from this month.',
  ],
  [
    'Where have we been?',
    '{town} has managed for {years} without a newspaper, passing things on over the wall. From today there is a page for it, and the wall can have a rest.',
  ],
);
tell(
  'paper',
  '',
  [
    'This newspaper has grown up',
    'With {people}, {town} needs a proper paper. This is one. It has the same editor, more columns, and letters with little feet on them.',
  ],
  [
    'New name, same biscuits',
    'You are holding the first {paper}. Now that {town} has {people}, the back room is no longer big enough for the printing, or for the printer.',
  ],
  [
    'Please mind the columns',
    'They are new. The {paper} has them because {town} now has {people}, and that many readers cannot all look at one column at once.',
  ],
);

// ——— Growing ———
tell(
  'milestone',
  '',
  [
    '{town} is now a {rank}',
    'With {residents} residents, {town} may call itself a {rank}. The sign at the highway has been repainted, and the painter says there is room for more.',
  ],
  [
    'It’s official: {town} is a {rank}',
    'The count came to {residents}, and was done twice because somebody moved. The mayor is said to be pleased, and taller.',
  ],
  [
    '{residents} and counting',
    '{town} has grown into a {rank}. Those who were here first say they remember when you could hear a gate from one side of the place to the other, and which gate.',
  ],
  [
    '{town} needs a bigger sign',
    'With {residents} residents the place is a {rank}, and the old sign says otherwise. Until a new one comes, visitors are asked to imagine it.',
  ],
  [
    'A {rank}, no less',
    '{town} went to bed one size and got up another. All {residents} residents are asked to stand up straight, as people may be looking.',
  ],
);
tell(
  'anniversary',
  '',
  [
    '{town} turns {nth}',
    'There was a cake. It was for {people}, so for most of them it was more of a talk about a cake.',
  ],
  [
    'Happy birthday, {town}',
    '{Years} ago this was a field with a road going past it. The road is still here, and has been asked to say a few words.',
  ],
  [
    '{Years} of {town}',
    'The candles were lit, the song was sung, and the high bit was left to the same person who always does it. Here is to the next one.',
  ],
  [
    'Another year older, and it hardly shows',
    '{town} is {years} old this month. Friends say it has filled out a little, mostly around {hood}, and that it suits it.',
  ],
);
tell(
  'homes',
  'up',
  [
    '{newcomers} move in',
    'That makes {residents} of us. The new arrivals have been given a warm welcome and the wrong directions to {street}.',
  ],
  [
    'Removal vans about',
    '{town} gained {newcomers} this month. At least one of the sofas did not go up the stairs, and is now being described as garden furniture.',
  ],
  [
    'Population now {residents}',
    'Up by {newcomers} on last month. The {paper} has ordered more copies, and a second chair.',
  ],
  [
    'New faces in {hood}',
    'Neighbours have counted {newcomers} new to {town} this month, and have been round with a pie to find out the rest.',
  ],
  [
    '{newcomers} can’t be wrong',
    'That is how many chose {town} this month. Asked why, most said the road came this way. It counts.',
  ],
  [
    'Doorbells all different, report neighbours',
    '{newcomers} have settled in since last month, and brought their own doorbells. One plays a tune. Talks are under way.',
  ],
  [
    'Somebody has bought the noisy one',
    '{newcomers} moved to {town} this month, one of them with a tuba. Welcome, all. Welcome, tuba.',
  ],
  [
    'Curtains go up all over {hood}',
    '{newcomers} are new here since last month. The {paper} is told that they are very nice, and that one of them has a ladder.',
  ],
  [
    'Milkman adds {newcomers} to list',
    'That is one month’s worth. He is asking for a bigger float, a smaller hill, or for somebody else to do {street}.',
  ],
);
tell(
  'homes',
  'boom',
  [
    '{town} fills up',
    '{newcomers} arrived in a single month. If you see anybody looking for a box marked “kettle”, please be kind.',
  ],
  [
    'Standing room only',
    'We were not expecting {newcomers} in one month, and nor were the shops. {residents} people now live here, and somebody has had to be quite firm about the milk.',
  ],
);
tell(
  'homes',
  'down',
  [
    '{leavers} leave {town}',
    'The rest of us, all {residents}, wish them well, and would like to know what they know.',
  ],
  [
    'A little more elbow room',
    '{town} is {leavers} lighter than last month. The mayor may care to ask why. The {paper} suggests starting with anybody who is wrapping plates.',
  ],
  [
    'Plenty of parking, sadly',
    '{leavers} moved away this month. They left the gardens tidy and a note about the boiler. {town} would have them back tomorrow.',
  ],
  [
    'Goodbyes all round',
    '{leavers} have moved on since last month. The hugging on {street} held up the vans for an hour and a half.',
  ],
  [
    'For sale signs do well',
    '{leavers} left {town} in {month}. {residents} of us are still here, looking at each other, and wondering who has the big saucepan now.',
  ],
);
tell(
  'empty',
  '',
  [
    'Empty windows on {street}',
    '{Buildings} stood empty for the first time this month. The last person out switched off the light. Whoever finds out why should tell the mayor, who has a click to spare.',
  ],
  [
    'Anybody home?',
    'Not any more: {buildings} around {street} emptied this month. People seldom leave without a reason, and it is seldom the wallpaper.',
  ],
  [
    'Post piling up near {street}',
    '{Buildings} emptied in {month}. The postman still knocks, and says it is mainly out of respect.',
  ],
  [
    'Cobwebs in the good room',
    '{Buildings} emptied near {street}. A neighbour is going in to water the plants. She does not know who for.',
  ],
  [
    'Doormat says welcome, means it',
    'There is nobody behind it. {Buildings} fell empty this month, and {street} would like them full again, please, with somebody who bakes.',
  ],
);

// ——— What was built ———
tell(
  'opening',
  '!own',
  [
    '{Building} opens on {street}',
    'It has a door, a roof and a queue. The ribbon was cut at the second try, the first one having been somebody’s scarf.',
  ],
  [
    '{town} gets {aBuilding}',
    'A crowd came to look at it, agreed that it was one, and went home the long way round to look at it again.',
  ],
  [
    'New this month: {aBuilding}',
    'It was not there before. People on {street} say they noticed it almost at once.',
  ],
  [
    '{Building}: the wait is over',
    'For some it had been a long one. Others had not known they were waiting, but say they feel better for it.',
  ],
  [
    '{street} gets {aBuilding}',
    'The mayor gave a short speech, which was the best kind. Then everyone had a go on the door.',
  ],
  [
    'Ribbon cut on {street}',
    'Behind it was {aBuilding}. The ribbon has been rolled up and put away for next time, as they are not made of ribbon.',
  ],
);
tell(
  'opening',
  'police',
  [
    'Police station opens its doors',
    'And then locks them, as it knows what it is doing. Officers say {street} is already better behaved.',
  ],
  ['Constables arrive on {street}', 'Helmets have been issued. So has a whistle, which they are to share.'],
);
tell(
  'opening',
  'fire',
  [
    'Fire station ready for anything',
    'The engine is polished, the pole is greased, and the crew know where {street} is, because they are on it.',
  ],
  [
    'Fire engine arrives, everyone waves',
    'The crew at the new station on {street} waved back. Residents are asked to leave the siren to them.',
  ],
);
tell(
  'opening',
  'health',
  [
    'The doctor will see you now',
    'The new {building} on {street} is open. The waiting room has chairs, a fish tank, and magazines from before {town} was founded.',
  ],
  [
    '{Building} opens; cough clears up by itself',
    'The first patient on {street} said he had only come to look. He was told to breathe in, breathe out, and make an appointment.',
  ],
);
tell(
  'opening',
  'school',
  [
    'School opens; children find out',
    'The new {building} on {street} rang its bell for the first time this month. The bell has since been moved out of reach.',
  ],
  [
    'Bad news for the under-elevens',
    'A {building} has opened on {street}. The {paper} understands there will be sums. There is also a hamster, so opinion is divided.',
  ],
);
tell('opening', 'highschool', [
  'Teenagers given somewhere to be',
  'It is a {building}, it is on {street}, and it starts before nine. The {paper} asked several of them for a comment, and got a shrug it is proud to print.',
]);
tell('opening', 'university', [
  '{town} gets a university',
  'It is on {street}. Expect bicycles, long scarves, and people telling you about a book over the top of a mug.',
]);
tell(
  'opening',
  'library',
  ['Shh', 'There is a new library on {street}. This story has been kept short out of respect.'],
  [
    'Library opens on {street}',
    'It has every book but the one you wanted, which is out. Whoever has it is asked to read faster.',
  ],
);
tell(
  'opening',
  'park',
  [
    'Grass, on purpose',
    'The new {building} by {street} is open. It has a path that goes neatly round the edge, and by Friday it will have another straight across the middle.',
  ],
  [
    'Ducks told about new park',
    'The {building} by {street} is open. There may not be a pond, but ducks like to be told.',
  ],
  [
    'Somewhere to eat a sandwich',
    'It is by {street} and it is {aBuilding}. Sandwiches may be brought from home. The pigeons would like it known that they are not fussy.',
  ],
);
tell('opening', 'plaza', [
  'Place to stand opens',
  '{street} has a plaza. It can be crossed, sat beside or stood in, and residents have made a start on the standing.',
]);
tell(
  'opening',
  'power',
  [
    'Switched on',
    'The new {building} near {street} is running. The mayor threw the switch, the lights came up, and somebody said “ooh”.',
  ],
  [
    'More electricity for {town}',
    'It comes from the new {building} near {street}. Householders have been trying it out in kettles, and say it is every bit as good as the old kind.',
  ],
  [
    'Plug this in',
    '{town} has a new {building} near {street}. Several people have been seen turning a lamp on and off, just to help.',
  ],
);
tell('opening', 'wind', [
  'Turbines turn up, and round',
  'The new wind turbines near {street} go round when it is windy. When it is not, they are thinking.',
]);
tell('opening', 'coal', [
  'Power plant opens; washing comes in',
  'The new {building} near {street} makes electricity and a little weather of its own. Anyone living downwind is advised to take an interest in the wind.',
]);
tell('opening', 'solar', [
  'Solar farm opens, faces sun',
  'The panels near {street} are in and looking up. The sun has been asked to come more often.',
]);
tell(
  'opening',
  'water',
  [
    'Taps: good news',
    'A new {building} is running near {street}. Residents turned their taps on to check, and then, the {paper} trusts, off again.',
  ],
  [
    'Water arrives by pipe',
    'It is coming from the new {building} near {street}. Baths have been taken across {town}, some of them by people who said they were only resting.',
  ],
  [
    'Pressure on, in a good way',
    'The new {building} near {street} is at work. The upstairs shower no longer needs to be asked twice.',
  ],
);
tell(
  'opening',
  'sewage',
  [
    'A pipe, and where it goes',
    'The new {building} near {street} was opened this month. There was a ribbon, but nobody stayed for the buffet.',
  ],
  [
    'The less said',
    '{town} has {aBuilding} near {street}. It is very good at its job, and the {paper} is glad to leave it to get on with it.',
  ],
  [
    'Everything goes somewhere',
    'In {town} it now goes to the new {building} near {street}. The {paper} was offered a tour, and had a cold.',
  ],
);
tell('opening', 'landfill', [
  'Landfill opens to mixed reviews',
  'The hole near {street} will take anything, which the gulls describe as five-star service.',
]);
tell('opening', 'recycling', [
  'Recycling centre opens',
  'Rubbish that used to go in a pile on {street} may now go in several. This story has been printed before, and will be again.',
]);
tell('opening', 'works', [
  'Depot ready for the snow',
  'The new depot on {street} has ploughs, grit and a flask. It is now waiting for some snow, and so are the children.',
]);
tell(
  'opening',
  'busdepot',
  [
    'Buses begin',
    'The depot on {street} is open. There will be one along in a minute, followed very closely by the others.',
  ],
  [
    'Hold very tight, please',
    'Buses are to run from the new depot on {street}. The drivers have learned the route, the stops, and how to look straight ahead when somebody is running.',
  ],
);
tell('opening', 'station', [
  'Trains to stop at {town} on purpose',
  'A new station has opened near {street}. The first announcement was heard by everybody and understood by nobody, so it is a real one.',
]);
tell('opening', 'airport', [
  '{town} opens to the sky',
  'You may now leave from the new airport near {street} and be somewhere else by lunch. The {paper} hopes you will be back in time for the next issue.',
]);
tell('opening', 'seaport', [
  'Ships ahoy, and other things people now say',
  'The seaport near {street} is open. Several residents have bought caps.',
]);
tell(
  'opening',
  'landmark',
  [
    '{town} gets something to point at',
    'The new {building} near {street} can be seen from most places, including several where people were trying to look at something else.',
  ],
  [
    'Look up',
    'There is {aBuilding} near {street} now. Visitors have been taking its picture all month, and it has not blinked once.',
  ],
);
tell(
  'opening',
  'zoo',
  [
    '{town} has a zoo; please don’t wave back at the monkeys',
    'The new zoo near {street} has its gate up, and the animals are choosing their rooms. The penguins would like it known that the slide is theirs.',
  ],
  [
    'Zoo opens near {street}',
    'Visitors are asked to keep hold of their hats, their lunch and, near the capybaras, their plans for the afternoon.',
  ],
);
// Something under the hill (docs/plans/the-dig.md): the paper is always first, and always wrong.
tell('dig', 'gnomes s1', [
  'Giant carrot found under the hill',
  'It has come up near {street}, bright red and very pointed. It is upside down, says a man who knows carrots. The diggers go on.',
]);
tell('dig', 'gnomes s2', [
  'It is a whole field of carrots',
  'Twelve more have been dug up near {street}, in rows, all of them upside down. Somebody has some questions to answer, probably a rabbit.',
  'Giant carrot found under the hill',
]);
tell('dig', 'gnomes s3', [
  'The carrots have beards',
  'And noses. The man who knows carrots has gone home. The {paper} is keeping its head, and so, it seems, are the carrots.',
  'It is a whole field of carrots',
]);
tell('dig', 'gnomes s4', [
  'It was never carrots',
  'Forty garden gnomes and their general have been dug up near {street}, in very good order. The {paper} would like to say that it never said carrots.',
  'The carrots have beards',
]);
tell('dig', 'gnomes open', [
  'Forty gnomes under one hat',
  'The hall near {street} is open. Visitors swear that the gnomes don’t move. The attendant swears that they do, and has asked for a chair with its back to the wall.',
  'It was never carrots',
]);
tell('opening', 'clocktower', [
  'Clock tower opens; {town} found to be late',
  'It says so on all four sides. People who had been early for years are taking it badly.',
]);
tell('opening', 'wheel', [
  'Big wheel goes round, comes back',
  'The observation wheel by {street} is turning. From the top you can see your own house, and that you left the bathroom light on.',
]);
tell('opening', 'hotel', [
  'Beds for strangers',
  'The new hotel on {street} is taking guests. Breakfast is served from seven until just before you come down.',
]);
tell('opening', 'oremine', [
  'Hole opens near {street}',
  'It is meant to be there. The mine will send up ore by the truckload, and a sign asks visitors not to shout down it to hear what happens.',
]);
tell('opening', 'oilwell', [
  'Oil well agrees with everybody',
  'The new well near {street} nods all day long. Residents have been bringing it their opinions, and going home happier.',
]);
tell('opening', 'techpark', [
  'Clever people expected',
  'The research park on {street} is open. Nobody is allowed to say what goes on inside, chiefly because nobody else could follow it.',
]);
tell(
  'opening',
  'military',
  [
    '{Building} opens; nobody may say what it is',
    'It is {aBuilding}. That is on the sign, but the sign is also secret. The gate, {street} agrees, is very nicely painted.',
  ],
  [
    'New neighbours on {street} keep to themselves',
    'The {building} is open, and there is a man at the gate who knows everybody’s name and will not give his own.',
  ],
);
tell('opening', 'pier lonely', [
  'Pier opens, points at other side',
  'The new ferry pier by {street} is ready, and a ferry will need another one to go to. For now people walk to the end, look, and walk back.',
]);
tell('opening', 'pier !lonely', [
  'Ferry gets another place to stop',
  'It is the new pier by {street}. The boat will wait for anybody who is running, as long as they look sorry.',
]);
tell(
  'opening',
  'marina',
  [
    'Boats parked neatly, for once',
    'The marina by {street} is open. Several cars have been driven down to the shore and asked to look at how it is done.',
  ],
  [
    'Marina opens to small boats and large hats',
    'It is by {street}, with berths for twenty-four. The owners seldom go anywhere, but can be seen from the shore, wiping things.',
  ],
);
tell(
  'opening',
  'fishingpier',
  [
    'Fishing pier opens; fish informed',
    'They have taken it well. The anglers at the end of the new pier by {street} say that it isn’t about the fish, and nothing suggests that it ever will be.',
  ],
  ['Nothing caught', 'The new fishing pier by {street} has had a very good month.'],
);
tell('opening', 'shelter', [
  'Shelter opens, smells of paint',
  'The one near {street} has benches, lamps and a cupboard of biscuits. The {paper} hopes it is only ever needed for the biscuits.',
]);
tell(
  'opening',
  'own',
  [
    'Nobody else has one of these',
    'The new landmark by {street} was designed by somebody who lives in {town}. It is unlike anything anywhere, and people mean that kindly.',
  ],
  [
    'Made in {town}',
    'There is a landmark by {street} that you will not find in a catalogue. The designer has been past it eleven times this month, just happening to be out.',
  ],
);
tell(
  'openings',
  '',
  [
    '{Count} openings, one pair of scissors',
    '{List} all opened this month. The mayor’s scissors have been sent away to be sharpened.',
  ],
  [
    'Busy month for ribbon',
    '{List}: all new, all in {month}. The shop has no ribbon left, and the last door was opened with string.',
  ],
  [
    '{town} builds everything at once',
    '{List} opened within the month. Builders were seen running between them with the same ladder.',
  ],
  [
    'What’s new? Sit down',
    '{List}. That was {month}. The {paper} may have missed one while it was sharpening the pencil.',
  ],
);
tell(
  'project',
  '',
  [
    '{Building} finished',
    'The scaffolding is down, the last van has gone, and what is left is {aBuilding}. {town} had got quite used to the scaffolding.',
  ],
  [
    '{town} opens its {building}',
    'It took months, several meetings and a tea break that has not ended. The doors opened exactly on time, by a clock that had been put back.',
  ],
  [
    'It’s done, and it’s huge',
    'The {building} near {street} is open. Those who said it would never be finished were first through the door.',
  ],
);
tell('project', 'stadium', [
  '30,000 seats, one good one',
  'The stadium near {street} is open. Everybody agrees that the view is perfect from the seat somebody else has got.',
]);
tell('project', 'launchsite', [
  '{town} may now go up',
  'The launch complex near {street} is finished, and points the right way. Residents are asked not to park on the pad, however early they are.',
]);
tell(
  'works',
  'stage',
  [
    '{Building}: still going up',
    'One stage is finished and the next is begun. The builders say it will be ready when it is ready, and then gave a date, and then laughed.',
  ],
  [
    'News from behind the hoarding',
    'The {building} has moved on a stage. Through the hole in the fence our reporter saw a crane, two hats and an eye looking back.',
  ],
  [
    'Crane still best thing to look at',
    'Work on the {building} has reached its next stage. A small crowd comes every day to watch other people lift things, and goes home tired.',
  ],
);
tell('works', 'waiting', [
  'Work stops on the {building}',
  'The builders are ready, the plans are ready and the kettle is on. Only the money is late. The mayor has been shown the hole.',
]);
tell(
  'launch',
  '',
  [
    'Rocket goes up',
    'It has not come down, which the launch complex says is the idea. Windows across {town} rattled, and were told not to.',
  ],
  [
    'Five, four, three, and so on',
    'A rocket left {town} this month, straight up and rather loudly. Several dogs have asked to speak to whoever is in charge.',
  ],
  [
    'Something else for the sky',
    '{town} has sent up another rocket. Everybody stood in the road to watch it go, and then stood there a while longer, to be polite.',
  ],
);
tell(
  'moved',
  '',
  [
    '{Building} wakes up on {street}',
    'It was moved whole, with everything in it. Staff found their desks just where they had left them, which was somewhere else.',
  ],
  [
    'Anyone looking for the {building}',
    'It is by {street} now. Those who gave directions this month would like to say sorry to those who took them.',
  ],
  [
    '{Building} gets about',
    'It has gone to live by {street}. Regulars followed it at a walking pace, and one of them kept his place in the queue the whole way.',
  ],
);
tell(
  'closing',
  '',
  [
    'Farewell to the {building}',
    'It was there, and then it was a very flat place with a hat on it. Regulars are asked to find something else to walk past.',
  ],
  [
    '{Building} gone',
    'The mayor had it taken down this month. Anyone who left a coat there should ask the man with the bulldozer, who has a nice coat.',
  ],
  [
    'Last orders at the {building}',
    'It has closed for good, and come down too. {town} will manage, but would like it known that it noticed.',
  ],
);
tell(
  'cleared',
  '',
  [
    'Bulldozer has a busy month',
    'The mayor had {buildings} cleared away. The driver says it was nothing personal, and has kept a doorknob.',
  ],
  [
    'Making room',
    '{Buildings} came down in {month} to make way for something. The {paper} will say what as soon as it is there.',
  ],
  [
    'View improves, briefly',
    'With {buildings} gone, you can see right across to {hood}. Residents are enjoying it while they can, as they know the mayor.',
  ],
  [
    'What was here?',
    'Nobody on {street} can quite remember, now that {buildings} have gone. There is a strong feeling that one of them was green.',
  ],
  [
    'Dust',
    '{Buildings} came down this month, by order of the mayor. It has got into everything, including the {paper}, and some of this may be a biscuit.',
  ],
);
tell(
  'roads',
  'one',
  [
    'New road: {street}',
    'It starts at one end and goes to the other. Drivers who have tried it both ways say so.',
  ],
  [
    '{street} opens to traffic',
    'The traffic was waiting. The first car went the whole length of it at walking pace, waving.',
  ],
  [
    'Say hello to {street}',
    'It is new, it is in {hood}, and it does not have a pothole yet. The {paper} will report the first with a picture.',
  ],
  [
    'Where does {street} go?',
    'It goes to {hood}, or away from it, depending on how your day went. It was opened this month, and is still very black and shiny.',
  ],
  [
    '{street} finished, white lines and all',
    'The man who paints them says that the secret is not to look back. He looked back. You will see the place.',
  ],
);
tell(
  'roads',
  'many',
  [
    '{Count} new streets; postman sits down',
    '{street} is one of them. He has asked for a map, a longer day and, if at all possible, a trolley.',
  ],
  [
    'Map of {town} out of date again',
    'It was printed on Monday. There have been {count} new streets this month, {street} among them, and the printers have asked the mayor to stop for a bit.',
  ],
  [
    'Lost? So is everybody',
    '{town} has {count} new streets since last month. If you are on one of them and it is called {street}, you are nearly somewhere.',
  ],
  [
    'Street names running low',
    '{Count} new roads needed {count} new names this month. {street} was one of the good ones. The next may be named after somebody’s dog.',
  ],
  [
    'Cat’s-eyes delivered by the sack',
    '{Count} new streets have opened, {street} the longest looked forward to. {town} can now be got round in several new ways, all of them past the mayor’s signs.',
  ],
);

// ——— What went wrong, and right ———
tell(
  'disaster',
  'none',
  [
    '{What} visits {town}, breaks nothing',
    'It came by {street}, had a look round and left. The {paper} has asked it not to take this as an invitation.',
  ],
  [
    '{What} over; {town} still here',
    'Everything that was standing is standing. One picture on {street} is now straight that was not before.',
  ],
);
tell(
  'disaster',
  'damage',
  [
    '{town} rolls up its sleeves',
    '{Fallen} came down when the {what} hit {street}. The clearing up had begun before the dust had settled, and so had the sandwiches.',
  ],
  [
    'After the {what}: tea, then bricks',
    '{Fallen} came down around {street}. Crews are at work, the lots will be built on again, and every spare room in {hood} has been offered twice.',
  ],
);
tell(
  'disaster',
  'scrapes',
  [
    '{What} leaves {town} untidy',
    'Nothing fell down, but plenty needs mending around {street}. Ladders are in short supply, and people are being very decent about sharing.',
  ],
  [
    'Repairs begin after {what}',
    'The crews say it looks worse than it is. The homes on {street} say it looks exactly as bad as it is, but they have made the crews a cake.',
  ],
);
tell('disaster', 'earthquake', [
  '{town} shaken',
  'The ground moved under {street} and then, thinking better of it, stopped. Crockery is in short supply. Neighbours are lending plates, and nobody is asking which are whose.',
]);
tell('disaster', 'tornado', [
  'Sheds, washing, one trampoline',
  'That is the list so far of things last seen going up over {street}. If anything of {town}’s has landed on you, the {paper} is holding a table.',
]);
tell('disaster', 'flood', [
  'River comes to stay',
  'It got as far as {street}, sat about in several kitchens and is now being shown out. Mops are being passed along the road by hand.',
]);
tell('disaster', 'meteor', [
  'Something falls out of the sky',
  'It came down by {street} and has left a hole that wasn’t there before. Scientists are interested. The owner of the garden is interested in the scientists filling it in.',
]);
// A flying saucer, and a giant duck (`sillyWords.ts` has what is said on screen).
tell(
  'disaster',
  'ufo lit',
  [
    'Visitors from further off than usual',
    'They came down over {street} one evening, looked at everything, bought nothing and left a very tidy pattern in a field. {town} is already selling postcards of it.',
  ],
  [
    'Shed sets off without owner',
    'It went up in a green light near {street} and came down somewhere else, with the spade still in it. Its owner would like to thank whoever oiled the hinges.',
  ],
  [
    'Car found on roof',
    'It was parked quite legally on {street} until the evening of the lights. The roof’s owner has been advised that it cannot be given a ticket up there.',
  ],
);
tell('disaster', 'ufo painted', [
  'House returned in the wrong colour',
  'The family near {street} waved it off, and then waved it back. They had been meaning to paint it for years, they say, though possibly not like that.',
]);
tell('disaster', 'ufo gone', [
  'House missing, family fine',
  'It was last seen from {street}, going straight up. The family had stepped out to look and are staying with friends. The insurers have asked for a better drawing.',
]);
tell(
  'disaster',
  'ufo dark',
  [
    '{town} pretends to be out',
    'Every light in {town} was put out. The thing over {street} had a look, sighed and went home. The trick had only ever been tried on carol singers.',
  ],
  [
    'Nothing to see here, says {town}, in the dark',
    'It worked. Whatever was up there drew one small circle in a field and left. A number of people on {street} have still not found their other shoe.',
  ],
);
tell(
  'disaster',
  'duck',
  [
    'Large bird',
    'That was the whole of the first report, from {street}. The second said that it was yellow. The third was mostly squeaking.',
  ],
  [
    'Footprints: a guide',
    'If it is a metre long, it was a dog and you are standing too close. If it has a bench in it, it was the duck. Most of those are around {street}.',
  ],
);
tell('disaster', 'duck squashed', [
  'Duck sorry, say neighbours',
  '{Fallen} went flat near {street} while everybody was outside waving. The duck is said to have looked round twice. Crews are at work, and the lots will be built on again.',
]);
tell('disaster', 'duck neat', [
  'Duck minds its feet',
  'It crossed {town} from one side to the other and trod on nobody’s house. People on {street} have asked whether it could come back and explain how to the lorries.',
]);
tell('disaster', 'duck bread', [
  'Bakers save the day, and most of {street}',
  'The bread went out, the duck went after it, and that was that. The bakers of {town} say they have never been thanked like this for yesterday’s loaves.',
]);
tell('disaster', 'duck afloat', [
  'New arrival on the water',
  'It is yellow, taller than the town hall would be, and has not stopped smiling. Boats have been asked to go round. People from {hood} have brought it a sandwich.',
]);
tell('disaster', 'duck egg', [
  'Egg',
  'It was there in the morning, beside the footprints. Nobody in {town} has a pan the size, and nobody on {street} wants to be the one to knock.',
]);
tell(
  'fire',
  'out',
  [
    'Fire on {street}, then no fire on {street}',
    'The brigade came, did what brigades do, and was offered tea by nine people at once.',
  ],
  [
    'Toaster helping with enquiries',
    'Firefighters soon had the blaze on {street} out. Nobody knows how it started, though everybody is looking at the toaster.',
  ],
  [
    'Brigade gets there in time',
    'The fire on {street} was put out before it had got going. Neighbours clapped. The crew pretended not to like it.',
  ],
  [
    'Smoke on {street} was somebody’s dinner, mostly',
    'The rest was a fire, and it is out. The crew finished the hoses, and then, after being asked twice, the pudding.',
  ],
  [
    'Fire out before kettle boiled',
    'That is how quick they were on {street}. Everyone then waited for the kettle.',
  ],
  [
    'Hose leaves {street} spotless',
    'It put the fire out first. Several neighbours have asked if the brigade could come back and do the windows.',
  ],
);
tell(
  'fire',
  'lost',
  [
    'Fire on {street}',
    '{Lost} burned down this month, and the {paper} is sorry for it. Neighbours have come round with blankets, soup and far too many cushions.',
  ],
  [
    '{street} to build again',
    '{Lost} went up in smoke in {month}. The lot will be cleared and built on. Until then the street is keeping a collection of saucepans, which has got out of hand.',
  ],
  [
    'After the fire, a whip-round',
    '{Lost} on and around {street} burned down. The tin went round {hood} and came back with money, three buttons and a very good drawing of a fire engine.',
  ],
  [
    '{street} rallies round',
    '{Lost} burned down in {month}. There have been so many offers of beds that people have had to be asked to form a queue to be kind.',
  ],
);
tell('fire', 'nostation', [
  'Wanted: fire station',
  'There was a fire on {street} this month, and {town}’s only answer to it was buckets. The mayor is asked to look at {street}, and then at the budget.',
]);
tell(
  'crime',
  'caught',
  [
    'Police catch somebody at it',
    'An officer near {street} asked what they thought they were doing. They did not have a good answer.',
  ],
  ['Crime stopped near {street}', 'The police have thanked the public. The public says it was the dog.'],
  [
    'Constable was behind the hedge all along',
    'A crime on {street} was stopped before it had properly begun. The hedge has been thanked in writing.',
  ],
  [
    'Not on {street}, you don’t',
    'Somebody tried it, and the police were already there. The whistle was heard as far away as {hood}, and much admired.',
  ],
  [
    'Thief returns to scene, as he had left his hat',
    'The police were trying it on. It all happened near {street}, and he has agreed that it was silly.',
  ],
  [
    'Quick work on {street}',
    'Police stopped a crime there this month. The officer says anybody would have done it, and has told everybody.',
  ],
);
tell(
  'crime',
  'loose',
  [
    'Light fingers in {hood}',
    'A crime near {street} went unanswered. If you are reading this and you have the bicycle, the front wheel needs oil.',
  ],
  [
    'Where was the constable?',
    'Not near {street}, which is where the crime was. Residents feel that a police station close by would help with the distance.',
  ],
  [
    'Gnome missing',
    'It was not the only thing to go from {street} this month while nobody was looking. The mayor could ask somebody to look.',
  ],
  [
    'Who has the wheelbarrow?',
    'It went from {street} one night in {month}, full. Its owner says that they can keep the wheelbarrow, but that there were eleven turnips in it, and Sunday is coming.',
  ],
  [
    'Shed on {street} lighter than it was',
    'Its owner knew at once: the door was open, and he could see the back of it for the first time in years.',
  ],
  [
    'Whistle wanted',
    'A crime on {street} went unanswered, though a neighbour did cough at it. The mayor is asked for somebody who can cough officially.',
  ],
);
tell(
  'complaint',
  'power',
  [
    '{town} by candlelight',
    '{Buildings} went without enough power this month. It was very romantic for an hour.',
  ],
  [
    'Lights go down in {hood}',
    'There was not enough electricity for {buildings}. Residents have asked the mayor for a power plant, or failing that, a very big torch.',
  ],
  [
    'Town discovers how dark it is at night',
    'With power short for {buildings}, many people went to bed at eight and say it was the best sleep in years. They would still like the power back.',
  ],
  [
    'Whole street plays cards',
    'With too little power for {buildings}, there was nothing else to do. {town} now has several very good players and one very bad loser.',
  ],
  [
    'Lamp waits',
    'It has been waiting since the start of {month}, along with everything else in {buildings} that has a plug on it.',
  ],
);
tell(
  'complaint',
  'water',
  [
    'Taps cough, then nothing',
    '{Buildings} were short of water this month. Tea is being rationed, which is every bit as serious as it sounds.',
  ],
  [
    'Bath night cancelled',
    'There was not enough water for {buildings}. The children have taken the news well. A new pump would be taken well by everyone else.',
  ],
  [
    'Shower lasts nine seconds',
    '{Buildings} had less water than they needed this month. People are asked to sing shorter songs.',
  ],
  [
    'Plumber asked if it is him',
    'It is not. There is simply not enough water for {buildings}, and he has gone home to lie down.',
  ],
);
tell(
  'complaint',
  'sewage',
  [
    'Drains: a short report',
    '{Buildings} had nowhere for it to go this month. The {paper} will not be printing the picture.',
  ],
  [
    'Mayor asked to breathe in',
    'The drains of {buildings} were backing up in {month}. The council was invited to come and see. It said it could tell from there.',
  ],
  [
    'Windows closed across {hood}',
    '{Buildings} had drains that would not drain this month. A treatment plant would be welcome, ideally before the warm weather.',
  ],
);
tell(
  'complaint',
  'bins',
  [
    'Bins still full',
    'Rubbish is piling up outside {buildings}. The gulls have written in to say how much they are enjoying {town}.',
  ],
  [
    'Bin day comes and goes',
    'It went without taking anything from {buildings}. More trucks would help. So, says one reader, would eating less melon.',
  ],
  [
    'Rubbish now has own view',
    'The heap outside {buildings} has reached the first-floor windows. One household has put a small flag on it.',
  ],
  [
    'Gull elected',
    'It sits on top of the bins of {buildings}, and nobody has the heart, or the shovel, to argue. The mayor is asked for a truck.',
  ],
);

// ——— Getting about, working, spending ———
tell(
  'traffic',
  'busy',
  [
    'Busiest street in {town}: {street}',
    'It carries {cars} cars a day. Most of them are going somewhere. The rest are looking for a place to turn round.',
  ],
  [
    '{cars} cars a day on {street}',
    'They were counted by a man on a folding chair. He says it was a lovely day out, and has asked whether anything else needs counting.',
  ],
  [
    'Crossing {street}: a guide',
    'It has {cars} cars a day and one gap. The gap is at ten past two. Please have your shopping ready.',
  ],
  [
    'Chicken seen beside {street}',
    'With {cars} cars a day going by, it has thought better of it. The {paper} did not like to ask why it wanted to.',
  ],
  [
    'Everybody goes by {street}',
    '{cars} cars a day, to be exact. If you live there and have lost your cat, it is on the other side, and it is going to be a while.',
  ],
  [
    '{street} hums',
    'It is the busiest street in {town}, with {cars} cars a day. People who live there say you stop noticing, and could you say that again?',
  ],
);
tell(
  'traffic',
  'slow',
  [
    'Getting to work now takes {minutes}',
    'That is the average, door to door. Commuters say it gives them time to think, mostly about another road.',
  ],
  [
    'Rush hour loses its rush',
    'It takes {minutes} on average to get to work in {town}. One driver has learned the harmonica. The car behind would like a bus.',
  ],
);
tell(
  'traffic',
  'quick',
  [
    '{minutes} to work, and nobody will stop mentioning it',
    'That is the average for {town}, door to door. It has left people without a decent excuse, and several have written in asking for one.',
  ],
  [
    'Commute too short for a whole song',
    'It takes {minutes} on average to get to work here. {town} knows the first half of a great many tunes.',
  ],
);
tell(
  'buses',
  '',
  [
    '{riders} trips a day by bus',
    'Regulars have begun to nod to each other. There is talk of a wave, but nobody wants to rush things.',
  ],
  [
    'Bus turns up',
    'It was the right one, too. {town}’s buses now carry {riders} trips a day, and most of them know where they are going.',
  ],
  [
    'Room for one more on top',
    'There is no top. Even so, {riders} trips a day are made on {town}’s buses, and somebody always gives up a seat.',
  ],
  [
    'Man on {street} catches bus by accident',
    'He was only waving. It took him to {hood}, which he liked. {town}’s buses now carry {riders} trips a day, not all of them meant.',
  ],
  [
    'Back seat of bus still best',
    'This has been looked into on {riders} trips a day. The front seat came second, and nobody can explain why anybody stands.',
  ],
);
tell(
  'jobs',
  'short',
  [
    'Work wanted',
    '{jobless} in {town} are looking for a job. A good many have excellent references from their mothers.',
  ],
  [
    'More hands than jobs',
    '{jobless} are out of work this month. The mayor is asked for somewhere with a door, a kettle and a wage behind it.',
  ],
  [
    '{town} has time on its hands',
    '{jobless} have nowhere to be on Monday. Every hedge has been cut, every shelf is up, and people have started on each other’s.',
  ],
  [
    'Card in window gets 200 replies',
    'It said “lost cat”. {jobless} are looking for work in {town}, and will look for a cat meanwhile.',
  ],
  [
    'Interview has 40 people in it',
    'It was held in the end on {street}, with everyone stood in a line. {jobless} still want work in {town}, and thirty-nine of them were very good.',
  ],
);
tell(
  'jobs',
  'hiring',
  [
    'Help wanted, {vacancies} times over',
    'That is how many jobs in {town} have nobody in them. Own hat preferred, but a hat can be found.',
  ],
  [
    'Bosses make own tea',
    'With {vacancies} jobs going spare, there is nobody else to do it. {town} could do with more homes for people who know where the sugar is.',
  ],
  [
    'Man promoted twice before lunch',
    'There was nobody else in. {town} has {vacancies} jobs with no one to do them, and he now runs the place he came to deliver to.',
  ],
);
tell(
  'visitors',
  '',
  [
    '{visitors} visitors a day',
    'The {paper} asked what had brought them to {town}. Most of them said the road.',
  ],
  [
    'Strangers on {street}, all smiling',
    '{town} now has {visitors} visitors a day. They stop in the middle of the pavement to look up, and residents have learned to flow round them.',
  ],
  [
    'Visitor asks way to {street}',
    'She was on it. {visitors} people a day now come to see {town}, and we would like to thank them for coming, and to say that it is behind you.',
  ],
  [
    '{town} is on a postcard',
    'It is a picture of {street}, taken from the good side. {visitors} visitors a day are holding it up to check.',
  ],
  [
    'Visitors delighted by bins',
    'And by the lamp posts, and by {street}. {visitors} of them come every day, and would like a photograph with anybody who has a dog.',
  ],
);
tell(
  'mood',
  'high',
  [
    '{mood} think the mayor is doing well',
    'The others were asked too, but they were carrying shopping at the time.',
  ],
  [
    'Whistling heard in {hood}',
    'It was cheerful and almost a tune. {mood} of residents approve of how {town} is run, and the {paper} puts the two together.',
  ],
  [
    '{town} in a good mood',
    'It has been put down to nothing in particular. {mood} of people approve of the mayor, who has been asked not to touch anything.',
  ],
  [
    'Mayor gets a wave',
    'It was from {street}, and it was the good sort. {mood} of residents approve, and a cake has been mentioned.',
  ],
);
tell(
  'mood',
  'low',
  [
    'Approval down to {mood}',
    'The mayor is advised to read the letters on this page, slowly, and then to imagine the ones we could not print.',
  ],
  [
    'Grumbling heard in {hood}',
    'It was low, steady and came from most of the houses. Only {mood} of residents approve of how {town} is run. The rest have made a list.',
  ],
  [
    'Mayor’s portrait turned to face wall',
    'Approval stands at {mood}. {town} is a forgiving place, and would start with the drains, the lights and a kind word.',
  ],
  [
    'Mayor’s ears burning',
    '{town} has been talking. Approval is {mood}, and people were quite specific. The letters on this page are a place to start.',
  ],
);
tell(
  'money',
  'profit',
  [
    'Council finds {amount}',
    'It was what was left at the end of {month} once everything had been paid for. The treasury holds {treasury}, in a box, under a heavier box.',
  ],
  [
    '{town} in the black',
    'The books show {amount} more than last month. The treasurer has asked to be photographed next to the good page.',
  ],
  [
    'Sums add up',
    '{town} took in {amount} more than it spent. The treasury has {treasury} in it, and is locked with a key that somebody definitely has.',
  ],
  [
    'Treasurer hums',
    'The council is {amount} better off than a month ago. Colleagues say the humming is the same four notes, but that they can live with it.',
  ],
  [
    'Money left over, council checks again',
    'There is still {amount} more than there was. {town} has asked if it may have a bench, and been told “perhaps”, which is how benches start.',
  ],
  [
    'A good month for the big jar',
    '{amount} went into it, and it now holds {treasury}. The mayor has been seen patting the lid.',
  ],
);
tell(
  'money',
  'loss',
  [
    '{amount} goes out, is not expected back',
    '{town} spent more than it took in {month}. The treasury is down to {treasury}, and the good biscuits are off.',
  ],
  [
    'Treasurer counts it twice',
    'It came to {treasury} both times, which is {amount} less than last month. The treasurer has asked if there is anything else to count.',
  ],
  [
    'Where did {amount} go?',
    'Out, mainly. The mayor can show you what it was spent on, and will, at length, with an arm round your shoulder. The treasury holds {treasury}.',
  ],
  [
    'Treasurer asks who had {amount}',
    'Everyone looked at the mayor, who looked at something new and shiny in {hood}. There is {treasury} left.',
  ],
  [
    'Purse lighter',
    'By {amount}, since you ask. {treasury} remains, and the council has gone back to using both sides of the paper.',
  ],
);
tell(
  'money',
  'broke',
  [
    'Treasury empty; echo pleasant',
    'The council’s money ran out this month. The mayor has been given a chair, a cup of tea and the budget, in that order.',
  ],
  [
    'Council down the back of the sofa',
    'It is looking for money, having run out of the other sort. Residents are asked to be patient, and not to send buttons.',
  ],
);
tell('money', 'rich', [
  'Treasury passes {mark}',
  'It now holds {treasury}. Ideas for spending it have come in from all over {town}, and each of them was about the sender’s own street.',
]);
tell(
  'money',
  'borrowed',
  ['Mayor borrows {amount}', 'The bank asked what it was for. The mayor waved an arm at {town} in general.'],
  [
    'Bank lends {town} {amount}',
    'It has to be given back, which some at the council had not realised. A calendar has been bought.',
  ],
);
tell('money', 'repaid', [
  'Loan paid off',
  'The bank sent a card. It had a picture of a boat on it, and the words “do think of us again”.',
]);
tell(
  'money',
  'taxup',
  [
    'Taxes up',
    'The mayor has raised them. {town} made the usual noise, and then went to look for its reading glasses and last year’s bill.',
  ],
  [
    'New tax bill a page-turner',
    'Rates have gone up, and residents say they could not put it down, though they had wanted to.',
  ],
);
tell('money', 'taxdown', [
  'Taxes down',
  'The mayor has cut them. Residents are checking the small print, the back of the page, and the envelope.',
]);
tell(
  'policy',
  'on',
  [
    'It’s official: {policy}',
    'The council has brought it in. A leaflet has been printed, and a second leaflet explaining the first.',
  ],
  [
    'New for {town}: {policy}',
    'It is now in force. Residents have read about it carefully, and agree that somebody should do it.',
  ],
);
tell('policy', 'freeTransit', [
  'Buses now free',
  'Passengers still queue, pat their pockets and look worried. The drivers say it would not be the same without it.',
]);
tell('policy', 'neighbourhoodWatch', [
  'Neighbours to watch neighbours',
  'They were doing it already, but now there is a badge.',
]);
tell('policy', 'recycling', [
  'Four bins each',
  'The recycling scheme has begun. {town} is divided over yoghurt pots, but is expected to come through it.',
]);
tell('policy', 'off', [
  'Council drops “{policy}”',
  'It has been ended. Leaflets may be handed in, and will be made into other leaflets.',
]);
tell(
  'deal',
  'buy',
  [
    '{neighbour} to sell us {goods}',
    'The deal was signed on the bonnet of a car, halfway. Both sides went home saying they had got the better of it.',
  ],
  [
    '{town} shakes hands with {neighbour}',
    'From this month we buy {goods} from them. The handshake went on a little long, as each was waiting for the other to stop.',
  ],
);
tell(
  'deal',
  'sell',
  [
    '{neighbour} wants our {goods}',
    'They have agreed to buy it from {town}. It is the same {goods} we have always had, but we have started to look at it differently.',
  ],
  [
    'Sold: {goods}, to {neighbour}',
    'The first of it has gone over the border. {neighbour} says it is very good, and {town} is trying not to look surprised.',
  ],
);
tell('deal', 'rubbish', [
  '{neighbour} to take our rubbish',
  'We are paying them to. {town} waved it off from the kerb, and one or two people were seen to change their minds about a lamp.',
]);
tell('deal', 'theirs', [
  '{town} to take {neighbour}’s rubbish',
  'They are paying us to. Early reports say they throw away some very nice chairs.',
]);
tell(
  'neighbour',
  'smaller',
  [
    '{neighbour} has {theirs} people',
    'We have {residents}. The {paper} mentions this only in passing, and only in large type.',
  ],
  [
    'Letter from {neighbour}',
    'It asks how {town} does it. {neighbour} has {theirs} residents to our {residents}. We have written back to say that we just get up early.',
  ],
  [
    '{neighbour} sends its best',
    'It sent all {theirs} of them, or it felt like it. They were very nice, and left before the washing-up.',
  ],
  [
    'Friendly match with {neighbour}',
    'They have {theirs} people to pick from and we have {residents}, so we lent them some. We lost.',
  ],
);
tell(
  'neighbour',
  'bigger',
  [
    '{neighbour} is bigger than us',
    'It has {theirs} residents to our {residents}. It is understood, though, that their newspaper is not as good.',
  ],
  [
    'Postcard from {neighbour}',
    'It says that all {theirs} of them are having a lovely {month}. It does not ask how ours is, which has been noted.',
  ],
  [
    '{neighbour} can see us from there',
    'It says so on a sign. It has {theirs} people and we have {residents}, but we have the sign facing the other way now, and it is up to them.',
  ],
  [
    'Visit to {neighbour}: a report',
    'It is very big. There are {theirs} of them. Our reporter got lost twice, was given directions by eleven people, and would like to go again.',
  ],
);

// ——— The mayor and the vote ———
tell(
  'election',
  'campaign',
  [
    'Election in six months; babies warned',
    'Kissing is expected. The mayor may make two promises, and voters will be keeping the receipts.',
  ],
  [
    'Vote on the way',
    'It is half a year off, and already the mayor has been seen shaking hands with a gate. Two promises may be made. {town} remembers promises.',
  ],
  [
    'Mayor suddenly interested in {street}',
    'It is six months to the election. The mayor has asked after three people’s knees, and got two of them right.',
  ],
);
tell(
  'election',
  'won',
  [
    'Mayor back, with {share} of the vote',
    'The mayor thanked the voters, the counters and the chair, in that order, and then stood on the chair. The region is sending a grant, which will be counted twice.',
  ],
  [
    '{town} votes to carry on',
    'The mayor took {share} of the vote. The rest was shared among other people and, on one paper, a drawing of a duck.',
  ],
  [
    'Same mayor, same hat',
    'With {share} of the vote, nothing changes at the council but the calendar. The kettle was on before the last box had been counted.',
  ],
);
tell(
  'election',
  'lost',
  [
    'Voters give mayor a talking-to',
    'Only {share} backed the mayor. The council has shut the tax dial in a drawer for a year, and will not say which drawer.',
  ],
  [
    '{share}: not enough, say people who can count',
    'The mayor stays, on a short lead. For a year the council will say no to higher taxes and to new loans, and it is looking forward to it.',
  ],
  [
    'Mayor hears from {town}',
    'It was {share} for and the rest against. The mayor has gone for a walk through {hood}, and people have been very nice about it, which made it worse.',
  ],
);

// ——— Seasons and weather ———
tell(
  'season',
  'spring',
  [
    'Spring arrives, late, holding flowers',
    'Buds have been seen in {hood}. Coats are being worn open by the brave, and done up again by the sensible.',
  ],
  [
    'First lawnmower of the year',
    'It was heard in {hood} at an hour that has upset people. By lunchtime there were four of them.',
  ],
  [
    'Spring cleaning begins',
    '{town} has opened its windows. Several things thought lost have been found, and several others have been put where nobody will ever look.',
  ],
  [
    'Lambs reported',
    'They are not in {town}, but somebody has been to see them, and has pictures, and is going round {hood} with them now.',
  ],
  ['{town} takes off one layer', 'It then put it back on. Spring is here, but not all of it.'],
);
tell(
  'season',
  'summer',
  ['Summer declared open', 'Shorts are out. The {paper} asks everybody to remain calm.'],
  [
    'Ice cream van heard, not found',
    'The tune has been going round {hood} since the first of the month. Children holding coins have formed search parties.',
  ],
  [
    'Shade now standing room only',
    'Summer is here. Residents of {town} are asked to share what shade there is and, where they can, to bring their own.',
  ],
  [
    'Bees back, busy',
    'They have been seen in {hood}. They would not stop to talk to the {paper}, which respects that.',
  ],
  [
    'Paddling pools: an apology',
    'The {paper} said that they were for children. {street} has shown that this is not so.',
  ],
);
tell(
  'season',
  'autumn',
  ['Leaves come down by themselves', 'The council had put money by for it, and is delighted.'],
  ['Autumn: soup', 'Soup is back. {hood} had it first, and would like that written down.'],
  [
    '{town} goes orange',
    'The trees turned this month, all but one, which is thinking about it. Conkers are changing hands.',
  ],
  ['Bonfire smell noted in {hood}', 'No bonfire was found. It is thought to be the time of year.'],
  ['First conker falls on somebody’s hat', 'It was a good hat, on {street}. Autumn is now official.'],
);
tell(
  'season',
  'winter',
  [
    'Winter lets itself in',
    'It came under the door in {hood}. Residents have met it with a rolled-up towel.',
  ],
  ['Big coat season opens', 'Gloves are being bought in pairs, and lost in ones.'],
  [
    'Dark by teatime',
    'Teatime has offered to move. Street lamps across {town} have been put on the longer shift.',
  ],
  [
    '{hood} can see its breath',
    'People have been doing dragons at the bus stop, including some who are nearly sixty.',
  ],
  [
    'Robin on {street} has regular table',
    'He comes at eight, at one and at four, and has let it be known about the crumbs.',
  ],
);
tell(
  'weather',
  'storm',
  ['Thunder: a review', 'Loud, a bit long in the middle, strong ending. Three stars.'],
  [
    'Storm passes over, takes some hats',
    'Thunder was heard right across {town}, and a number of hats were last seen heading for {hood}. They may be collected when they stop.',
  ],
  [
    'Puddle on {street} is best yet',
    'The storm had filled it by morning. It has been jumped in, sailed on and, in one case, drunk from, by a dog who has done it before.',
  ],
  [
    'Umbrella last seen going up',
    'The storm took it from outside a house on {street}. Its owner would like it back, but not in the same way.',
  ],
  [
    'Lightning: {town} lit from above',
    'For a moment you could see every house in {hood}, and who still had their Christmas lights up.',
  ],
);
tell(
  'weather',
  'snow',
  [
    'Snowman on {street} refuses to give name',
    'He has a carrot, two buttons and nothing to say. Neighbours feel this is about right for the time of year.',
  ],
  [
    'Snow falls; {town} goes quiet, then sideways',
    'Getting along {street} is now mostly a matter of opinion. The children have never been so easy to get out of bed.',
  ],
  [
    'Snowball lands on {paper}',
    'It came in through the office window with a note, which had run. If it was a letter to the editor, please send it again in something dry.',
  ],
  [
    'Sledge overtakes bus',
    'It was going downhill at the time, and so was the bus. Snow is lying all over {town}, and nobody under twelve has a complaint to make.',
  ],
  [
    'Path cleared to wrong door',
    'Somebody kind on {street} was out with a shovel before it was light. The {paper} knows who it was, and so does the man next door to the person it was for.',
  ],
);
tell(
  'weather',
  'heat',
  ['Too hot to write a long story', 'It was {high}. That is the story.'],
  [
    'Heatwave: {town} moves slowly, in the shade',
    'It got to {high}. The {paper} was bought in record numbers, mostly as something to wave.',
  ],
  [
    '{high}, and that was in the fridge',
    'It was not, but it felt like it. Dogs on {street} have given up chasing things, and now just send them a look.',
  ],
  [
    'Butter: a warning',
    'It was {high} in {town} this month. If you have left any out, it is now on the floor, and it is quicker than you.',
  ],
);
tell(
  'weather',
  'fog',
  [
    'Fog: {town} presumed still there',
    'Our reporter walked the length of {street} and could not say what was on it. It is thought to be the usual things.',
  ],
  [
    'Fog makes new friends',
    'Several people said good morning to a post box on {street}. The post box was very decent about it.',
  ],
  [
    'Visibility poor, says somebody',
    'We could not see who. {town} was in fog for a good part of {month}, and one or two people are still holding the wrong hand.',
  ],
);
tell(
  'weather',
  'rain',
  [
    'Wet month ends, drips',
    'It rained on {town}, stopped to admire the effect, and rained again. The ducks have asked if it can be made permanent.',
  ],
  [
    'Rain: the full list',
    'It rained on {street}, on {hood}, on everywhere else, and down the back of the neck.',
  ],
  [
    'Dry spell lasts eleven minutes',
    'Washing was got out on {street}, and got in. The {paper} salutes everybody who tried.',
  ],
  [
    'Drip in {paper} office has own bucket',
    'And its own chair, and a small mug. The rain came down for most of {month}, and it seemed rude not to make a fuss of it.',
  ],
  [
    'Wellingtons outnumber shoes',
    'It was that sort of {month}. The puddle at the end of {street} has been given right of way.',
  ],
);

// ——— War ———
tell(
  'war',
  'repelled',
  [
    '{neighbour} comes round, goes home',
    'Its raid on {town} was beaten off. It left a tank or two behind, which will be returned as soon as somebody finds the form.',
  ],
  [
    'Not today, {neighbour}',
    'The defences saw the raid off. Everybody came out to have a look, and then a chat, and then it was more or less a street party.',
  ],
  [
    'Raid ends early',
    '{neighbour} had come for the day and left before lunch. {town} has kept the sandwiches.',
  ],
);
tell(
  'war',
  'raided',
  [
    '{neighbour} leaves a mess',
    'Its raiders got through and broke things before they went. Crews are putting them back up, and this time they are writing down where everything goes.',
  ],
  [
    '{town} sweeps up',
    'The raid from {neighbour} has gone home. The dustpans are out, the lots will be built on again, and the kettle did not stop once.',
  ],
  [
    'Bricks, some used',
    '{town} has a good many of them after {neighbour}’s raid, and volunteers are cleaning them for next time they are needed, which is Monday.',
  ],
);
tell(
  'war',
  'away',
  [
    'Our force pays {neighbour} a visit',
    'It knocked, nobody came, and it knocked harder. The units are on their way back, and have been asked to wipe their tracks.',
  ],
  [
    'Postcards from {neighbour}',
    'Our force got what it went for, and did not stay for the view. {town} is putting the tea on for it.',
  ],
);
tell(
  'war',
  'awaylost',
  [
    'Force home early from {neighbour}',
    'It was not the welcome they had planned for. {town} turned out to clap them in anyway, and nobody has asked about the dent.',
  ],
  [
    '{neighbour} not in the mood',
    'Our force was sent home. The mechanics say it will all hammer out, and that they have a bigger hammer.',
  ],
);
tell(
  'war',
  'declared',
  [
    '{neighbour} declares war',
    'The letter was short, and had a spelling mistake in it. The war room’s lights are on all night, and the house opposite would like a word about that too.',
  ],
  [
    'War with {neighbour}',
    'It is official. {town} is asked to know where its nearest shelter is, and its torch, and to go on saying good morning.',
  ],
);
tell(
  'war',
  'peace',
  [
    'Peace with {neighbour}',
    'It was signed this month, with a borrowed pen. {town} rang every bell it had, and one of the bicycles.',
  ],
  [
    'That’s that, then',
    '{town} and {neighbour} have stopped fighting. Both sides have agreed that it was a lot of noise, and to say no more about the gnome.',
  ],
  [
    'War ends; {hood} hangs out washing',
    'It had been waiting for a dry day and a quiet one. {neighbour} is said to be doing the same. You can nearly see each other’s sheets.',
  ],
);
tell(
  'war',
  'talk',
  [
    'From the war room',
    '{line}. The {paper} prints this just as it was given to us, and has taken out only the shouting.',
  ],
  ['Diplomats seen running', '{line}. The rest is being kept quiet, except by the man who told us.'],
  ['Notes passed over the border', '{line}. It was all done on very good paper.'],
);

// ——— The atom bomb. The {paper} doesn’t joke about it. ———
tell('atom', 'hit', [
  '{town} picks itself up',
  'An atom bomb from {neighbour} has fallen on the city. Everybody who is still here is looking after somebody. If you need a bed, knock on any door. If you have one, leave the light on.',
]);
tell('atom', 'stopped', [
  'The dome held',
  '{neighbour} sent an atom bomb. It got as far as the dome, and no further. People stood in the road for a long time afterwards, not saying much, holding hands with whoever was nearest.',
]);
tell('atom', 'ready', [
  'The city has built an atom bomb',
  'The {paper} has nothing funny to say about it, and hopes that it stays in its box.',
]);
tell('atom', 'fired', [
  'The city has used the bomb',
  'It was aimed at {neighbour}. There are no small stories to go with this one.',
]);
tell('atom', 'winter', [
  'A long winter begins',
  'The sky is grey, and will be for some years. Coats may be borrowed from anybody who has two. Nobody in {town} is to be cold on their own.',
]);
tell('atom', 'rival', [
  'Word from over the border',
  '{line}. The {paper} would much rather be writing about pigeons.',
]);

// ——— People the player follows ———
// (In a small way: `!lead`, the top of the page is for the town.)
tell(
  'person',
  '!lead',
  ['News of {name}', '{line} Anybody who knows {name} is asked not to make a fuss.'],
  ['Round our way: {name}', '{line} The {paper} had it from three people before breakfast.'],
  ['{name}: an update', '{line} That is all we know, and we stood outside for some time.'],
  ['A word from {name}', '{line} We had asked about the drains, but took this down instead.'],
  ['{name} speaks', '{line} The {paper} asked {name} for more, and was given a biscuit.'],
  ['Overheard, and written down', '{line} It was {name} who said it, and who thought that we had gone.'],
  [
    '{name}, everybody',
    '{line} Readers who would like to hear more are asked to form a queue. There is no need for one, but {name} would love it.',
  ],
  [
    'Seen and heard',
    '{line} {name} has been told that this would be in the paper, and has bought four copies.',
  ],
);

// ——— Festivals, match days, the water, the new lands and the sticker book ———
for (const [kind, when, ...words] of LIFE_STORIES) tell(kind, when, ...words);
