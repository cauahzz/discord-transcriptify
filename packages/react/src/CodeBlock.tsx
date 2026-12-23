'use client';
import React from 'react';
import { parseAnsi } from './ansi.js';
import { useDiscord } from './context.js';

export type CodeBlockProps = { code: string; language?: string };

export function CodeBlock({ code, language = '' }: CodeBlockProps) {
  const { highlight } = useDiscord();
  if (language.toLowerCase() === 'ansi') {
    return (
      <pre className="dmsg-code-block">
        <code>
          {parseAnsi(code).map(({ text, className }, i) =>
            className ? (
              <span key={i} className={className}>
                {text}
              </span>
            ) : (
              text
            )
          )}
        </code>
      </pre>
    );
  }

  const html = language && highlight ? highlight(code, language) : null;
  return (
    <pre className="dmsg-code-block" data-language={language || undefined}>
      {html === null ? <code>{code}</code> : <code dangerouslySetInnerHTML={{ __html: html }} />}
    </pre>
  );
}
