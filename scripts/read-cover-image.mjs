import {readFile, realpath} from 'node:fs/promises';
import {extname, join, sep} from 'node:path';
import {fileURLToPath} from 'node:url';

const imageDirectory = fileURLToPath(new URL('../static/assets/img', import.meta.url));
const prefix = '/assets/img/';
const mimeTypes = new Map([
  ['.jpg', 'image/jpeg'],
  ['.jpeg', 'image/jpeg'],
  ['.png', 'image/png']
]);

export async function readCoverImage(publicPath) {
  if (!publicPath.startsWith(prefix) || /\\|\.\./.test(publicPath)) {
    throw new Error('Expected a cover image under ' + prefix);
  }
  const mime = mimeTypes.get(extname(publicPath).toLowerCase());
  if (!mime) throw new Error('Expected a PNG or JPEG cover image: ' + publicPath);

  // Canonicalize the selected asset before checking containment, including symlinks.
  // eslint-disable-next-line security/detect-non-literal-fs-filename -- Only resolves the validated local name.
  const source = await realpath(join(imageDirectory, publicPath.slice(prefix.length)));
  if (!source.startsWith(imageDirectory + sep)) throw new Error('Cover is outside ' + prefix);

  // eslint-disable-next-line security/detect-non-literal-fs-filename -- The canonical source is inside the image directory.
  const bytes = await readFile(source);
  return `data:${mime};base64,${bytes.toString('base64')}`;
}
