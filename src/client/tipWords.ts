/**
 * What each tip is about in a few words, and what a phone's small card says of it: a line or two, with the whole
 * tip a tap away (`TIPS` in tutorial.ts; `TipCard`). The owner's phone: a tip of five long lines covered a third
 * of the city.
 */
export const TIP_WORDS: Readonly<Record<string, { title: string; short: string }>> = {
  shared: {
    title: 'A shared city',
    short: 'Everyone builds on one map and one budget. The room button shows who is here.',
  },
  sharedRegion: {
    title: 'A shared region',
    short: 'Friends’ cities are your neighbours now. Trade and visit from the Region panel.',
  },
  sharedHost: {
    title: 'You are the host',
    short: 'The room button locks the room and sets what each player may do.',
  },
  rivals: {
    title: 'You have rivals',
    short: 'The towns nearby are arming. Build a military HQ from the Military row.',
  },
  warRoom: {
    title: 'The war room',
    short: 'Your forces, stores and research are in it. Train units at a barracks or a depot.',
  },
  raidComing: {
    title: 'A raid is coming',
    short: 'The red countdown says when. Your guns and units fight on their own.',
  },
  sendForce: {
    title: 'Send a force',
    short: 'The war room’s Send tab picks the town, the target and the units.',
  },
  diplomacy: {
    title: 'Diplomacy',
    short: 'Proposals, wars and treaties are in the war room’s Diplomacy tab.',
  },
  regionWarOff: {
    title: 'Peace in the region',
    short: 'As the host you can turn war on, and off again, in the Region panel.',
  },
  friendsAtWar: {
    title: 'War is on',
    short: 'To take on a friend: the war room, Diplomacy, then Declare war.',
  },
  friendWar: {
    title: 'At war with a friend',
    short: 'It opens two minutes after it is declared. A side that falls to −60 gives up.',
  },
  liveBattle: {
    title: 'A live battle',
    short: 'You both command. Open the battle map, choose units and give them an order.',
  },
  friendPeace: {
    title: 'Making peace',
    short: 'In the Diplomacy tab press Offer terms. Ask before the score reaches −60.',
  },
  friendTreaty: {
    title: 'A treaty',
    short: 'It waits a day for an answer. Breaking a pact early costs your good name.',
  },
  friendVassal: {
    title: 'Vassals',
    short: 'A vassal pays a fifth of its taxes a month, until it wins its freedom.',
  },
  research: {
    title: 'Weapons research',
    short: 'Queue up to four in the war room’s Research tab. Each is paid for as it starts.',
  },
  trial: {
    title: 'A prototype',
    short: 'Try it at a proving ground first. Once it passes, train it as any other.',
  },
  spinoff: {
    title: 'Research at home',
    short: 'Some of it helps the whole city: better fire engines, for one.',
  },
  intelligence: {
    title: 'Your spies',
    short: 'Send agents from the Intelligence tab. A caught one costs your good name.',
  },
  superweapon: {
    title: 'Superweapons',
    short: 'Each branch ends in one. They need a research park, and time to wind up again.',
  },
  dome: { title: 'The dome shield', short: 'It charges for ten months, then soaks the blows of one battle.' },
  blackout: { title: 'A blackout', short: 'Power falters and the radar is quiet until it ends.' },
  incident: {
    title: 'A spy was caught',
    short: 'Yours costs you your good name. Theirs gives you cause for a war.',
  },
  trade: {
    title: 'Money to spare?',
    short: 'The war room’s Trade tab buys a share of a neighbour’s industry, paid monthly.',
  },
  weariness: {
    title: 'Tired of war',
    short: 'A long war costs approval, and homes grow less. Peace lets it fade.',
  },
  sanctioned: {
    title: 'Sanctions',
    short: 'A neighbour has stopped trading with you. The Trade tab says why.',
  },
  atomRace: {
    title: 'A race for the bomb',
    short: 'Someone is enriching fuel. The Bomb tab shows how far each city has got.',
  },
  atomReady: {
    title: 'Your bomb is ready',
    short: 'Holding it keeps wars away. The Bomb tab says what using it costs.',
  },
  atomLaunch: {
    title: 'A launch is near',
    short: 'You can still call it off, from the Bomb tab, until the bar is full.',
  },
  atomInbound: {
    title: 'A bomb is coming',
    short: 'A charged dome shield stops it. The shelters take in people nearby.',
  },
  atomFallout: {
    title: 'Fallout',
    short: 'Red ground on the Fallout map is closed for years. The Bomb tab hires clean-up crews.',
  },
  atomWinter: {
    title: 'A nuclear winter',
    short: 'Six cold, dim years. Keep ploughs, power and heating ready.',
  },
  noPower: {
    title: 'No power',
    short: 'Some buildings have none. Build a power plant beside a joined-up road.',
  },
  noWater: {
    title: 'No water',
    short: 'Some buildings have none. Place a water pump beside a joined-up road.',
  },
  noSewage: {
    title: 'Nowhere for sewage',
    short: 'Place septic tanks by a road, away from homes and pumps.',
  },
  money: { title: 'Losing money', short: 'Raise taxes a little in the budget, or fund services less.' },
  jobs: { title: 'Out of work', short: 'Zone shops or industry, joined up by road.' },
  abandoned: { title: 'Abandoned', short: 'A building stands empty. Tap it to see why.' },
  services: { title: 'Time for services', short: 'The town needs a fire station, police and a clinic.' },
  traffic: {
    title: 'Long commutes',
    short: 'The Traffic map shows the busiest roads. Add a street beside one, or a bus line.',
  },
  junctions: {
    title: 'A jammed junction',
    short: 'A roundabout passes far more cars: Roads, then Roundabout.',
  },
  cityHighway: {
    title: 'City highways',
    short: 'Four fast lanes, joined by ramps, to take traffic round the town.',
  },
  rail: {
    title: 'Trams and trains',
    short: 'Lay tram track along busy streets, or a railway with two stations.',
  },
  region: {
    title: 'Your neighbours',
    short: 'They trade power, water and garbage with you: see the Region panel.',
  },
  terrain: {
    title: 'Shaping the ground',
    short: 'Level a hillside before you build on it, and more lots will fit.',
  },
  airport: {
    title: 'An airport',
    short: 'It brings visitors, and noise along its runway. Check the Noise map.',
  },
  snow: { title: 'Snow', short: 'It slows every car. A public works depot sends out ploughs.' },
  winter: { title: 'Winter is coming', short: 'Heating needs more power. The advisors say how much.' },
  heat: { title: 'A heatwave', short: 'Homes use more power and water, and ground pumps give less.' },
  districts: { title: 'Districts', short: 'Paint a part of the city, and give it policies of its own.' },
  raillink: {
    title: 'No railway yet',
    short: 'Place a Regional rail link (Transit) on the west edge of the map.',
  },
  railway: { title: 'Railways', short: 'They need gentle slopes and wide bends. Stations face the track.' },
  earthworks: {
    title: 'Building on hills',
    short: 'Red is too steep. A longer, winding road is cheaper to dig.',
  },
  trackpad: { title: 'Your trackpad', short: 'Swipe with two fingers to pan, and pinch to zoom.' },
  milestone: { title: 'Something new', short: 'New buildings and policies: the City panel lists them.' },
  history: { title: 'City history', short: 'Two years of money, jobs and crime, month by month.' },
  photo: { title: 'Photo mode', short: 'A town worth a picture: More, then Photo.' },
  projects: {
    title: 'Big projects',
    short: 'A stadium, a solar tower and more, built in stages and paid as they go.',
  },
  people: {
    title: 'Everybody has a name',
    short: 'Tap a home or somebody in the street, and press Follow to read their diary.',
  },
  paper: { title: 'Your town’s paper', short: 'It comes out every month, and prints only what happened.' },
  festivals: {
    title: 'Time to celebrate',
    short: 'Choose a festival in the City panel. It comes round every year.',
  },
  team: {
    title: 'Your team',
    short: 'It plays six times a year. Back it in the Festivals tab and it plays better.',
  },
  nextIsland: {
    title: 'The next island',
    short: 'Run a road down to each shore for a ferry pier, or build a bridge.',
  },
  desertOil: {
    title: 'Oil under the sand',
    short: 'Take an oil well to the darkest blue: it says what it would pay a month.',
  },
  ferry: {
    title: 'A second pier',
    short: 'Build another on the same water, and the boats start by themselves.',
  },
  beach: { title: 'Your beach is open', short: 'It fills on dry, warm days. Keep dirty water away from it.' },
  desertWater: {
    title: 'Water in a desert',
    short: 'A river pump on the bank gives as much as several ground pumps.',
  },
  reportProblem: {
    title: 'Something wrong?',
    short: 'Pause, then Report a problem, sends the game’s maker a note.',
  },
  timelapse: {
    title: 'Your city’s film',
    short: 'City history, then Make timelapse, turns its years into a video.',
  },
  paints: {
    title: 'Colours for your town',
    short: 'Try one on in the City panel, under Paint. It’s free.',
  },
  nearLimit: {
    title: 'Nearly used up',
    short: 'Power, water or sewage: the advisors say which. Build more before you zone more.',
  },
  loan: {
    title: 'Short of money?',
    short: 'A loan builds it now, and is paid back a little every month.',
  },
  parkOpens: {
    title: 'Room for a theme park',
    short: 'A thousand people! Lay out a theme park, draw a rollercoaster, and go down to ride it.',
  },
  stepDown: {
    title: 'Go down there',
    short: 'Tap Walk: stroll, drive any car, go in at any door.',
  },
  goInside: {
    title: 'You can go in',
    short: 'Tap Go inside and have a look round.',
  },
  mateWalk: {
    title: 'A friend is here',
    short: 'Meet in the street: race, or play hide and seek.',
  },
  dressUp: {
    title: 'Dress up your town',
    short: 'Lights, pumpkins or bunting: City, Paint, Dressing up.',
  },
  challenge: {
    title: 'This week’s challenge',
    short: 'The same map and goals for everyone. Post your score when you are done.',
  },
  challengeFriends: {
    title: 'A board for friends',
    short: 'On the challenge screen: Friends, then Make a group.',
  },
};
