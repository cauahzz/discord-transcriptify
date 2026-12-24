'use client';
import React from 'react';
import { formatBytes } from './attachments.js';
import { CodeBlock } from './CodeBlock.js';
import { FileDownload, FileName, useFileAddress } from './FileLinks.js';
import { CHEVRON_ICON, Icon } from './icons.js';
import { Label, useLabelAttributes } from './Label.js';
import { previewOf, type TextFileData } from './textFile.js';

export type TextFileCardProps = {
  url: string;
  name?: string | null;
  /** in bytes */
  size?: number;
  file: TextFileData;
};

/** The card of a text file: its first lines over its name, with more of them behind a button. */
export function TextFileCard({ url, name, size, file }: TextFileCardProps) {
  const href = useFileAddress(url);
  const { text, rest, expand } = previewOf(file);
  const title = useLabelAttributes({ title: expand });
  const label = useLabelAttributes({ 'aria-label': expand });
  const extension = /\.([^.]+)$/.exec(name ?? '')?.[1].toLowerCase() ?? '';

  return (
    <div className="dmsg-text-file">
      <div className="dmsg-text-file-content">
        <CodeBlock language={extension} code={text} />
        {rest && (
          <div className="dmsg-text-file-rest">
            {'... '}
            <Label name={rest[0]} values={rest[1]} />
          </div>
        )}
      </div>
      <div className="dmsg-text-file-footer">
        {/* a checkbox and not a script, so that it works on any page */}
        {expand && (
          <label className="dmsg-text-file-expand" {...title}>
            <input type="checkbox" className="dmsg-text-file-toggle" {...label} />
            <Icon className="dmsg-text-file-expand-icon" paths={CHEVRON_ICON} />
          </label>
        )}
        <div className="dmsg-text-file-info">
          <FileName href={href} name={name} />
          {size !== undefined && <div className="dmsg-file-size">{formatBytes(size)}</div>}
        </div>
        <FileDownload href={href} name={name} />
      </div>
    </div>
  );
}
