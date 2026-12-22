import { fetchGuarded } from '../downloader/fetch';
import { createLimiter } from '../downloader/budget';
import type { ResolveTextFileCallback } from '../utils/textFiles';
import type { FeatureDescriptor } from './types';

/** As much as the client loads for the card. */
const MAX_BYTES = 50_000;
// message authors choose the files, so one transcript must not turn into any number of downloads
const MAX_FILES = 100;
const CONCURRENCY = 4;

/** Builds the callback that downloads the start of a text file. */
export function buildTextFetcher({
  allowPrivateNetwork,
}: { allowPrivateNetwork?: boolean } = {}): ResolveTextFileCallback {
  const limit = createLimiter(CONCURRENCY);
  let asked = 0;

  return async (attachment) => {
    if (asked >= MAX_FILES) return undefined;
    asked++;

    const fetched = await limit(() =>
      fetchGuarded(attachment.url, { maxBytes: MAX_BYTES, truncate: true, allowPrivateNetwork })
    );
    // a zero byte means that it is no text, whatever its name says
    if (!fetched || fetched.buffer.includes(0)) return undefined;

    const bytesLeft = Math.max(0, attachment.size - fetched.buffer.length);
    // streaming leaves out a character that was cut in half
    const text = new TextDecoder().decode(fetched.buffer, { stream: bytesLeft > 0 });
    return { text, bytesLeft };
  };
}

export const textFilesFeature: FeatureDescriptor = {
  key: 'textFiles',
  callbacks: () => ({ resolveTextFile: buildTextFetcher() }),
};
