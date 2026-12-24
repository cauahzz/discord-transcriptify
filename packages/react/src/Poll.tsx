'use client';
import type { APIPoll } from 'discord-api-types/v10';
import React from 'react';
import { mediaSource, useDiscord } from './context.js';
import { emojiUrl } from './emoji.js';
import { CHECK_ICON, Icon } from './icons.js';
import { Label } from './Label.js';
import { DateText } from './Timestamp.js';

/** A poll with its results, which the client hides until who reads it votes. While it is open they are approximate. */
export function Poll({ poll }: { poll: APIPoll }) {
  const { data } = useDiscord();
  const counts = new Map((poll.results?.answer_counts ?? []).map(({ id, count }) => [id, count]));
  const answers = (poll.answers ?? []).map((answer) => ({ ...answer, votes: counts.get(answer.answer_id) ?? 0 }));
  const total = answers.reduce((sum, { votes }) => sum + votes, 0);
  const most = Math.max(0, ...answers.map(({ votes }) => votes));
  const isFinal = poll.results?.is_finalized ?? false;
  const closes = poll.expiry ? Date.parse(poll.expiry) / 1000 : NaN;

  return (
    <div className="dmsg-poll">
      <div className="dmsg-poll-question">{poll.question?.text}</div>
      <div className="dmsg-poll-hint">
        <Label name={poll.allow_multiselect ? 'selectAnswers' : 'selectAnswer'} />
      </div>
      <div className="dmsg-poll-answers">
        {answers.map(({ poll_media: media, votes }, i) => {
          const { text, emoji } = media ?? {};
          const share = total > 0 ? Math.round((votes / total) * 100) : 0;
          const isWinner = isFinal && votes > 0 && votes === most;
          const source = emoji?.name || emoji?.id ? mediaSource(data, emojiUrl(emoji)) : null;
          return (
            <div key={i} className={isWinner ? 'dmsg-poll-answer dmsg-poll-answer--winner' : 'dmsg-poll-answer'}>
              <div className="dmsg-poll-bar" style={{ width: `${share}%` }} />
              {source && <img className="dmsg-poll-emoji" src={source} alt={emoji?.name ?? ''} />}
              {text && <span className="dmsg-poll-text">{text}</span>}
              <span className="dmsg-poll-votes">
                {share}% ({votes})
              </span>
              {isWinner && <Icon className="dmsg-poll-check" paths={CHECK_ICON} />}
            </div>
          );
        })}
      </div>
      <div className="dmsg-poll-footer">
        <span className="dmsg-poll-total">
          {total} <Label name={total === 1 ? 'vote' : 'votes'} />
        </span>
        <span>
          {isFinal ? (
            <Label name="finalResults" />
          ) : Number.isNaN(closes) ? (
            <Label name="pollOpen" />
          ) : (
            <>
              <Label name="pollCloses" /> <DateText timestamp={closes} format="f" />
            </>
          )}
        </span>
      </div>
    </div>
  );
}
