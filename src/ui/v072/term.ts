import terms from './terms072.json'
const glossary = new Map(terms.glossary.map((row) => [row.term, row.help]))
export const term = (name: string) => glossary.get(name) ?? ''
