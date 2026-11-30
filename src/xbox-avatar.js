let THREE;

function loadThreeJsForAvatar() {
    return new Promise((resolve, reject) => {
        if (window.THREE) {
            resolve(window.THREE);
            return;
        }
        const script = document.createElement('script');
        script.src = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';
        script.onload = () => window.THREE ? resolve(window.THREE) : reject(new Error('Three.js was unavailable.'));
        script.onerror = () => reject(new Error('Three.js could not be loaded.'));
        document.head.append(script);
    });
}

function buildDunsinAvatar() {
    const avatar = new THREE.Group();
    const skin = new THREE.MeshStandardMaterial({ color: 0x5a3a28, roughness: 0.72, metalness: 0.05 });
    const shirt = new THREE.MeshStandardMaterial({ color: 0xf4f4f4, roughness: 0.55 });
    const hair = new THREE.MeshStandardMaterial({ color: 0x1a1210, roughness: 0.95 });
    const pants = new THREE.MeshStandardMaterial({ color: 0x1c1c1e, roughness: 0.85 });
    const shoes = new THREE.MeshStandardMaterial({ color: 0xe8e8e8, roughness: 0.5 });

    const hips = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.3, 0.35, 10), pants);
    hips.position.y = 0.85;
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.3, 0.85, 12), shirt);
    torso.position.y = 1.45;
    torso.castShadow = true;
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.045, 8, 16, Math.PI), shirt);
    collar.position.set(0, 1.88, 0.02);
    collar.rotation.x = Math.PI / 2;

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.42, 18, 14), skin);
    head.position.y = 2.42;
    head.scale.set(1, 1.05, 0.95);
    head.castShadow = true;

    /* Short textured afro that stays above the brow line. */
    const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.4, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.36), hair);
    hairCap.position.y = 2.58;
    hairCap.scale.set(1.08, 0.85, 1.05);
    for (let index = 0; index < 22; index += 1) {
        const coil = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), hair);
        const angle = (index / 22) * Math.PI * 2;
        const radius = 0.22 + (index % 3) * 0.035;
        const y = 2.68 + (index % 2) * 0.04;
        const z = Math.sin(angle) * radius * 0.9;
        /* Keep coils off the front of the face. */
        if (z > 0.28) continue;
        coil.position.set(Math.cos(angle) * radius, y, z);
        avatar.add(coil);
    }

    const eyeMat = new THREE.MeshStandardMaterial({ color: 0x1a100c, roughness: 0.4 });
    const white = new THREE.MeshStandardMaterial({ color: 0xf7f2ea, roughness: 0.4 });
    [-0.13, 0.13].forEach(x => {
        const whiteEye = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), white);
        whiteEye.position.set(x, 2.44, 0.36);
        whiteEye.scale.set(1, 0.85, 0.55);
        const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), eyeMat);
        pupil.position.set(x, 2.44, 0.4);
        avatar.add(whiteEye, pupil);
    });

    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.025, 0.04), hair);
    const browL = brow.clone();
    browL.position.set(-0.13, 2.54, 0.37);
    browL.rotation.z = 0.12;
    const browR = brow.clone();
    browR.position.set(0.13, 2.54, 0.37);
    browR.rotation.z = -0.12;

    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 10), skin);
    nose.position.set(0, 2.36, 0.4);
    nose.scale.set(0.9, 0.75, 0.7);

    const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.035, 0.04), new THREE.MeshStandardMaterial({ color: 0x7a3d3d, roughness: 0.6 }));
    mouth.position.set(0, 2.24, 0.38);

    const chain = new THREE.Mesh(
        new THREE.TorusGeometry(0.17, 0.012, 8, 20),
        new THREE.MeshStandardMaterial({ color: 0xd7c28a, metalness: 0.8, roughness: 0.35 })
    );
    chain.position.set(0, 1.95, 0.05);
    chain.rotation.x = Math.PI / 2.4;

    const makeArm = side => {
        const arm = new THREE.Group();
        const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.55, 8), shirt);
        upper.position.y = -0.2;
        const hand = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 10), skin);
        hand.position.y = -0.52;
        arm.add(upper, hand);
        arm.position.set(side * 0.48, 1.7, 0);
        arm.rotation.z = side * 0.18;
        return arm;
    };

    const makeLeg = side => {
        const leg = new THREE.Group();
        const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.55, 8), pants);
        thigh.position.y = 0.45;
        const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.12, 0.32), shoes);
        shoe.position.set(0, 0.08, 0.04);
        leg.add(thigh, shoe);
        leg.position.set(side * 0.16, 0, 0);
        return leg;
    };

    avatar.add(hips, torso, collar, head, hairCap, browL, browR, nose, mouth, chain, makeArm(-1), makeArm(1), makeLeg(-1), makeLeg(1));
    return avatar;
}

function createXboxAvatar(canvasHost) {
    const width = () => canvasHost.clientWidth || 320;
    const height = () => canvasHost.clientHeight || 380;
    const scene = new THREE.Scene();
    scene.fog = new THREE.Fog(0x6d7271, 6, 14);
    const camera = new THREE.PerspectiveCamera(32, width() / height(), 0.1, 40);
    camera.position.set(0, 1.7, 6.2);
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x000000, 0);
    renderer.shadowMap.enabled = true;
    canvasHost.append(renderer.domElement);

    scene.add(new THREE.HemisphereLight(0xffffff, 0x444444, 1.05));
    const key = new THREE.DirectionalLight(0xffffff, 1.15);
    key.position.set(2.5, 5, 3);
    key.castShadow = true;
    scene.add(key);
    const fill = new THREE.DirectionalLight(0xb7c7d8, 0.45);
    fill.position.set(-3, 2, 2);
    scene.add(fill);

    const floor = new THREE.Mesh(
        new THREE.CircleGeometry(1.6, 32),
        new THREE.ShadowMaterial({ opacity: 0.28 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    const avatar = buildDunsinAvatar();
    avatar.traverse(obj => {
        if (obj.isMesh) {
            obj.castShadow = true;
            obj.receiveShadow = true;
        }
    });
    scene.add(avatar);
    camera.lookAt(0, 1.55, 0);

    let frame = 0;
    const clock = new THREE.Clock();
    const resize = () => {
        const w = width();
        const h = height();
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h, false);
    };
    const animate = () => {
        const t = clock.getElapsedTime();
        avatar.rotation.y = Math.sin(t * 0.55) * 0.28;
        avatar.position.y = Math.sin(t * 1.4) * 0.02;
        renderer.render(scene, camera);
        frame = requestAnimationFrame(animate);
    };
    const renderStill = () => {
        avatar.rotation.y = 0.12;
        avatar.position.y = 0;
        renderer.render(scene, camera);
    };
    const observer = new ResizeObserver(() => {
        resize();
        if (!frame && canvasHost.clientWidth) renderStill();
    });
    observer.observe(canvasHost);
    resize();
    renderStill();
    canvasHost.classList.add('avatar-rendered');
    renderer.domElement.addEventListener('webglcontextlost', () => canvasHost.classList.remove('avatar-rendered'));
    renderer.domElement.addEventListener('webglcontextrestored', () => canvasHost.classList.add('avatar-rendered'));

    return {
        resume: () => {
            if (frame) return;
            clock.start();
            resize();
            animate();
        },
        pause: () => {
            cancelAnimationFrame(frame);
            frame = 0;
        },
        still: () => {
            resize();
            renderStill();
        }
    };
}

export async function mountXboxAvatar(canvasHost) {
    THREE = await loadThreeJsForAvatar();
    return createXboxAvatar(canvasHost);
}
