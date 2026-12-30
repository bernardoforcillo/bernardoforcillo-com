const dayFormatter = new Intl.DateTimeFormat('en', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  timeZone: 'UTC',
});

/** "Dec 16, 2026". */
export const formatDay = (date: string) => dayFormatter.format(new Date(date));

/** Groups items of the same day, keeping the order they came in. */
export const groupByDay = <T extends { date: string }>(items: readonly T[]) => {
  const groups = new Map<string, T[]>();
  for (const item of items) {
    const group = groups.get(item.date);
    if (group) group.push(item);
    else groups.set(item.date, [item]);
  }
  return [...groups].map(([date, dayItems]) => ({ date, items: dayItems }));
};
