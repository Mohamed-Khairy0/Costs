export function getMonthKey(date: string) {
  const value = new Date(date);
  return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, "0")}`;
}

export function isCurrentMonth(date: string) {
  return getMonthKey(date) === getMonthKey(new Date().toISOString());
}

export function formatDateInput(date: string) {
  return new Date(date).toISOString().slice(0, 10);
}
