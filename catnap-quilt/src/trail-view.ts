// The trail's pictures and screen: one big quilt that fills with a patch for each chapter, then the chapters.
import { CHAPTERS } from './trail-data';
import { TRAIL, PER, nextOnTrail, extra } from './trail';
import { cat, dog, weaves, FABRIC, NAMED, licky } from './art';

/** A chapter's patch, in a 100 x 100 box: its fabric, its sleeper, its stitching. */
function patch(k: number) {
  const face = CHAPTERS[k].face, fabric = [0, 3, 1, 6, 2, 4, 5, 8][k];
  const who = face === 'w' ? `<g transform="translate(10 8) scale(.8)">${dog(0, true)}</g>`
    : face === 'u' ? `<g transform="translate(3 22) scale(.55)">${dog(1)}</g><g transform="translate(42 22) scale(.55)">${dog(2)}</g>`
    : `<g transform="translate(8 6) scale(.82)">${cat(+face, false, licky(+face))}</g>`;
  return `<rect width="100" height="100" fill="url(#w${fabric})"/><circle cx="50" cy="51" r="39" fill="#fbf3e2" opacity=".8"/>${who}`
    + '<rect x="7" y="7" width="86" height="86" rx="6" fill="none" stroke="#fffaf0" stroke-width="2.500" stroke-dasharray="7 6"/>';
}
export const patchPicture = (k: number) => `<svg class="patch" viewBox="0 0 100 100" aria-hidden="true"><defs>${weaves()}</defs>${patch(k)}</svg>`;

function bigQuilt(done: string[]) {
  const have = CHAPTERS.map(c => c.codes.split(' ').filter(x => done.includes(x)).length), whole = have.filter(n => n === PER).length;
  const cells = have.map((n, k) => {
    // An unfinished patch shows its fabric coming in from the bottom, one strip for each quilt done.
    const inside = n === PER ? patch(k) : `<rect width="100" height="100" fill="#0f2b2b"/><rect y="${100 - n * 10}" width="100" height="${n * 10}" fill="${FABRIC[[0, 3, 1, 6, 2, 4, 5, 8][k]]}" opacity=".55"/>
      <rect x="7" y="7" width="86" height="86" rx="6" fill="none" stroke="#b9d1c8" stroke-width="2" stroke-dasharray="7 6" opacity=".6"/>
      <text x="50" y="45" text-anchor="middle" font-size="30" font-weight="800" fill="#fbf3e2">${k + 1}</text><text x="50" y="72" text-anchor="middle" font-size="15" fill="#fbf3e2">${n} of ${PER}</text>`;
    return `<svg x="${(k % 4) * 100}" y="${Math.floor(k / 4) * 100}" width="100" height="100" viewBox="0 0 100 100">${inside}</svg>`;
  }).join('');
  return `<svg class="big" viewBox="-4 -4 408 208" role="img" aria-label="The big quilt: ${whole} of ${CHAPTERS.length} patches sewn on"><defs>${weaves()}</defs>${cells}
    <path d="M0 100H400M100 0V200M200 0V200M300 0V200" stroke="#2b2a33" stroke-width="4"/><rect x="-1" y="-1" width="402" height="202" rx="6" fill="none" stroke="#fbf3e2" stroke-width="5"/></svg>`;
}

export function trailHtml(done: string[]) {
  const next = nextOnTrail(done), here = Math.floor(Math.max(0, next) / PER);
  const chapters = CHAPTERS.map((c, k) => {
    const codes = c.codes.split(' '), n = codes.filter(x => done.includes(x)).length;
    const dots = codes.map((code, i) => {
      const at = k * PER + i, got = done.includes(code), twist = extra(code);
      const mark = twist.blanket ? 'blanket' : twist.asleep !== undefined ? 'sleeper' : '';
      return `<button data-code="${code}" class="${got ? 'got' : at === next ? 'next' : ''}" aria-label="Quilt ${at + 1}${mark === 'blanket' ? ', with a blanket' : mark ? ', with an early sleeper' : ''}, ${got ? 'finished' : at === next ? 'next' : 'not finished'}">${at + 1}<small>${got ? '✓' : mark === 'blanket' ? '≋' : mark ? 'z' : ''}</small></button>`;
    }).join('');
    return `<details${k === here && next >= 0 ? ' open' : ''}><summary>${patchPicture(k)}<span><b>${k + 1}. ${c.name}</b><small>${n === PER ? 'Patch sewn on' : `${n} of ${PER} quilts`}</small></span></summary>
      <p>${c.story}</p><div class="dots">${dots}</div></details>`;
  }).join('');
  return `<header><button data-do="home" aria-label="Back to start">‹</button><h1>The Quilt Trail</h1><small>${done.length} of ${TRAIL.length}</small></header>
    ${bigQuilt(done)}
    ${next < 0 ? `<p class="end">All ${TRAIL.length} quilts. ${NAMED.join(', ')} and three very tired dogs are asleep on the finished quilt.</p>`
      : `<button class="carry" data-code="${TRAIL[next]}">${done.length ? 'Carry on' : 'Start'}: quilt ${next + 1}</button>`}
    ${chapters}
    <p class="key"><small>z: one cat is already asleep. ≋: two patches are under a blanket.</small></p><div id="feats"></div>`;
}
