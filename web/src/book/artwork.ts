import doors from '../assets/ink/garden-doors.png';
import kites from '../assets/ink/city-of-kites-ink.png';
import quiet from '../assets/ink/open-journal.png';
import type { BookArtworkId } from '../domain/preferences';

export const bookArtwork: Record<BookArtworkId, { label: string; src: string; alt: string }> = {
  doors: { label: 'Garden doors', src: doors, alt: 'A monochrome ink drawing of an open stone doorway, a garden path and a tree.' },
  kites: { label: 'City of kites', src: kites, alt: 'A monochrome ink drawing of stone terraces, a tree and a small kite.' },
  quiet: { label: 'Quiet pages', src: quiet, alt: 'A monochrome ink drawing of an open journal, a pen and a leafy stem.' },
};
export function artworkFor(id?: BookArtworkId) { return bookArtwork[id ?? 'doors'] ?? bookArtwork.doors; }
