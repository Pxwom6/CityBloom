/**
 * What a building, a road or a stop does, in one short line, for its button's card (a mouse over it, or a
 * finger held on it). A blurb that is short already stands as it is; the longer ones are cut to the point here.
 */
export const CHOICE_WORDS: Readonly<Record<string, string>> = {
  sunfield: 'The region’s great work: every city that pays into it shares its power.',
  pump: 'Draws clean water from the ground: more where the ground water map is darkest.',
  outflow: 'Cheap: pipes sewage into the water, and fouls it nearby.',
  septic: 'Takes a hamlet’s sewage anywhere. Small, and it taints the ground nearby.',
  works: 'Sends out ploughs to clear snow from the roads within about 3 km.',
  university: 'Higher education for the whole city: graduates bring high-tech industry.',
  skyneedle: 'An observation tower with a restaurant on top. Draws 2,000 visitors a day.',
  freighthub: 'Ships the city’s goods out: income from every industrial job.',
  airport: 'Flies visitors in: more tourists and busier shops. Loud along its runway.',
  seaport: 'Ships the city’s goods and brings visitors. Its back must stand in deep water.',
  oremine: 'Digs ore out of a deposit and sells it to the region.',
  oilwell: 'Pumps oil from a field and sells it to the region.',
  techpark: 'Labs that help high-tech industry grow and earn licence fees.',
  busdepot: 'Runs buses round the bus stops you place. Riders leave their cars at home.',
  tramdepot: 'Runs trams round the tram stops on its tracks. Stands on a road with track.',
  station: 'Stands by a railway. Two or more on one track run a train line.',
  raillink: 'Joins the city to the regional railway, on its west edge.',
  railfreight: 'Loads goods onto trains, and takes lorries off the highway.',
  ferrypier: 'Boats run between the piers on one stretch of water. Its far end stands in the water.',
  marina: 'Berths for sailing boats: brings visitors on fine days.',
  fishingpier: 'A place to fish: lifts moods nearby and brings a few visitors.',
  militaryhq: 'Opens the war room and the other military buildings.',
  shelter: 'Residents nearby wait out a raid here.',
  bunker: 'Holds off ground forces on its own.',
  vehicledepot: 'Builds and keeps tanks, artillery and trucks.',
  antiair: 'Shoots at planes, helicopters and drones overhead.',
  coastalgun: 'Keeps warships away. Stands on the shore, its back to the water.',
  armsfactory: 'Makes munitions, and speeds up the training of vehicles by a quarter.',
  provingground: 'Exercises here keep the whole force ready.',
  airfield: 'Trains and keeps planes, helicopters and drones. Very loud.',
  navalyard: 'Builds and keeps the navy. Its back must stand in deep water.',
  militarylab: 'Researches weapons. A city runs three at most.',
  spyagency: 'Sends agents to look round rivals’ towns, and catches their spies.',
  interceptor: 'Knocks shells and bombs out of the air, and shoots at aircraft.',
  shieldgen: 'In a battle, buildings within 300 m stand twice as much.',
  domeshield: 'Soaks one battle’s blows for the whole city, then charges for ten months.',
  blackouttower: 'Cuts a rival’s power, radar and maps for twelve hours.',
  expressgate: 'Sends a force anywhere in the region within the hour.',
  enrichment: 'Turns a nuclear plant’s power into fuel for the atom bomb, in plain sight.',
  atomsilo: 'Where the atom bomb is built, kept and launched from.',
  stadium: 'A 30,000-seat bowl for the home team. Match days fill the roads around it.',
  launchsite: 'A launch pad and tower: satellites built here fly from here.',
  helioarray: 'Mirrors round a tall tower: clean power for a whole city, day and night.',
  gardenexpo: 'A world fair of gardens that stays as a park the region visits.',
  convention: 'Halls for trade fairs: business visitors all year.',
  motorway: 'Four fast lanes with no junctions: join it with ramps.',
  rail: 'Two tracks for trains, on gentle slopes and wide bends.',
  zoosnacks: 'Ice cream and hot chips. Visitors spend more: one stall for every four enclosures.',
};

/** The most a card's line may hold: two lines of it on a phone. */
export const CHOICE_WORDS_MOST = 90;

/** What it does, in a line. */
export function doesWhat(d: { id: string; blurb: string }): string {
  return CHOICE_WORDS[d.id] ?? d.blurb;
}
