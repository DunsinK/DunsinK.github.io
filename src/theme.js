const names = ['home', 'social', 'games', 'media', 'settings', 'discover'];
const dashboard = document.querySelector('.xbox-dashboard');
const homeLayer = dashboard.querySelector('.home-layer');
const panels = names.slice(1).map(name => dashboard.querySelector(`[data-view="${name}"]`));
const channelList = document.querySelector('.xbox-channels');
const before = channelList.querySelector('.channel-before');
const currentSlot = channelList.querySelector('.channel-current');
const after = channelList.querySelector('.channel-after');
const socialPanel = document.getElementById('social');
const avatarHost = document.querySelector('[data-avatar]');
const motionSetting = document.querySelector('.motion-settings');
const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
const motionKey = 'dunsink-dashboard-motion';
const tileSelector = '.xbox-tile, .dash-tile, .social-menu-tile, .game-case, .xbox-neighbor, .view-neighbor';
let current = -1;
let avatarPromise;

function readMotion() {
    try {
        return localStorage.getItem(motionKey) === 'reduced' ? 'reduced' : 'system';
    } catch {
        return 'system';
    }
}

function applyMotion() {
    const setting = motionSetting.querySelector(':checked').value;
    const reduced = setting === 'reduced' || motionPreference.matches;
    document.body.dataset.motion = reduced ? 'reduced' : 'full';
    updateAvatar();
}

function updateAvatar() {
    const visible = panels[current - 1] === socialPanel && !document.hidden;
    if (visible && !avatarPromise) {
        avatarPromise = import('./xbox-avatar.js').then(({ mountXboxAvatar }) => mountXboxAvatar(avatarHost))
            .catch(() => null);
    }
    avatarPromise?.then(controls => {
        if (!controls) return;
        controls.pause();
        if (panels[current - 1] === socialPanel && !document.hidden) {
            if (document.body.dataset.motion === 'reduced') controls.still();
            else controls.resume();
        }
    });
}

function layoutChannels(name) {
    const buttons = [...channelList.querySelectorAll('[data-view]')];
    const index = Math.max(0, buttons.findIndex(button => button.dataset.view === name));
    before.replaceChildren(...buttons.slice(0, index));
    currentSlot.replaceChildren(buttons[index]);
    after.replaceChildren(...buttons.slice(index + 1));
    buttons.forEach((button, buttonIndex) => {
        const selected = buttonIndex === index;
        button.classList.toggle('is-current', selected);
        button.setAttribute('aria-selected', String(selected));
        button.tabIndex = selected ? 0 : -1;
        if (selected) button.setAttribute('aria-current', 'true');
        else button.removeAttribute('aria-current');
    });
}

function place(element, offset, active) {
    element.hidden = false;
    element.classList.toggle('is-offstage', !active);
    element.style.transform = `translateX(${offset * 110}%)`;
    element.inert = !active;
    element.setAttribute('aria-hidden', String(!active));
}

function focusContent() {
    const root = current === 0 ? homeLayer : panels[current - 1];
    root.querySelector('.tile-profile, .game-case, .social-menu-tile, .dash-tile, .xbox-tile, button, a')?.focus();
}

function setView(index, { focus = 'none', updateUrl = false } = {}) {
    current = (index + names.length) % names.length;
    const name = names[current];
    const onHome = current === 0;
    dashboard.dataset.view = name;
    place(homeLayer, onHome ? 0 : -1, onHome);
    panels.forEach((panel, panelIndex) => {
        const offset = panelIndex + 1 - current;
        place(panel, offset, offset === 0);
    });
    layoutChannels(name);
    updateAvatar();
    if (updateUrl) {
        const nextHash = name === 'home' ? location.pathname + location.search : `#${name}`;
        if ((name === 'home' && location.hash) || (name !== 'home' && location.hash !== `#${name}`)) {
            history.pushState(null, '', nextHash);
        }
        window.scrollTo(0, 0);
    }
    if (focus === 'content') focusContent();
    if (focus === 'channel') currentSlot.querySelector('[data-view]')?.focus();
}

function indexFromHash() {
    const index = names.indexOf(location.hash.slice(1));
    return index >= 0 ? index : 0;
}

function moveFocus(event) {
    const active = event.target.closest(tileSelector);
    if (!active) {
        homeLayer.querySelector('.tile-profile')?.focus();
        event.preventDefault();
        return;
    }
    const origin = active.getBoundingClientRect();
    const direction = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
    const [x, y] = direction;
    let nearest;
    let distance = Infinity;
    for (const tile of document.querySelectorAll(tileSelector)) {
        if (tile === active || tile.closest('[inert]') || !tile.getClientRects().length) continue;
        const rect = tile.getBoundingClientRect();
        const dx = rect.left + rect.width / 2 - (origin.left + origin.width / 2);
        const dy = rect.top + rect.height / 2 - (origin.top + origin.height / 2);
        const forward = dx * x + dy * y;
        if (forward <= 1) continue;
        const cost = forward + Math.abs(dx * y - dy * x) * 2;
        if (cost < distance) {
            nearest = tile;
            distance = cost;
        }
    }
    event.preventDefault();
    nearest?.focus();
}

channelList.addEventListener('click', event => {
    const button = event.target.closest('[data-view]');
    if (!button) return;
    setView(names.indexOf(button.dataset.view), { focus: 'content', updateUrl: true });
});

dashboard.addEventListener('click', event => {
    const button = event.target.closest('[data-view-target]');
    if (!button) return;
    setView(names.indexOf(button.dataset.viewTarget), { focus: 'content', updateUrl: true });
});

for (const tile of document.querySelectorAll('.social-menu-tile')) {
    const select = () => {
        for (const item of document.querySelectorAll('.social-menu-tile')) {
            item.classList.toggle('is-selected', item === tile);
        }
    };
    tile.addEventListener('focus', select);
    tile.addEventListener('mouseenter', select);
}

document.addEventListener('keydown', event => {
    if (document.querySelector('dialog[open]')) return;
    if (!event.key.startsWith('Arrow') || event.altKey || event.ctrlKey || event.metaKey) return;
    if (/INPUT|TEXTAREA|SELECT/.test(event.target.tagName)) return;
    if (event.target.closest('.xbox-channels')) {
        if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
        event.preventDefault();
        setView(current + (event.key === 'ArrowRight' ? 1 : -1), { focus: 'channel', updateUrl: true });
        return;
    }
    moveFocus(event);
});

for (const launch of document.querySelectorAll('[data-play]')) {
    launch.addEventListener('click', async () => {
        const status = document.querySelector('.game-load-error');
        status.textContent = '';
        launch.setAttribute('aria-busy', 'true');
        try {
            const { openRoverGame } = await import('./games/roverSignal.js');
            openRoverGame();
        } catch (error) {
            console.error(error);
            status.textContent = 'Rover Signal could not start. Try again.';
        } finally {
            launch.removeAttribute('aria-busy');
        }
    });
}

motionSetting.querySelector(`[value="${readMotion()}"]`).checked = true;
motionSetting.addEventListener('change', event => {
    try {
        localStorage.setItem(motionKey, event.target.value);
    } catch {
        // The setting still applies to this page.
    }
    applyMotion();
});
motionPreference.addEventListener('change', applyMotion);
document.addEventListener('visibilitychange', updateAvatar);
window.addEventListener('hashchange', () => setView(indexFromHash()));
applyMotion();
setView(indexFromHash());
requestAnimationFrame(() => dashboard.classList.add('is-ready'));
