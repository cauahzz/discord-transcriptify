import { Label as MessageLabel, type LabelValues } from 'discord-message-react';
import type { ReactElement } from 'react';
import type { TranscriptLabels } from '../../labels';

export type LabelName = keyof TranscriptLabels;

/** A text of the page or of the client, which its script writes again in the language of who reads it. */
export const Label = MessageLabel as (props: { name: LabelName; values?: LabelValues }) => ReactElement;
