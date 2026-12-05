// Display swatches for the names in the colors table.
const SWATCHES: Record<string, string> = {
  Blue: '#3b82f6',
  Yellow: '#facc15',
  Pink: '#f472b6',
  Green: '#22c55e',
  Purple: '#a855f7',
};

export const swatch = (colorName: string) => SWATCHES[colorName] ?? '#9ca3af';
