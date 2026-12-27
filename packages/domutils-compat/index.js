// Cheerio and css-select expect the domutils 3.x adapter to export isTag.
export * from 'domutils-upstream';
export {isTag} from 'domhandler';
