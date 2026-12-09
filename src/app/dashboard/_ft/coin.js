// 배경 3D 코인 (디자이너 원본 dashboard.html의 <script type="module"> 그대로, three.js 0.160.0).
// three.js는 이 화면에서만 따로 불러온다. WebGL을 못 쓰면 renderer 생성이 실패해 CSS 코인(.coin-css)만 보이고 나머지는 그대로 동작한다.
// 바꾼 곳: CDN importmap 대신 npm three@0.160.0, mount → 정리 함수 형태(루프·관찰자·WebGL 자원 해제), body.webgl → .ftdash.webgl
export function mountCoin(root) {
  let dead = false, stop = null;
  (async () => {
    const [THREE, { RoomEnvironment }] = await Promise.all([import("three"), import("three/addons/environments/RoomEnvironment.js")]);
    if (dead) return;
    const ac = new AbortController(), on = { signal: ac.signal }, observers = [];
    const track = o => (observers.push(o), o);
    let raf = 0;


    const canvas = document.getElementById("coin");
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.outputColorSpace = THREE.SRGBColorSpace;

    const scene = new THREE.Scene();
    scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
    const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
    camera.position.set(0, 0, 7);

    function faceCanvas(bump) {
      const c = document.createElement("canvas"); c.width = c.height = 1024;
      const g = c.getContext("2d"), C = 512;
      if (bump) { g.fillStyle = "#555"; g.fillRect(0, 0, 1024, 1024); }
      else { const rg = g.createRadialGradient(380, 330, 40, C, C, 540); rg.addColorStop(0, "#eafff7"); rg.addColorStop(.45, "#7eeccb"); rg.addColorStop(1, "#13a782"); g.fillStyle = rg; g.fillRect(0, 0, 1024, 1024); }
      const ink = bump ? "#fff" : "#0a6b53";
      g.strokeStyle = ink; g.lineWidth = 26; g.beginPath(); g.arc(C, C, 468, 0, Math.PI * 2); g.stroke();
      g.lineWidth = 6; g.beginPath(); g.arc(C, C, 404, 0, Math.PI * 2); g.stroke();
      g.fillStyle = ink;
      for (let i = 0; i < 72; i++) { const a = i / 72 * Math.PI * 2; g.beginPath(); g.arc(C + Math.cos(a) * 436, C + Math.sin(a) * 436, 5, 0, 7); g.fill(); }
      g.textAlign = "center"; g.textBaseline = "middle";
      g.font = "800 330px 'Pretendard Variable', Pretendard, Arial, sans-serif"; g.fillText("FT", C, C + 6);
      g.font = "700 44px 'Pretendard Variable', Pretendard, Arial, sans-serif";
      const word = "FOUNDATION  TALENT"; g.save(); g.translate(C, C);
      const arc = 1.5, step = arc / (word.length - 1);
      [...word].forEach((ch, i) => { g.save(); g.rotate(-arc / 2 + i * step); g.fillText(ch, 0, -330); g.restore(); });
      g.restore();
      g.font = "700 40px 'Pretendard Variable', Pretendard, Arial, sans-serif"; g.fillText("MUSTSEM", C, C + 300);
      const t = new THREE.CanvasTexture(c); t.anisotropy = 8; if (!bump) t.colorSpace = THREE.SRGBColorSpace; return t;
    }
    function edgeCanvas() {
      const c = document.createElement("canvas"); c.width = 2048; c.height = 32; const g = c.getContext("2d");
      for (let x = 0; x < 2048; x += 8) { g.fillStyle = "#fff"; g.fillRect(x, 0, 4, 32); g.fillStyle = "#333"; g.fillRect(x + 4, 0, 4, 32); }
      return new THREE.CanvasTexture(c);
    }
    const faceMat = new THREE.MeshStandardMaterial({ map: faceCanvas(false), bumpMap: faceCanvas(true), bumpScale: 2.2, metalness: .9, roughness: .26 });
    const edgeMat = new THREE.MeshStandardMaterial({ color: 0x35d6a8, bumpMap: edgeCanvas(), bumpScale: 1.5, metalness: 1, roughness: .32 });
    const edgeGeo = new THREE.CylinderGeometry(1.5, 1.5, 0.2, 160, 1, true); edgeGeo.rotateX(Math.PI / 2);
    const coin = new THREE.Group(); coin.add(new THREE.Mesh(edgeGeo, edgeMat));
    const faceGeo = new THREE.CircleGeometry(1.5, 160);
    const f1 = new THREE.Mesh(faceGeo, faceMat); f1.position.z = .1;
    const f2 = new THREE.Mesh(faceGeo, faceMat); f2.position.z = -.1; f2.rotation.y = Math.PI;
    coin.add(f1, f2);
    const holder = new THREE.Group(); holder.add(coin); scene.add(holder);
    const key = new THREE.DirectionalLight(0xffffff, 1.4); key.position.set(-3, 4, 5); scene.add(key);
    const rim = new THREE.PointLight(0x00d0ff, 18, 20); rim.position.set(3, -1, -2); scene.add(rim);

    function resize() { const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
    track(new ResizeObserver(resize)).observe(canvas); resize();

    let progress = 0, pulse = 0, tx = 0, ty = 0, cx = 0, cy = 0, visible = true;
    document.getElementById("stageIn").addEventListener("pointermove", e => {
      const r = e.currentTarget.getBoundingClientRect();
      tx = ((e.clientY - r.top) / r.height - .5) * .3; ty = ((e.clientX - r.left) / r.width - .5) * .4;
    }, on);
    track(new IntersectionObserver(([en]) => { visible = en.isIntersecting; })).observe(canvas);
    window.__coin = { set(p) { progress = p; }, pop() { pulse = 1; }, nudge(v) { pulse = Math.max(pulse, v); } };
    root.classList.add("webgl");

    const clock = new THREE.Clock();
    (function loop() {
      if (dead) return;
      raf = requestAnimationFrame(loop);
      if (!visible) return;
      const time = clock.getElapsedTime();
      cx += (tx - cx) * .05; cy += (ty - cy) * .05; pulse *= .94;
      holder.rotation.set(cx - .15, cy + (reduce ? 0 : Math.sin(time * .5) * .1) - .35, 0);
      coin.rotation.y = progress * Math.PI * 2 * 3;
      holder.scale.setScalar(.95 + progress * .12 + pulse * .06);
      rim.intensity = 12 + progress * 24 + pulse * 30;
      renderer.render(scene, camera);
    })();

    stop = () => {
      cancelAnimationFrame(raf); ac.abort(); observers.forEach(o => o.disconnect());
      delete window.__coin; root.classList.remove("webgl");
      scene.environment?.dispose();
      [faceMat.map, faceMat.bumpMap, edgeMat.bumpMap].forEach(t => t?.dispose());
      faceMat.dispose(); edgeMat.dispose(); edgeGeo.dispose(); faceGeo.dispose();
      renderer.dispose(); renderer.forceContextLoss();
    };
  })().catch(() => {});
  return () => { dead = true; if (stop) stop(); };
}
