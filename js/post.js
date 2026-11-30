import { parse } from './markdown.js';
import { splitFrontmatter } from './frontmatter.js';
import { loadManifest, formatDate, toTags, postHref, el, tagList, notice } from './common.js';

const root = document.querySelector('[data-post]');
const siteTitle = document.title;
const wide = window.matchMedia('(min-width: 768px)');

const backLink = () => el('p', { class: 'back-link' }, el('a', { href: 'index.html', text: '← 글 목록으로' }));

// 한국어 기준 분당 약 500자
const readingMinutes = (text) => Math.max(1, Math.round(text.replace(/\s+/g, '').length / 500));

function toc(headings) {
  const items = headings.filter((h) => h.level === 2 || h.level === 3);
  if (items.length < 3) return null;

  const details = el('details', { class: 'toc' },
    el('summary', { text: '목차' }),
    el('nav', { 'aria-label': '목차' },
      el('ol', {}, items.map((h) => el('li', { class: `toc-h${h.level}` },
        el('a', { href: `#${encodeURIComponent(h.id)}`, text: h.text }))))));
  details.open = wide.matches;
  return details;
}

// 목록은 최신순이므로 다음 칸이 더 오래된 글이다.
function postNav(slug, posts) {
  const i = posts.findIndex((post) => post.slug === slug);
  if (i === -1) return null;
  const older = posts[i + 1];
  const newer = posts[i - 1];
  if (!older && !newer) return null;

  const link = (post, label, cls) => el('a', { class: `post-nav-link ${cls}`, href: postHref(post.slug) },
    el('span', { class: 'post-nav-label', text: label }),
    el('span', { class: 'post-nav-title', text: post.title || post.slug }));

  return el('nav', { class: 'post-nav', 'aria-label': '이전 글과 다음 글' },
    older ? link(older, '← 이전 글', 'prev') : null,
    newer ? link(newer, '다음 글 →', 'next') : null);
}

// 프론트매터의 background(위키미디어 공용 https 주소)를 자연 배경으로 깐다.
const BG_ALLOWED = /^https:\/\/(upload|commons)\.wikimedia\.org\/[^\s"'()\\]+$/;

function applyBackground(info) {
  const url = String(info.background || '');
  if (!BG_ALLOWED.test(url)) return null;
  document.body.classList.add('nature-bg');
  document.body.style.setProperty('--nature-image', `url("${url}")`);
  const credit = String(info.background_credit || '').trim();
  if (!credit) return null;
  const source = String(info.background_source || '');
  return el('p', { class: 'bg-credit' },
    el('span', { text: '배경 사진: ' }),
    BG_ALLOWED.test(source) ? el('a', { href: source, text: credit, rel: 'noopener', target: '_blank' }) : el('span', { text: credit }));
}

function render(info, body, posts) {
  const title = info.title || info.slug;
  const bgCredit = applyBackground(info);
  const { html, headings } = parse(body);

  document.title = `${title} · ${siteTitle}`;
  if (info.description) document.querySelector('meta[name="description"]')?.setAttribute('content', info.description);

  const prose = el('div', { class: 'prose' });
  prose.innerHTML = html; // parse()가 원문을 이스케이프해 만든 HTML

  // 목차·이전/다음 글이 없으면 null이 오므로 빼고 넣는다 (그대로 넣으면 "null" 글자가 찍힌다)
  root.replaceChildren(...[
    el('header', { class: 'post-header' },
      el('h1', { class: 'post-title', text: title }),
      el('p', { class: 'post-meta' },
        info.date ? el('time', { datetime: info.date, text: formatDate(info.date) }) : null,
        el('span', { text: `${readingMinutes(body)}분 읽기` })),
      tagList(toTags(info.tags))),
    toc(headings),
    prose,
    postNav(info.slug, posts),
    backLink(),
    bgCredit,
  ].filter(Boolean));

  // 본문이 비동기로 그려졌으므로 주소의 #앵커 위치로 직접 이동한다
  if (location.hash) {
    try {
      document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView();
    } catch {
      // 잘못된 인코딩의 해시는 무시한다
    }
  }
}

function showNotFound() {
  document.title = `글을 찾을 수 없습니다 · ${siteTitle}`;
  root.replaceChildren(el('div', { class: 'notice' },
    el('h1', { text: '글을 찾을 수 없습니다' }),
    el('p', { text: '주소가 잘못되었거나 글이 삭제되었습니다.' }),
    backLink()));
}

async function main() {
  const slug = new URLSearchParams(location.search).get('slug') || '';
  if (!/^[a-z0-9-]+$/.test(slug)) return showNotFound();

  try {
    const [res, posts] = await Promise.all([
      fetch(`posts/${slug}.md`, { cache: 'no-cache' }),
      loadManifest().catch(() => []),
    ]);
    if (res.status === 404) return showNotFound();
    if (!res.ok) throw new Error(`HTTP ${res.status}`);

    const { meta, body } = splitFrontmatter(await res.text());
    const entry = posts.find((post) => post.slug === slug) || {};
    render({ ...entry, ...meta, slug }, body, posts); // 프론트매터가 매니페스트보다 우선
  } catch (err) {
    console.error(err);
    root.replaceChildren(notice('글을 불러오지 못했습니다.'), backLink());
  }
}

main();
