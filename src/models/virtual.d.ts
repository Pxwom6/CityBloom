/** The URL of the packed hand-made models file (scripts/vite-models.ts). */
declare module 'virtual:citybloom-models' {
  const url: string;
  export default url;
}

/** The URL of the kit buildings' recipes (scripts/vite-models.ts), or nothing when the build has none. */
declare module 'virtual:citybloom-designs' {
  const url: string;
  export default url;
}

/** The URL of the war models file (phase 5; scripts/vite-models.ts), fetched only in a city with war on. */
declare module 'virtual:citybloom-war-models' {
  const url: string;
  export default url;
}

/** Every design's doors, and what it is called (scripts/vite-models.ts), for the street view's own late part. */
declare module 'virtual:citybloom-doors' {
  const doors: Readonly<Record<string, readonly import('./kit/doors').Door[]>>;
  export default doors;
  export const NAMES: Readonly<Record<string, string>>;
}
