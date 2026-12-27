import React from 'react';
import Link from '@docusaurus/Link';
import Author from '@theme-original/Blog/Components/Author';

export default function BlogAuthor(props) {
  // The H1 variant renders the heading on paginated author archives.
  const isSamArchive = props.as === 'h1' && props.author.key === 'samerde';

  return (
    <>
      <Author {...props} />
      {isSamArchive && (
        <p>
          <Link to="/about/">About Me</Link>
          {' · '}
          <Link to="/projects/#contributions">Open-source contributions</Link>
        </p>
      )}
    </>
  );
}
