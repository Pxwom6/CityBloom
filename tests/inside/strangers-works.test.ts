import { gather } from '../../src/inside/gather';
import { strangers } from './strangers';

strangers(
  'works',
  gather(
    import.meta.glob<Record<string, unknown>>('../../src/models/recipes/inside/works/*.ts', { eager: true }),
  ),
);
