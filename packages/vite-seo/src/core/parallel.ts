/**
 * `items.map(work)` with a few at a time, enough to keep the disk busy. The
 * results are in the order of the items.
 */
export async function mapParallel<T, R>(
  items: readonly T[],
  work: (item: T) => Promise<R>,
): Promise<R[]> {
  const results: R[] = [];
  const queue = items.entries();
  const worker = async () => {
    for (const [i, item] of queue) results[i] = await work(item);
  };
  await Promise.all(Array.from({ length: 16 }, worker));
  return results;
}
