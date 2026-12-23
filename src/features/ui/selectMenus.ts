import { menuScript } from 'discord-message-react';
import type { FeatureDescriptor } from '../types';

export const uiSelectMenusFeature: FeatureDescriptor = {
  key: 'uiSelectMenus',
  clientScript: () => menuScript,
};
