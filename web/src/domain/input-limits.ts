/** User-visible lengths count Unicode code points, not UTF-16 code units. */
export const WORLD_SETTING_LIMIT = 500;
export const DIARY_TEXT_LIMIT = 2000;
export const textLength = (text: string) => Array.from(text).length;
