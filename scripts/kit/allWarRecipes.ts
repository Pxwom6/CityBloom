// Every war building's recipe, as Vite loads them for the build (scripts/vite-models.ts).
export default import.meta.glob('../../src/models/recipes/war/*.ts', { eager: true, import: 'default' });
