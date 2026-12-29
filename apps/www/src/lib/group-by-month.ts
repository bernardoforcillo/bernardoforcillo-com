const monthFormatter = new Intl.DateTimeFormat('en', {
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});
const dayFormatter = new Intl.DateTimeFormat('en', {
  month: 'short',
  day: 'numeric',
  timeZone: 'UTC',
});

/** "Dec 16": enough under a heading that already names the year. */
export const formatDay = (date: string) => dayFormatter.format(new Date(date));

/** Groups dated items by calendar month, keeping the order they came in. */
export const groupByMonth = <T extends { date: string }>(
  items: readonly T[],
) => {
  const groups = new Map<string, { key: string; label: string; items: T[] }>();
  for (const item of items) {
    const key = new Date(item.date).toISOString().slice(0, 7);
    const group = groups.get(key) ?? {
      key,
      label: monthFormatter.format(new Date(item.date)),
      items: [],
    };
    group.items.push(item);
    groups.set(key, group);
  }
  return [...groups.values()];
};
