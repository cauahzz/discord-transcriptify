import { enableImagePreview } from '../../static/imagePreview';
import type { FeatureDescriptor } from '../types';

export const uiImagePreviewFeature: FeatureDescriptor = {
  key: 'uiImagePreview',
  clientScript: () => enableImagePreview,
};
