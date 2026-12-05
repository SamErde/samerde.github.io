// Docusaurus supplies the resolved permalink to both the renderer and page metadata.
export function socialCardPath(permalink) {
  const slug = permalink.replace(/^\/|\/$/g, '');
  if (slug.includes('\\') || slug.split('/').some((part) => part === '.' || part === '..')) {
    throw new Error('Invalid post permalink: ' + permalink);
  }
  return '/assets/img/og/posts/' + slug + '.png';
}
