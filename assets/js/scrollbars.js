const viewport = document.scrollingElement;
const main = document.querySelector('main');
const scrollAreas = 'pre, .table-wrapper, .rank-table-wrapper, .stats-section .content, textarea';
const railSize = 12;
const minThumb = 28;
const railsByArea = new Map();
let frame = 0;

const layer = document.createElement('div');
layer.className = 'scroll-rails';
layer.setAttribute('aria-hidden', 'true');
document.body.append(layer);

function schedule() {
    if (!frame) frame = requestAnimationFrame(draw);
}

const sizes = new ResizeObserver(schedule);
sizes.observe(main);

function createRail(area, axis) {
    const vertical = axis === 'y';
    const position = vertical ? 'scrollTop' : 'scrollLeft';
    const pointer = vertical ? 'clientY' : 'clientX';
    const origin = vertical ? 'top' : 'left';
    const dimension = vertical ? 'height' : 'width';
    const track = document.createElement('div');
    const thumb = document.createElement('span');
    track.className = 'scroll-rail';
    track.dataset.axis = axis;
    thumb.className = 'scroll-thumb';
    track.append(thumb);
    layer.append(track);

    let travel = 0;
    let scrollRange = 0;
    let drag;

    function move(event) {
        if (event.pointerId !== drag?.id || travel <= 0) return;
        const offset = event[pointer] - track.getBoundingClientRect()[origin] - drag.offset;
        area[position] = Math.max(0, Math.min(1, offset / travel)) * scrollRange;
    }

    track.addEventListener('pointerdown', event => {
        if (event.button !== 0 || drag || travel <= 0) return;
        event.preventDefault();
        const thumbBox = thumb.getBoundingClientRect();
        drag = {
            id: event.pointerId,
            offset: event.target === thumb ? event[pointer] - thumbBox[origin] : thumbBox[dimension] / 2,
        };
        track.dataset.dragging = '';
        track.setPointerCapture(drag.id);
        move(event);
    });
    track.addEventListener('pointermove', move);
    track.addEventListener('lostpointercapture', () => {
        drag = undefined;
        delete track.dataset.dragging;
    });

    return {
        draw(metrics, otherAxis) {
            const { rect } = metrics;
            const { visible, total, offset } = metrics[axis];
            scrollRange = total - visible;
            const trackLength = rect[dimension] - (otherAxis ? railSize : 0);
            track.hidden = visible === 0 || scrollRange < 2 || trackLength <= minThumb;
            if (track.hidden) return;

            const length = Math.max(minThumb, trackLength * visible / total);
            travel = trackLength - length;
            const thumbOffset = travel * Math.max(0, Math.min(1, offset / scrollRange));
            Object.assign(track.style, {
                left: (vertical ? rect.right - railSize : rect.left) + 'px',
                top: (vertical ? rect.top : rect.bottom - railSize) + 'px',
                width: (vertical ? railSize : trackLength) + 'px',
                height: (vertical ? trackLength : railSize) + 'px',
            });
            thumb.style[dimension] = length + 'px';
            thumb.style.transform = vertical ? `translateY(${thumbOffset}px)` : `translateX(${thumbOffset}px)`;
        },
        remove() { track.remove(); },
    };
}

function measure(area) {
    const width = area.clientWidth;
    const height = area.clientHeight;
    const rect = area === viewport
        ? { top: 0, left: 0, right: width, bottom: height, width, height }
        : area.getBoundingClientRect();
    return {
        rect,
        x: { visible: width, total: area.scrollWidth, offset: area.scrollLeft },
        y: { visible: height, total: area.scrollHeight, offset: area.scrollTop },
    };
}

function draw() {
    frame = 0;
    const areas = new Map([viewport, ...main.querySelectorAll(scrollAreas)].map(area => [area, measure(area)]));
    for (const [area, rails] of railsByArea) {
        if (areas.has(area)) continue;
        rails.x.remove();
        rails.y.remove();
        sizes.unobserve(area);
        railsByArea.delete(area);
    }

    for (const [area, metrics] of areas) {
        let rails = railsByArea.get(area);
        if (!rails) {
            rails = { x: createRail(area, 'x'), y: createRail(area, 'y'), addedTabStop: false };
            railsByArea.set(area, rails);
            if (area !== viewport) sizes.observe(area);
        }
        const horizontal = metrics.x.total - metrics.x.visible > 1;
        const vertical = metrics.y.total - metrics.y.visible > 1;
        if (area !== viewport && area.tabIndex < 0 && !area.hasAttribute('tabindex') && (horizontal || vertical)) {
            area.tabIndex = 0;
            rails.addedTabStop = true;
        } else if (rails.addedTabStop && !horizontal && !vertical) {
            area.removeAttribute('tabindex');
            rails.addedTabStop = false;
        }
        rails.x.draw(metrics, vertical);
        rails.y.draw(metrics, horizontal);
    }
}

new MutationObserver(schedule).observe(main, {
    subtree: true,
    childList: true,
    attributes: true,
    attributeFilter: ['class', 'hidden', 'open', 'style'],
});
window.addEventListener('hashchange', schedule);
window.addEventListener('resize', schedule);
document.addEventListener('scroll', schedule, { capture: true, passive: true });
schedule();
