const tabs = [...document.querySelectorAll('[role="tab"]')];
const panels = tabs.map(tab => document.getElementById(tab.getAttribute('aria-controls')));
const socialPanel = document.getElementById('social');
const avatarHost = document.querySelector('[data-avatar]');
const motionSetting = document.querySelector('.motion-settings');
const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
const motionKey = 'dunsink-dashboard-motion';
let selected = -1;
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
    const visible = selected >= 0 && panels[selected] === socialPanel && !document.hidden;
    if (visible && !avatarPromise) {
        avatarPromise = import('./xbox-avatar.js').then(({ mountXboxAvatar }) => mountXboxAvatar(avatarHost))
            .catch(() => null);
    }
    avatarPromise?.then(controls => {
        if (!controls) return;
        controls.pause();
        if (panels[selected] === socialPanel && !document.hidden) {
            if (document.body.dataset.motion === 'reduced') controls.still();
            else controls.resume();
        }
    });
}

function openChannel(index, { focus = false, updateUrl = false } = {}) {
    if (index < 0) return;
    const panel = panels[index];
    if (index !== selected) {
        selected = index;
        tabs.forEach((tab, position) => {
            const active = index === position;
            tab.setAttribute('aria-selected', String(active));
            tab.tabIndex = active ? 0 : -1;
            panels[position].hidden = !active;
        });
        updateAvatar();
    }
    if (updateUrl && location.hash !== `#${panel.id}`) history.pushState(null, '', `#${panel.id}`);
    if (focus) tabs[index].focus();
}

function syncChannel() {
    const focused = document.activeElement;
    const wasInChannel = tabs.includes(focused) || panels[selected]?.contains(focused);
    const index = Math.max(0, panels.findIndex(panel => `#${panel.id}` === location.hash));
    openChannel(index, { focus: wasInChannel && index !== selected });
}

tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => openChannel(index, { updateUrl: true }));
    tab.addEventListener('keydown', event => {
        const destinations = {
            ArrowLeft: (index + tabs.length - 1) % tabs.length,
            ArrowRight: (index + 1) % tabs.length,
            Home: 0,
            End: tabs.length - 1
        };
        if (!Object.hasOwn(destinations, event.key)) return;
        event.preventDefault();
        openChannel(destinations[event.key], { focus: true, updateUrl: true });
    });
});

const directions = {
    ArrowLeft: [-1, 0],
    ArrowRight: [1, 0],
    ArrowUp: [0, -1],
    ArrowDown: [0, 1]
};

for (const panel of panels) {
    panel.addEventListener('keydown', event => {
        const direction = directions[event.key];
        if (!direction || !event.target.matches('.dash-tile') || event.altKey || event.ctrlKey || event.metaKey) return;
        const origin = event.target.getBoundingClientRect();
        const [x, y] = direction;
        let nearest;
        let distance = Infinity;
        for (const tile of panel.querySelectorAll('.dash-tile:not([hidden])')) {
            const rect = tile.getBoundingClientRect();
            const dx = rect.left + rect.width / 2 - (origin.left + origin.width / 2);
            const dy = rect.top + rect.height / 2 - (origin.top + origin.height / 2);
            const forward = dx * x + dy * y;
            if (forward <= 0) continue;
            const offset = Math.abs(dx * y - dy * x);
            const cost = forward + offset * 2;
            if (cost < distance) {
                nearest = tile;
                distance = cost;
            }
        }
        if (nearest) {
            event.preventDefault();
            nearest.focus();
        }
    });
}

document.querySelector('[role="tablist"]').hidden = false;
for (const shortcut of document.querySelectorAll('[data-channel]')) {
    shortcut.hidden = false;
    shortcut.addEventListener('click', event => {
        if (event.ctrlKey || event.shiftKey || event.metaKey || event.altKey) return;
        event.preventDefault();
        openChannel(panels.findIndex(panel => panel.id === shortcut.dataset.channel), { focus: true, updateUrl: true });
    });
}

const gameLaunch = document.querySelector('[data-play]');
gameLaunch.addEventListener('click', async () => {
    const status = document.querySelector('.game-load-error');
    status.textContent = '';
    gameLaunch.setAttribute('aria-busy', 'true');
    try {
        const { openRoverGame } = await import('./games/roverSignal.js');
        if (panels[selected].id === 'games') openRoverGame();
    } catch (error) {
        console.error(error);
        status.textContent = 'Rover Signal could not start. Try again.';
    } finally {
        gameLaunch.removeAttribute('aria-busy');
    }
});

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
window.addEventListener('hashchange', syncChannel);
applyMotion();
syncChannel();
