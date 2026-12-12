const articleLinks = [...document.querySelectorAll('.site-nav a[href^="#"]')];
const wallpaper = document.querySelector('.wallpaper img');
let previousArticle = null;

function revealWallpaper() {
    if (wallpaper.naturalWidth) wallpaper.classList.add('is-loaded');
}

if (wallpaper.complete) revealWallpaper();
else wallpaper.addEventListener('load', revealWallpaper, { once: true });

function updateArticle() {
    const article = document.querySelector('.article-panel:target, .article-panel:has(:target)');
    if (article === previousArticle) return;

    for (const link of articleLinks) {
        if (link.hash === '#' + article?.id) {
            link.setAttribute('aria-current', 'location');
        } else {
            link.removeAttribute('aria-current');
        }
    }

    if (article) {
        article.querySelector('.article-title').focus({ preventScroll: true });
    } else if (previousArticle) {
        const previousLink = articleLinks.find(link => link.hash === '#' + previousArticle.id);
        previousLink?.focus({ preventScroll: true });
    }
    previousArticle = article;
}

// Let the browser finish initial fragment navigation before moving focus.
window.addEventListener('pageshow', () => requestAnimationFrame(updateArticle));
window.addEventListener('hashchange', updateArticle);
document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && previousArticle) location.hash = '';
});
document.addEventListener('click', event => {
    if (previousArticle && event.target.matches('body, .site-layout, .site-content')) {
        location.hash = '';
    }
});
