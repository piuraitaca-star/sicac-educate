export function capitalizeFirstCharacter(str: string) {
  if (!str) return ''; // Maneja cadenas vacías
  return str.charAt(0).toUpperCase() + str.slice(1);
}
