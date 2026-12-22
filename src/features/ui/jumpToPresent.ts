import { enableJumpToPresent } from '../../static/jumpToPresent';
import type { FeatureDescriptor } from '../types';

export const uiJumpToPresentFeature: FeatureDescriptor = {
  key: 'uiJumpToPresent',
  clientScript: () => enableJumpToPresent,
};
