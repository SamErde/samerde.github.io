// Editorial timestamps are already normalized to ISO UTC by blogEditorialMetadata.
export function recentUpdates(entries, today = new Date()) {
  const cutoff = new Date(today);
  const dayOfMonth = cutoff.getUTCDate();
  // Day zero selects the last day of the preceding month.
  cutoff.setUTCMonth(cutoff.getUTCMonth() - 2, 0);
  cutoff.setUTCDate(Math.min(dayOfMonth, cutoff.getUTCDate()));
  const firstDay = cutoff.toISOString().slice(0, 10);
  const lastDay = today.toISOString().slice(0, 10);

  const eligible = entries.filter(({updatedAt}) => {
    const day = updatedAt.slice(0, 10);
    return day >= firstDay && day <= lastDay;
  }).sort((left, right) => right.updatedAt.localeCompare(left.updatedAt));

  const byArticle = new Map();
  for (const entry of eligible) {
    if (!byArticle.has(entry.permalink)) byArticle.set(entry.permalink, entry);
    if (byArticle.size === 5) break;
  }
  return [...byArticle.values()];
}
