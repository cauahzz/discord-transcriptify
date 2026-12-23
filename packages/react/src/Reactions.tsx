'use client';
import React from 'react';
import { mediaSource, useDiscord } from './context.js';
import { emojiUrl, type EmojiSource } from './emoji.js';

export type MessageReaction = { emoji: EmojiSource; count: number };

export function Reactions({ reactions }: { reactions: MessageReaction[] }) {
  const { data } = useDiscord();
  if (reactions.length === 0) return null;
  return (
    <div className="dmsg-reactions">
      {reactions.map(({ emoji, count }, i) => {
        const source = mediaSource(data, emojiUrl(emoji));
        const name = emoji.name ?? '';
        return (
          <div key={i} className="dmsg-reaction" title={emoji.id ? `:${name}:` : name}>
            {source ? <img className="dmsg-reaction-emoji" src={source} alt={name} /> : name}
            <span className="dmsg-reaction-count">{count}</span>
          </div>
        );
      })}
    </div>
  );
}
