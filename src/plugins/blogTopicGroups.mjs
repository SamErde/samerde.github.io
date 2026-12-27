import path from 'node:path';
import {getLocaleConfig, getPluginI18nPath, normalizeUrl} from '@docusaurus/utils';
import {getTagsFile, getTagsFilePathsToWatch} from '@docusaurus/utils-validation';

const groups = [
  {
    id: 'powershell-development',
    label: 'PowerShell & Development',
    tagIds: ['powershell', 'scripting', 'dotnet', 'development', 'git', 'productivity'],
  },
  {
    id: 'microsoft-cloud',
    label: 'Microsoft Cloud',
    tagIds: ['microsoft-365', 'microsoft-graph', 'azure', 'microsoft-teams'],
  },
  {
    id: 'identity-security',
    label: 'Identity & Security',
    tagIds: ['active-directory', 'pki', 'windows', 'issue'],
  },
  {
    id: 'community',
    label: 'Community',
    tagIds: ['community', 'user-group'],
  },
];

export default function blogTopicGroups({siteDir, localizationDir, i18n, baseUrl}) {
  const contentPaths = {
    contentPath: path.join(siteDir, 'blog'),
    contentPathLocalized: getLocaleConfig(i18n).translate
      ? getPluginI18nPath({localizationDir, pluginName: 'docusaurus-plugin-content-blog'})
      : undefined,
  };
  const tagsOptions = {contentPaths, tags: undefined};

  return {
    name: 'blog-topic-groups',
    getPathsToWatch: () => getTagsFilePathsToWatch(tagsOptions),
    async loadContent() {
      const tags = await getTagsFile(tagsOptions);
      // The blog index receives permalinks rather than the keys from tags.yml.
      return groups.map(({id, label, tagIds}) => ({
        id,
        label,
        permalinks: tagIds.flatMap((tagId) => {
          const tag = tags?.[tagId];
          return tag ? [normalizeUrl([baseUrl, 'tags', tag.permalink]).replace(/\/$/, '')] : [];
        }),
      }));
    },
    async contentLoaded({content, actions}) {
      actions.setGlobalData(content);
    },
  };
}
