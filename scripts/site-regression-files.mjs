import assert from 'node:assert/strict';
import {readFileSync, realpathSync, statSync} from 'node:fs';
import {isAbsolute, relative, resolve, sep} from 'node:path';

function canonicalPath(file) {
  // eslint-disable-next-line security/detect-non-literal-fs-filename -- Resolve both paths for the containment check.
  return realpathSync(file);
}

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
    const realDirectory = canonicalPath(directory);
    const candidate = resolve(realDirectory, path);
    checkContained(realDirectory, candidate, path);
    const file = canonicalPath(candidate);
    checkContained(realDirectory, file, path);
    // eslint-disable-next-line security/detect-non-literal-fs-filename -- The canonical file is inside the selected directory.
    return statSync(file).isFile() ? file : undefined;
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
