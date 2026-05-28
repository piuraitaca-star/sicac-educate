/**
 * Capitalizes the first letter of each word in a string
 * Example: "bryan alexis" → "Bryan Alexis"
 * Example: "QUINTANA MURILLO" → "Quintana Murillo"
 */
export function capitalizeNames(text: string): string {
  if (!text) return text;
  
  return text
    .toLowerCase()
    .split(' ')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

/**
 * Normalizes full name by capitalizing each word
 */
export function normalizeFullName(nombre: string, apellido: string): { nombre: string; apellido: string } {
  return {
    nombre: capitalizeNames(nombre),
    apellido: capitalizeNames(apellido)
  };
}
