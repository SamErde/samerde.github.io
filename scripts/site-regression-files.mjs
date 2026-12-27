import assert from 'node:assert/strict';
import {readFileSync, realpathSync, statSync} from 'node:fs';
import {isAbsolute, relative, resolve, sep} from 'node:path';

function checkContained(directory, file, path) {
  const child = relative(directory, file);
  const [firstSegment] = child.split(sep, 1);
  const message = `path is outside its directory: ${path}`;
  assert.ok(child, message);
  assert.ok(!isAbsolute(child), message);
  assert.notEqual(firstSegment, '..', message);
}

export function findLocalFile(directory, path) {
  try {
    // eslint-disable-next-line security/detect-non-literal-fs-filename -- Resolve the explicitly selected directory.
    const realDirectory = realpathSync(directory);
    const candidate = resolve(realDirectory, path);
    checkContained(realDirectory, candidate, path);
    // eslint-disable-next-line security/detect-non-literal-fs-filename -- Check the resolved candidate for symlink escapes below.
    const file = realpathSync(candidate);
    checkContained(realDirectory, file, path);
    // eslint-disable-next-line security/detect-non-literal-fs-filename -- The canonical file is inside the selected directory.
    assert.ok(statSync(file).isFile(), `expected a regular file: ${path}`);
    return file;
  } catch (error) {
    if (['ENOENT', 'ENOTDIR'].includes(error.code)) return undefined;
    throw error;
  }
}

export function readLocalFile(directory, path, missingMessage) {
  const file = findLocalFile(directory, path);
  assert.ok(file, missingMessage);
  // eslint-disable-next-line security/detect-non-literal-fs-filename -- Only reads the validated canonical file.
  return readFileSync(file);
}
