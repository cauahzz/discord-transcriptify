import React from 'react';
import { CodeBlock, DiscordProvider } from 'discord-message-react';
import { highlight } from 'discord-message-react/highlight';
import { extensionOf, previewOf, type TextFileData } from '../../utils/textFiles';
import { formatBytes } from '../../utils/utils';
import { FileDownload, FileName } from './attachment';

/** The card of a text file: its first lines over its name, with more of them behind a button. */
export function TextFileCard({
  url,
  name,
  size,
  file,
}: {
  url: string;
  name: string | null;
  size: string;
  file: TextFileData;
}) {
  const { text, rest, expand } = previewOf(file, formatBytes);

  return (
    <div className="discord-text-file" slot="attachment">
      <div className="discord-text-file-content">
        <DiscordProvider highlight={highlight}>
          <CodeBlock language={extensionOf(name)} code={text} />
        </DiscordProvider>
        {rest && <div className="discord-text-file-rest">{rest}</div>}
      </div>
      <div className="discord-text-file-footer">
        {/* a checkbox and not a script, so that it works on any page */}
        {expand && (
          <label className="discord-text-file-expand" title={expand}>
            <input type="checkbox" aria-label={expand} />
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
              <path
                fill="currentColor"
                d="M5.3 9.3a1 1 0 0 1 1.4 0l5.3 5.29 5.3-5.3a1 1 0 1 1 1.4 1.42l-6 6a1 1 0 0 1-1.4 0l-6-6a1 1 0 0 1 0-1.42Z"
              />
            </svg>
          </label>
        )}
        <div className="discord-text-file-info">
          <FileName url={url} name={name} />
          <div className="discord-text-file-size">{size}</div>
        </div>
        <FileDownload url={url} name={name} size={18} />
      </div>
    </div>
  );
}
