import type { FeatureDescriptor } from '../types';

export const uiServerTagsFeature: FeatureDescriptor = {
  // no script: the tag is drawn on the server, with the author of the message
  key: 'uiServerTags',
};
