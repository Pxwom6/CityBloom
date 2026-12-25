/** "in the chocolate works": a building's name within a sentence. (A name of its own, two capitals, keeps them.) */
export function inThe(name: string): string {
  if (name === 'Somewhere') return 'indoors';
  if (name.startsWith('Your landmark')) return 'in the landmark';
  const own = name.split(' ').filter((w) => /^\p{Lu}/u.test(w)).length > 1;
  const said = own ? name : name[0]!.toLowerCase() + name.slice(1);
  return /^(the|a|an) /i.test(said) ? `in ${said[0]!.toLowerCase()}${said.slice(1)}` : `in the ${said}`;
}
