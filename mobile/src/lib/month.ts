// YYYY-MM in local time, the same value SQLite's substr(datetime('now',
// 'localtime'), 1, 7) gives the generated month column.
export function currentMonth(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}
