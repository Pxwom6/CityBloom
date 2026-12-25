import { Later } from './later';

/** Down in the street, on foot and at the wheel (`src/street`): only somebody who goes down fetches it. */
export const STREET = new Later('street', () => import('../late/street'));
