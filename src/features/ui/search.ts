import { enableMessageSearch } from '../../static/search';
import type { FeatureDescriptor } from '../types';

export const uiSearchFeature: FeatureDescriptor = {
  key: 'uiSearch',
  clientScript: () => enableMessageSearch,
};
