import {recentUpdates} from '../recentUpdates.mjs';

export default function blogRecentUpdates() {
  return {
    name: 'blog-recent-updates',
    allContentLoaded({allContent, actions}) {
      const {blogPosts} = allContent['docusaurus-plugin-content-blog'].default;
      const entries = blogPosts.flatMap(({metadata}) => {
        const {editorial, permalink, title, unlisted} = metadata;
        if (unlisted || !editorial?.updatedAt || !editorial.updateSummary) return [];
        return [{permalink, title, updatedAt: editorial.updatedAt, updateSummary: editorial.updateSummary}];
      });
      actions.setGlobalData(recentUpdates(entries));
    },
  };
}
