import { enableProfileCards } from '../../static/profileCards';
import type { FeatureDescriptor } from '../types';

export const uiProfileCardsFeature: FeatureDescriptor = {
  key: 'uiProfileCards',
  clientScript: () => enableProfileCards,
};
