/**
 * KAGE // AUTO — Scroll-Driven 3D WebGL Sanctuary
 * Inspired by @designcodeio/threeui KageLandingPage:
 * Obsidian Torii wind-tunnel arches, crimson volumetric mist, floating embers,
 * reflective horizon grid, and a sculpted aerodynamic GT speedform.
 * Includes a silky Canvas 2D fallback if WebGL or Three.js CDN is unavailable.
 */

(function () {
  const canvas = document.getElementById("kage-canvas");
  if (!canvas) return;

  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const state = {
    scrollTarget: 0,
    scroll: 0,
    mouseX: 0,
    mouseY: 0,
    targetMouseX: 0,
    targetMouseY: 0
  };

  function updateScrollTarget() {
    const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    state.scrollTarget = Math.min(1, Math.max(0, window.scrollY / max));
  }

  window.addEventListener("scroll", updateScrollTarget, { passive: true });
  window.addEventListener("resize", updateScrollTarget, { passive: true });
  window.addEventListener(
    "pointermove",
    (e) => {
      state.targetMouseX = (e.clientX / window.innerWidth - 0.5) * 2;
      state.targetMouseY = (e.clientY / window.innerHeight - 0.5) * 2;
    },
    { passive: true }
  );
  updateScrollTarget();

  function initThree() {
    const THREE = window.THREE;
    if (!THREE) return false;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        alpha: true,
        powerPreference: "high-performance"
      });
    } catch (err) {
      return false;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(window.innerWidth, window.innerHeight, false);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x060406, 0.048);

    const camera = new THREE.PerspectiveCamera(44, window.innerWidth / window.innerHeight, 0.1, 120);
    camera.position.set(0, 2.2, 11.5);

    // Lighting — Crimson rim + cool moonlit fill
    const ambient = new THREE.AmbientLight(0x282630, 1.3);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xf8f3eb, 1.4);
    keyLight.position.set(8, 12, 9);
    scene.add(keyLight);

    const crimsonSun = new THREE.PointLight(0xe0231c, 6.5, 42, 1.4);
    crimsonSun.position.set(0, 4.5, -14);
    scene.add(crimsonSun);

    const rimLeft = new THREE.PointLight(0xff3b33, 2.8, 22);
    rimLeft.position.set(-7, 2.2, 2);
    scene.add(rimLeft);

    const rimRight = new THREE.PointLight(0x3a4868, 1.8, 24);
    rimRight.position.set(8, 3.0, 4);
    scene.add(rimRight);

    // Glowing Crimson Moon / Sun Halo behind the main Torii Gate
    const sunGeo = new THREE.CircleGeometry(5.6, 64);
    const sunMat = new THREE.MeshBasicMaterial({
      color: 0xe0231c,
      transparent: true,
      opacity: 0.2,
      fog: false
    });
    const sunDisc = new THREE.Mesh(sunGeo, sunMat);
    sunDisc.position.set(0, 3.6, -24);
    scene.add(sunDisc);

    const sunRingGeo = new THREE.RingGeometry(5.65, 5.78, 72);
    const sunRingMat = new THREE.MeshBasicMaterial({
      color: 0xff3b33,
      transparent: true,
      opacity: 0.45,
      side: THREE.DoubleSide,
      fog: false
    });
    const sunRing = new THREE.Mesh(sunRingGeo, sunRingMat);
    sunRing.position.copy(sunDisc.position);
    sunRing.position.z += 0.05;
    scene.add(sunRing);

    // Minimalist Obsidian Floor + Subtle Perspective Grid
    const floorGeo = new THREE.PlaneGeometry(140, 140);
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x070709,
      metalness: 0.85,
      roughness: 0.28
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.02;
    scene.add(floor);

    const grid = new THREE.GridHelper(120, 48, 0x451212, 0x16161d);
    grid.position.y = 0.0;
    grid.material.transparent = true;
    grid.material.opacity = 0.45;
    scene.add(grid);

    // Torii Wind-Tunnel Arches Group
    const archGroup = new THREE.Group();
    const pillarMat = new THREE.MeshStandardMaterial({
      color: 0x0e0e13,
      metalness: 0.72,
      roughness: 0.34
    });
    const neonMat = new THREE.MeshBasicMaterial({
      color: 0xe0231c,
      transparent: true,
      opacity: 0.82
    });

    function buildToriiArch(zPos, scale) {
      const g = new THREE.Group();
      const pillarH = 6.2 * scale;
      const span = 5.4 * scale;
      const pillarGeo = new THREE.BoxGeometry(0.32 * scale, pillarH, 0.32 * scale);

      const left = new THREE.Mesh(pillarGeo, pillarMat);
      left.position.set(-span, pillarH / 2, 0);
      g.add(left);

      const right = new THREE.Mesh(pillarGeo, pillarMat);
      right.position.set(span, pillarH / 2, 0);
      g.add(right);

      const topBeamGeo = new THREE.BoxGeometry(span * 2.48, 0.36 * scale, 0.48 * scale);
      const topBeam = new THREE.Mesh(topBeamGeo, pillarMat);
      topBeam.position.set(0, pillarH, 0);
      g.add(topBeam);

      const subBeamGeo = new THREE.BoxGeometry(span * 2.15, 0.16 * scale, 0.24 * scale);
      const subBeam = new THREE.Mesh(subBeamGeo, pillarMat);
      subBeam.position.set(0, pillarH - 0.85 * scale, 0);
      g.add(subBeam);

      const glowStripGeo = new THREE.BoxGeometry(span * 2.02, 0.045 * scale, 0.06 * scale);
      const glowStrip = new THREE.Mesh(glowStripGeo, neonMat);
      glowStrip.position.set(0, pillarH - 0.94 * scale, 0.14 * scale);
      g.add(glowStrip);

      const sideStripGeo = new THREE.BoxGeometry(0.04 * scale, pillarH * 0.72, 0.05 * scale);
      const lStrip = new THREE.Mesh(sideStripGeo, neonMat);
      lStrip.position.set(-span + 0.17 * scale, pillarH * 0.36, 0.15 * scale);
      g.add(lStrip);

      const rStrip = new THREE.Mesh(sideStripGeo, neonMat);
      rStrip.position.set(span - 0.17 * scale, pillarH * 0.36, 0.15 * scale);
      g.add(rStrip);

      g.position.z = zPos;
      return g;
    }

    for (let i = 0; i < 6; i++) {
      archGroup.add(buildToriiArch(-i * 7.2 - 3.5, 1 + i * 0.08));
    }
    scene.add(archGroup);

    // Central Aerodynamic GT Speedform Sculpture (Wireframe + Translucent Obsidian Core)
    const speedform = new THREE.Group();
    speedform.position.set(0, 1.35, 0.4);

    // Profile curve mimicking a sleek low-slung hypercar silhouette
    const curvePts = [
      new THREE.Vector2(0.01, -2.55),
      new THREE.Vector2(0.32, -2.3),
      new THREE.Vector2(0.56, -1.65),
      new THREE.Vector2(0.62, -0.9),
      new THREE.Vector2(0.95, -0.25),
      new THREE.Vector2(0.98, 0.55),
      new THREE.Vector2(0.76, 1.35),
      new THREE.Vector2(0.58, 2.05),
      new THREE.Vector2(0.42, 2.45),
      new THREE.Vector2(0.01, 2.65)
    ];

    const bodyGeo = new THREE.LatheGeometry(curvePts, 36);
    bodyGeo.rotateX(Math.PI / 2);
    bodyGeo.scale(1.52, 0.56, 1.0);
    bodyGeo.computeVertexNormals();

    const bodyMat = new THREE.MeshStandardMaterial({
      color: 0x101016,
      metalness: 0.9,
      roughness: 0.22,
      transparent: true,
      opacity: 0.72
    });
    const bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
    speedform.add(bodyMesh);

    const wireGeo = new THREE.WireframeGeometry(bodyGeo);
    const wireMat = new THREE.LineBasicMaterial({
      color: 0xe0231c,
      transparent: true,
      opacity: 0.34
    });
    const wireMesh = new THREE.LineSegments(wireGeo, wireMat);
    wireMesh.scale.setScalar(1.006);
    speedform.add(wireMesh);

    // Sleek glowing airflow streamlines wrapping around the speedform
    const streamGroup = new THREE.Group();
    const streamMat = new THREE.LineBasicMaterial({
      color: 0xff423a,
      transparent: true,
      opacity: 0.52
    });
    for (let s = -2; s <= 2; s++) {
      const pts = [];
      for (let t = 0; t <= 48; t++) {
        const u = t / 48;
        const z = -4.2 + u * 8.4;
        const arch = Math.exp(-Math.pow((z + 0.1) / 2.2, 2));
        const y = 0.08 + arch * (0.72 - Math.abs(s) * 0.12);
        const x = s * 0.42 + arch * s * 0.12;
        pts.push(new THREE.Vector3(x, y, z));
      }
      const lineGeo = new THREE.BufferGeometry().setFromPoints(pts);
      streamGroup.add(new THREE.Line(lineGeo, streamMat));
    }
    streamGroup.position.y = -0.3;
    speedform.add(streamGroup);

    // Minimalist halo wheels / brake glow rings
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xe0231c,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.48
    });
    const wheelRingGeo = new THREE.RingGeometry(0.42, 0.45, 32);
    const wheelPositions = [
      [-1.08, -0.32, 1.48],
      [1.08, -0.32, 1.48],
      [-1.12, -0.32, -1.32],
      [1.12, -0.32, -1.32]
    ];
    wheelPositions.forEach(([x, y, z]) => {
      const w = new THREE.Mesh(wheelRingGeo, ringMat);
      w.position.set(x, y, z);
      w.rotation.y = Math.PI / 2;
      speedform.add(w);
    });

    scene.add(speedform);

    // Pedestal ring on floor under the speedform
    const pedGeo = new THREE.RingGeometry(3.15, 3.22, 96);
    const pedMat = new THREE.MeshBasicMaterial({
      color: 0xe0231c,
      transparent: true,
      opacity: 0.34,
      side: THREE.DoubleSide
    });
    const pedestal = new THREE.Mesh(pedGeo, pedMat);
    pedestal.rotation.x = -Math.PI / 2;
    pedestal.position.set(0, 0.02, 0.4);
    scene.add(pedestal);

    // Floating Crimson Embers & Atmospheric Motes
    const particleCount = 420;
    const positions = new Float32Array(particleCount * 3);
    const speeds = new Float32Array(particleCount);
    for (let i = 0; i < particleCount; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 44;
      positions[i * 3 + 1] = Math.random() * 14;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 56 - 10;
      speeds[i] = 0.004 + Math.random() * 0.012;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    const pMat = new THREE.PointsMaterial({
      color: 0xff4940,
      size: 0.09,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const embers = new THREE.Points(pGeo, pMat);
    scene.add(embers);

    function resize() {
      const w = window.innerWidth;
      const h = window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    }
    window.addEventListener("resize", resize);

    let time = 0;
    function animate() {
      if (!prefersReducedMotion) {
        time += 0.008;
      }

      // Smooth damped interpolation
      state.scroll += (state.scrollTarget - state.scroll) * 0.055;
      state.mouseX += (state.targetMouseX - state.mouseX) * 0.04;
      state.mouseY += (state.targetMouseY - state.mouseY) * 0.04;

      const s = state.scroll;

      // Scroll-choreographed camera path through the Kage wind tunnel
      const camX = Math.sin(s * Math.PI * 1.35) * 3.4 + state.mouseX * 0.85;
      const camY = 1.85 + s * 2.8 - state.mouseY * 0.45;
      const camZ = 10.6 - s * 14.5;
      camera.position.set(camX, camY, camZ);
      camera.lookAt(state.mouseX * 0.45, 1.35 + s * 0.6, -2.5 - s * 8);

      // Gentle speedform motion
      speedform.rotation.y = Math.sin(time * 0.45) * 0.35 + s * 2.4 + state.mouseX * 0.14;
      speedform.position.y = 1.28 + Math.sin(time * 1.1) * 0.06;
      pedestal.rotation.z = time * 0.12;

      // Breath on crimson sun
      sunMat.opacity = 0.16 + Math.sin(time * 0.8) * 0.04;
      crimsonSun.intensity = 6.0 + Math.sin(time * 0.8) * 1.2;

      // Subtle rising embers
      if (!prefersReducedMotion) {
        const attr = pGeo.getAttribute("position");
        for (let i = 0; i < particleCount; i++) {
          let y = attr.getY(i) + speeds[i];
          if (y > 14) y = 0.2;
          attr.setY(i, y);
        }
        attr.needsUpdate = true;
      }

      renderer.render(scene, camera);
      requestAnimationFrame(animate);
    }

    animate();
    return true;
  }

  // Fallback animated atmospheric Canvas 2D sanctuary if WebGL/CDN unavailable
  function initFallback2D() {
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    function resize() {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    }
    resize();
    window.addEventListener("resize", resize);

    const motes = Array.from({ length: 70 }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: 0.8 + Math.random() * 2.1,
      vy: 0.0003 + Math.random() * 0.0007,
      a: 0.2 + Math.random() * 0.55
    }));

    let t = 0;
    function draw() {
      const w = canvas.width;
      const h = canvas.height;
      t += 0.006;
      state.scroll += (state.scrollTarget - state.scroll) * 0.06;

      ctx.fillStyle = "#050507";
      ctx.fillRect(0, 0, w, h);

      // Crimson sun glow
      const gx = w * 0.5;
      const gy = h * (0.42 - state.scroll * 0.14);
      const rad = Math.min(w, h) * 0.42;
      const grad = ctx.createRadialGradient(gx, gy, rad * 0.05, gx, gy, rad);
      grad.addColorStop(0, "rgba(224, 35, 28, 0.26)");
      grad.addColorStop(0.45, "rgba(224, 35, 28, 0.07)");
      grad.addColorStop(1, "rgba(5, 5, 7, 0)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Perspective horizon grid
      ctx.strokeStyle = "rgba(224, 35, 28, 0.11)";
      ctx.lineWidth = 1;
      const horizonY = h * 0.58;
      for (let i = -8; i <= 8; i++) {
        ctx.beginPath();
        ctx.moveTo(w * 0.5 + i * 28, horizonY);
        ctx.lineTo(w * 0.5 + i * 190, h);
        ctx.stroke();
      }
      for (let j = 0; j < 10; j++) {
        const y = horizonY + Math.pow(j / 10, 2) * (h - horizonY);
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }

      // Floating embers
      motes.forEach((m) => {
        if (!prefersReducedMotion) {
          m.y -= m.vy;
          if (m.y < 0) m.y = 1;
        }
        ctx.fillStyle = `rgba(255, 65, 58, ${m.a})`;
        ctx.beginPath();
        ctx.arc(m.x * w + Math.sin(t + m.y * 8) * 12, m.y * h, m.r, 0, Math.PI * 2);
        ctx.fill();
      });

      requestAnimationFrame(draw);
    }
    draw();
  }

  // Wait briefly for deferred Three.js if still loading, else fallback cleanly
  if (!initThree()) {
    window.addEventListener("load", () => {
      if (!initThree()) initFallback2D();
    });
  }
})();
