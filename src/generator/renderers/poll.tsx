import type { Poll as PollType } from 'discord.js';
import { Poll } from 'discord-message-react';
import React from 'react';

/**
 * Renders a poll with its results. Discord hides the counts until you vote; a
 * transcript is a record, so they are always shown.
 */
export default function DiscordPoll({ poll }: { poll: PollType }) {
  const answers = [...poll.answers.values()];

  return (
    <Poll
      poll={{
        question: { text: poll.question.text ?? undefined },
        answers: answers.map(({ id, text, emoji }) => ({
          answer_id: id,
          poll_media: {
            text: text ?? undefined,
            emoji: emoji?.name ? { id: emoji.id, name: emoji.name, animated: emoji.animated ?? undefined } : undefined,
          },
        })),
        expiry: poll.expiresTimestamp ? new Date(poll.expiresTimestamp).toISOString() : null,
        allow_multiselect: poll.allowMultiselect,
        layout_type: poll.layoutType,
        results: {
          is_finalized: poll.resultsFinalized,
          answer_counts: answers.map(({ id, voteCount }) => ({ id, count: voteCount ?? 0, me_voted: false })),
        },
      }}
    />
  );
}
