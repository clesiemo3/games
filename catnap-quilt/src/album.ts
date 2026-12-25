import { catPicture, licky, dogPicture, DOGS } from './art';
import { ALBUM, VILLAINS } from './album-data';
export { ALBUM, newlyUnlocked } from './album-data';

/** The inside of the dialog. `solved` is how many quilts have been finished. */
export function albumHtml(solved: number): string {
  const pages = ALBUM.map(({ name, words, at }, i) => {
    const left = at - solved;
    return left > 0
      ? `<li class="locked">${catPicture(i, true)}<b>Not met yet</b><span>Finish ${left} more ${left === 1 ? 'quilt' : 'quilts'}</span></li>`
      : `<li>${catPicture(i, true, licky(i))}<b>${name}</b><span>${words}</span></li>`;
  });
  const met = ALBUM.filter(c => c.at <= solved).length;
  return `<h2>Cat album</h2><p>${met} of ${ALBUM.length} cats met</p><ul class="album">${pages.join('')}</ul>
    <h2>The villains</h2><ul class="album">${DOGS.map((name, i) => `<li>${dogPicture(i)}<b>${name}</b><span>${VILLAINS[i]}</span></li>`).join('')}</ul>`;
}
