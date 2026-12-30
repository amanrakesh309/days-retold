import manifest from './local-story-models.json';

export const defaultLocalStoryModel = manifest.defaultModel;
export const localStoryModels: readonly string[] = manifest.models;
export const isLocalStoryModel = (model: unknown): model is string => typeof model === 'string' && localStoryModels.includes(model);
