const map = [
    '.......',
    '.##.#S.',
    '....#..',
    '.S#....',
    '..#.##.',
    '....S..',
    'B......'
];

const batteryLimit = 32;
const base = map.join('').indexOf('B');
const columns = map[0].length;
const signals = map.join('').split('').flatMap((cell, index) => cell === 'S' ? [index] : []);
const vectors = { up: [0, -1], left: [-1, 0], down: [0, 1], right: [1, 0] };
const keys = { arrowup: 'up', w: 'up', arrowleft: 'left', a: 'left', arrowdown: 'down', s: 'down', arrowright: 'right', d: 'right' };

const dialog = document.querySelector('.rover-dialog');
const board = dialog.querySelector('[data-board]');
const status = dialog.querySelector('[data-game-status]');
const batteryDisplay = dialog.querySelector('[data-battery]');
const signalsDisplay = dialog.querySelector('[data-signals]');
const cells = [];
let position;
let remaining;
let collected;
let finished;

for (const cell of map.join('')) {
    const tile = document.createElement('span');
    tile.className = cell === '#' ? 'rover-cell rock' : 'rover-cell';
    tile.setAttribute('aria-hidden', 'true');
    board.append(tile);
    cells.push(tile);
}

function draw() {
    cells.forEach((tile, index) => {
        const kind = index === position ? 'rover' : index === base ? 'base' :
            signals.includes(index) && !collected.has(index) ? 'signal' : '';
        tile.dataset.kind = kind;
        tile.textContent = { rover: '◆', base: '⌂', signal: '✳' }[kind] ?? '';
    });
    batteryDisplay.textContent = remaining;
    signalsDisplay.textContent = `${collected.size} / ${signals.length}`;
    const row = Math.floor(position / columns) + 1;
    const column = position % columns + 1;
    board.setAttribute('aria-label', `Rover board. Row ${row}, column ${column}. Battery ${remaining}. ${collected.size} signals recovered.`);
}

function restart() {
    position = base;
    remaining = batteryLimit;
    collected = new Set();
    finished = false;
    status.textContent = 'Rover ready at base. Find the three signals marked ✳.';
    draw();
    board.focus();
}

function move(direction) {
    if (finished) return;
    const [dx, dy] = vectors[direction];
    const x = position % columns + dx;
    const y = Math.floor(position / columns) + dy;
    const tile = map[y]?.[x];
    if (!tile || tile === '#') {
        status.textContent = 'Path blocked.';
        return;
    }
    position = y * columns + x;
    remaining -= 1;
    const foundSignal = tile === 'S' && !collected.has(position);
    if (foundSignal) collected.add(position);

    if (position === base && collected.size === signals.length) {
        status.textContent = `Mission complete. All signals recovered with ${remaining} battery remaining.`;
        finished = true;
    } else if (remaining === 0) {
        status.textContent = 'Battery depleted. Restart to try another route.';
        finished = true;
    } else if (collected.size === signals.length) {
        status.textContent = 'All signals recovered. Head back to base.';
    } else if (foundSignal) {
        status.textContent = `Signal recovered. ${signals.length - collected.size} remaining.`;
    } else {
        status.textContent = '';
    }
    draw();
}

dialog.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const direction = keys[event.key.toLowerCase()];
    if (!direction) return;
    event.preventDefault();
    move(direction);
});
for (const button of dialog.querySelectorAll('[data-move]')) {
    button.addEventListener('click', () => move(button.dataset.move));
}
dialog.querySelector('[data-restart-game]').addEventListener('click', restart);
dialog.querySelector('[data-close-game]').addEventListener('click', () => dialog.close());

export function openRoverGame() {
    if (dialog.open) return;
    dialog.showModal();
    restart();
}
