export function chaveDeSerie(nome: string): string {
  return nome
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .replace(/\b(ensino fundamental( ii| i)?|fundamental( ii| i)?|educacao infantil)\b/g, ' ')
    .replace(/\b(da|de|do|das|dos|na|no)\b/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}
