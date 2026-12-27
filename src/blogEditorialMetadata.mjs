import {getTagsFile} from '@docusaurus/utils-validation';
import {fileURLToPath} from 'node:url';

// These catalog entries describe community activity or general productivity.
const nonTechnicalTags = new Set(['community', 'user-group', 'productivity']);

export async function loadTechnicalTagPermalinks() {
  const tags = await getTagsFile({
    contentPaths: {contentPath: fileURLToPath(new URL('../blog/', import.meta.url))},
    tags: 'tags.yml',
  });
  return new Set(
    Object.entries(tags)
      .filter(([key]) => !nonTechnicalTags.has(key))
      .map(([, {permalink}]) => '/tags/' + permalink.replace(/^\/+|\/+$/g, '')),
  );
}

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

export function addEditorialMetadata(post, technicalTagPermalinks) {
  const {metadata} = post;
  const {frontMatter} = metadata;
  if (!metadata.tags.some(({permalink}) => technicalTagPermalinks.has(permalink))) return post;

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
