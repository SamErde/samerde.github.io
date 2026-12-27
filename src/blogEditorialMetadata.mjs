const technicalTags = new Set([
  'active-directory',
  'automation',
  'azure',
  'defender',
  'development',
  'dotnet',
  'entra-id',
  'git',
  'issue',
  'kql',
  'm365',
  'microsoft-365',
  'microsoft-graph',
  'microsoft-teams',
  'pki',
  'powershell',
  'scripting',
  'security',
  'windows',
]);

function editorialDate(value) {
  const day = value instanceof Date && Number.isFinite(value.getTime())
    ? value.toISOString().slice(0, 10)
    : value;
  if (typeof day !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(day)) {
    return undefined;
  }
  const parsed = new Date(day);
  if (!Number.isFinite(parsed.getTime())) return undefined;
  const iso = parsed.toISOString();
  return iso.slice(0, 10) === day ? iso : undefined;
}

export function addEditorialMetadata(post) {
  const {metadata} = post;
  const {frontMatter} = metadata;
  if (!frontMatter.tags?.some((tag) => technicalTags.has(tag))) return post;

  const updatedAt = editorialDate(frontMatter.last_update?.date);
  const reviewedAt = editorialDate(frontMatter.last_reviewed);
  const summary = frontMatter.update_summary;
  const updateSummary = updatedAt && typeof summary === 'string'
    ? summary.trim() || undefined
    : undefined;

  return {
    ...post,
    metadata: {
      ...metadata,
      editorial: {updatedAt, reviewedAt, updateSummary},
    },
  };
}
