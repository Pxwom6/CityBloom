/**
 * Who a clicked car or walker is and what they are up to, by the trip they are a sample of (the inspector's two
 * lines). Half of those on the road are on the way back, and say so: "Walking to the shops" over somebody going
 * home with their shopping was the first thing a stranger read.
 */
type Words = [title: string, there: string, back: string];

const DRIVING: Record<string, Words> = {
  work: ['Commuter', 'Driving to work', 'Heading home from work'],
  shop: ['Shopper', 'Off to the shops', 'Heading home from the shops'],
  freight: ['Delivery truck', 'Taking goods from industry to a shop', 'Going back for more goods, unloaded'],
  export: ['Export truck', 'Taking goods out to the region', 'Back from the region, unloaded'],
  import: ['Import truck', 'Bringing goods in from the region', 'Going back to the region, unloaded'],
  incommute: [
    'Commuter from out of town',
    'Driving in from a neighbouring town to work',
    'Driving home to a neighbouring town from work',
  ],
  outcommute: ['Commuter', 'Driving out to work in a neighbouring town', 'Heading home from work'],
  regionshop: [
    'Shopper from out of town',
    'Driving in from a neighbouring town to the shops',
    'Driving home to a neighbouring town from the shops',
  ],
  visit: ['Visitor', 'Off to see the sights', 'Heading home from a day out'],
};

const WALKING: Record<string, Words> = {
  work: ['Pedestrian', 'Walking to work', 'Walking home from work'],
  shop: ['Pedestrian', 'Walking to the shops', 'Walking home from the shops'],
};

/** Goods that go on by something else: by the station or the port at the trip's far end. */
const ON_BY: Record<'rail' | 'sea' | 'van', Record<string, Words>> = {
  rail: {
    export: [
      'Export truck',
      'Taking goods to the rail freight terminal, to go on by train',
      'Back from the rail freight terminal, unloaded',
    ],
    import: [
      'Import truck',
      'Bringing goods off the train at the rail freight terminal',
      'Going back to the rail freight terminal, unloaded',
    ],
  },
  sea: {
    export: [
      'Export truck',
      'Taking goods to the seaport, to go on by ship',
      'Back from the seaport, unloaded',
    ],
    import: [
      'Import truck',
      'Bringing goods off a ship at the seaport',
      'Going back to the seaport, unloaded',
    ],
  },
  // (Goods cross on the ferry in vans, City Life.)
  van: Object.fromEntries(
    ['freight', 'export', 'import'].map((p): [string, Words] => [
      p,
      ['Delivery van', 'Taking goods between the town and its shops', 'Going back for more goods, unloaded'],
    ]),
  ),
};

export function tripWords(
  purpose: string,
  o: { walker?: boolean; back?: boolean; by?: keyof typeof ON_BY | null } = {},
): [title: string, what: string] {
  const words = (o.by && ON_BY[o.by][purpose]) || (o.walker ? WALKING : DRIVING)[purpose];
  return words ? [words[0], words[o.back ? 2 : 1]] : ['Vehicle', ''];
}
