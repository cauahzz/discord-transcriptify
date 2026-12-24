const MARKS = / data-dmsg-(?:attributes|locale)="[^"]*"/g;

/** The body of a page that follows the browser, without what tells its script which label each text is. */
export function unmarked(page: string): string {
  // for each span that is open, whether it was only there for the script
  const open: boolean[] = [];
  return page
    .slice(page.indexOf('<body'))
    .replaceAll('<!-- -->', '')
    .replace(MARKS, '')
    .replace(/<span\b[^>]*>|<\/span>/g, (tag) => {
      if (tag !== '</span>') open.push(/^<span data-dmsg-(?:label|slot)=/.test(tag));
      const isMark = tag === '</span>' ? open.pop() : open[open.length - 1];
      return isMark ? '' : tag;
    });
}
