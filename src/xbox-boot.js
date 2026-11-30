const motionKey = 'dunsink-dashboard-motion';
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const bladeCount = 12;
const bootStyle = document.createElement('style');
bootStyle.textContent = `
.xbox-boot {
    position: fixed;
    inset: 0;
    z-index: 1000;
    display: grid;
    place-items: center;
    background: #000;
    perspective: 900px;
}
.xbox-orb {
    position: relative;
    width: min(46vw, 17rem);
    aspect-ratio: 1;
    transform-style: preserve-3d;
    animation: xbox-orb-turn 2.4s cubic-bezier(.16, .72, .24, 1) both;
}
.xbox-blade {
    position: absolute;
    left: 50%;
    top: 7%;
    width: 28%;
    height: 86%;
    margin-left: -14%;
    border-radius: 50%;
    background: linear-gradient(90deg, transparent 0%, rgba(110, 200, 50, 0.28) 14%, rgba(198, 255, 120, 0.92) 50%, rgba(110, 200, 50, 0.28) 86%, transparent 100%);
    filter: drop-shadow(0 0 8px rgba(132, 214, 58, 0.65));
    opacity: 0;
    animation: xbox-blade-in 1.45s cubic-bezier(.14, .82, .24, 1) forwards;
    animation-delay: calc(var(--i) * 42ms);
}
.xbox-core {
    position: absolute;
    inset: 34%;
    border-radius: 50%;
    background: radial-gradient(circle, #fff 0%, #e7ffb8 24%, #78c82e 55%, transparent 72%);
    box-shadow: 0 0 80px 30px rgba(90, 170, 40, 0.45);
    opacity: 0;
    animation: xbox-core-in 1.55s ease forwards 0.62s;
}
@keyframes xbox-blade-in {
    0% { opacity: 0; transform: rotateY(calc(var(--i) * 30deg + 240deg)) rotateX(74deg) scale(0.12); }
    100% { opacity: 1; transform: rotateY(calc(var(--i) * 30deg)) rotateX(74deg) scale(1); }
}
@keyframes xbox-orb-turn {
    0% { transform: rotateZ(-24deg) scale(0.82); }
    100% { transform: rotateZ(16deg) scale(1); }
}
@keyframes xbox-core-in {
    0% { opacity: 0; transform: scale(0.35); }
    60% { opacity: 1; transform: scale(1.2); }
    100% { opacity: 0.9; transform: scale(1); }
}
`;
document.head.append(bootStyle);

function motionReduced() {
    try {
        if (localStorage.getItem(motionKey) === 'reduced') return true;
    } catch {
        // Private browsing can block storage. Fall through to the system setting.
    }
    return reducedMotion.matches;
}

function bootOverlay() {
    const root = document.createElement('div');
    root.className = 'xbox-boot';
    root.setAttribute('role', 'status');
    root.setAttribute('aria-label', 'Opening Xbox view');
    const orb = document.createElement('div');
    orb.className = 'xbox-orb';
    for (let index = 0; index < bladeCount; index += 1) {
        const blade = document.createElement('span');
        blade.className = 'xbox-blade';
        blade.style.setProperty('--i', String(index));
        orb.append(blade);
    }
    const core = document.createElement('span');
    core.className = 'xbox-core';
    orb.append(core);
    root.append(orb);
    return root;
}

function playBoot(url) {
    if (document.querySelector('.xbox-boot')) return;
    const overlay = bootOverlay();
    let timer = 0;
    const cancel = event => {
        if (event.key !== 'Escape') return;
        window.clearTimeout(timer);
        overlay.remove();
        document.removeEventListener('keydown', cancel);
    };
    document.body.append(overlay);
    document.addEventListener('keydown', cancel);
    timer = window.setTimeout(() => {
        document.removeEventListener('keydown', cancel);
        location.assign(url);
    }, 2500);
}

document.querySelectorAll('.xbox-link').forEach(link => {
    link.addEventListener('click', event => {
        if (event.defaultPrevented || event.button !== 0) return;
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        if (motionReduced()) return;
        event.preventDefault();
        playBoot(link.href);
    });
});
