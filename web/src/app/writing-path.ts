export function writingPath(path: string, setupComplete: boolean) {
  if (setupComplete) return path;
  const [pathname, query] = path.split('?'); const parameters = new URLSearchParams(query); parameters.set('start', 'writing');
  return `${pathname}?${parameters}`;
}
