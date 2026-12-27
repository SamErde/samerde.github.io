import path from 'node:path';
import {
  getContentPathList,
  getLocaleConfig,
  getPluginI18nPath,
  normalizeUrl,
  readDataFile,
} from '@docusaurus/utils';
import {getTagsFile, getTagsFilePathsToWatch, Joi} from '@docusaurus/utils-validation';

const topicGroupsFile = 'topic-groups.yml';
const topicGroupsSchema = Joi.array().items(
  Joi.object({
    id: Joi.string().pattern(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).invalid('other-topics').required(),
    label: Joi.string().required(),
    tagIds: Joi.array().items(Joi.string()).unique().required(),
  }),
).unique('id').required();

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
    getPathsToWatch: () => [
      ...getTagsFilePathsToWatch(tagsOptions),
      ...getContentPathList(contentPaths).map((directory) => path.join(directory, topicGroupsFile)),
    ],
    async loadContent() {
      const [tags, groupData] = await Promise.all([
        getTagsFile(tagsOptions),
        readDataFile({contentPaths, filePath: topicGroupsFile}),
      ]);
      const groups = Joi.attempt(groupData, topicGroupsSchema, topicGroupsFile);
      // The blog index receives permalinks rather than the keys from tags.yml.
      const permalinksById = new Map(
        Object.entries(tags ?? {}).map(([id, {permalink}]) => [
          id,
          normalizeUrl([baseUrl, 'tags', permalink]).replace(/\/$/, ''),
        ]),
      );
      return groups.map(({id, label, tagIds}) => ({
        id,
        label,
        permalinks: tagIds.map((tagId) => permalinksById.get(tagId)).filter(Boolean),
      }));
    },
    async contentLoaded({content, actions}) {
      actions.setGlobalData(content);
    },
  };
}
