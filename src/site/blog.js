// The blog at /blog/: the list of posts, or one post with ?p=<slug>. Posts live in content/blog/posts.json:
// [{ slug, title, date: '۱۴۰۵/۰۹/۲۳', summary, body: ['paragraph', …] }] (newest first).
import posts from '../../content/blog/posts.json';
import './site.js';

const root = document.getElementById('blog');
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const slug = new URLSearchParams(location.search).get('p');
const post = slug && posts.find((p) => p.slug === slug);

if (post) {
  document.title = `${post.title} — وبلاگ الروشه`;
  root.innerHTML = `
    <a href="/blog/" class="text-body font-bold text-brand hover:underline underline-offset-4">→ همه‌ی نوشته‌ها</a>
    <article class="mt-6">
      <p class="text-caption text-muted">${esc(post.date || '')}</p>
      <h1 class="mt-1 text-h1 font-black">${esc(post.title)}</h1>
      <div class="mt-6 space-y-4 text-body-lg leading-loose">${(post.body || []).map((t) => `<p>${esc(t)}</p>`).join('')}</div>
    </article>`;
} else {
  root.innerHTML = `
    <h1 class="text-h1 font-black">وبلاگ الروشه</h1>
    <p class="mt-2 text-body-lg text-muted">نوشته‌هایی درباره‌ی لهجه‌ی لبنانی، فرهنگ لبنان و راه‌های بهتر یاد گرفتن.</p>
    ${
      posts.length
        ? `<ul class="mt-8 space-y-4">${posts
            .map(
              (p) => `<li><a href="/blog/?p=${encodeURIComponent(p.slug)}" class="block rounded-2xl border border-line bg-surface p-5 shadow-xs transition hover:-translate-y-0.5 hover:border-line-strong">
                <p class="text-caption text-muted">${esc(p.date || '')}</p>
                <h2 class="mt-1 text-h3 font-extrabold">${esc(p.title)}</h2>
                ${p.summary ? `<p class="mt-2 text-body text-muted">${esc(p.summary)}</p>` : ''}
              </a></li>`,
            )
            .join('')}</ul>`
        : `<p class="mt-8 rounded-2xl border border-line bg-surface p-6 text-center text-body text-muted">اولین نوشته‌ها به‌زودی این‌جا منتشر می‌شوند.</p>`
    }`;
}
