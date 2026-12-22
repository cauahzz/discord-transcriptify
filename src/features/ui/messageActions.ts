import { enableMessageActions } from '../../static/messageActions';
import type { FeatureDescriptor } from '../types';

export const uiMessageActionsFeature: FeatureDescriptor = {
  key: 'uiMessageActions',
  clientScript: () => enableMessageActions,
};
