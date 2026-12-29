/** Minimal browser surface used by the silent recording fixture. */
export function installSyntheticRecording(page: { addInitScript(script: () => void): Promise<unknown> }): Promise<void>;
