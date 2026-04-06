/* ══ CURSOR ══ */
const cur = document.getElementById('cur'), curO = document.getElementById('cur-o');
document.addEventListener('mousemove', e => {
  cur.style.left = e.clientX - 4 + 'px';
  cur.style.top  = e.clientY - 4 + 'px';
  curO.style.left = e.clientX - 16 + 'px';
  curO.style.top  = e.clientY - 16 + 'px';
});
document.querySelectorAll('a,button').forEach(el => {
  el.addEventListener('mouseenter', () => { cur.style.transform='scale(2.5)'; curO.style.transform='scale(1.5)'; });
  el.addEventListener('mouseleave', () => { cur.style.transform='scale(1)'; curO.style.transform='scale(1)'; });
});

/* ══ NAV SCROLL ══ */
window.addEventListener('scroll', () => {
  document.getElementById('nav').classList.toggle('s', window.scrollY > 60);
});

/* ══ PARTICLE BG ══ */
const bgCanvas = document.getElementById('c');
const bgCtx = bgCanvas.getContext('2d');
const resize = () => { bgCanvas.width = innerWidth; bgCanvas.height = innerHeight; };
resize(); window.addEventListener('resize', resize);
const pts = Array.from({length: 70}, () => ({
  x: Math.random() * innerWidth, y: Math.random() * innerHeight,
  vx: (Math.random() - .5) * .35, vy: (Math.random() - .5) * .35,
  r: Math.random() * 1.4 + .4, g: Math.random() > .55, a: Math.random() * .4 + .1,
}));
(function drawBg() {
  bgCtx.clearRect(0, 0, bgCanvas.width, bgCanvas.height);
  pts.forEach(p => {
    p.x += p.vx; p.y += p.vy;
    if (p.x < 0) p.x = bgCanvas.width;
    if (p.x > bgCanvas.width) p.x = 0;
    if (p.y < 0) p.y = bgCanvas.height;
    if (p.y > bgCanvas.height) p.y = 0;
    bgCtx.beginPath();
    bgCtx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    bgCtx.fillStyle = (p.g ? `rgba(0,232,150,${p.a})` : `rgba(255,51,85,${p.a * .7})`);
    bgCtx.fill();
  });
  for (let i = 0; i < pts.length; i++) {
    for (let j = i+1; j < pts.length; j++) {
      const dx = pts[i].x - pts[j].x, dy = pts[i].y - pts[j].y;
      const d = Math.sqrt(dx*dx + dy*dy);
      if (d < 110) {
        bgCtx.beginPath();
        bgCtx.moveTo(pts[i].x, pts[i].y);
        bgCtx.lineTo(pts[j].x, pts[j].y);
        bgCtx.strokeStyle = `rgba(0,232,150,${.035*(1-d/110)})`;
        bgCtx.lineWidth = .6;
        bgCtx.stroke();
      }
    }
  }
  requestAnimationFrame(drawBg);
})();

/* ══ SCROLL REVEAL ══ */
const obs = new IntersectionObserver(es => {
  es.forEach(e => {
    if (e.isIntersecting) {
      e.target.style.opacity = '1';
      e.target.style.transform = 'translateY(0) rotateY(0deg)';
    }
  });
}, { threshold: .08 });
document.querySelectorAll('.f-card,.chip,.s-card,.region-chip').forEach(el => {
  el.style.opacity = '0';
  el.style.transform = 'translateY(28px)';
  el.style.transition = 'opacity .75s ease, transform .75s ease';
  obs.observe(el);
});

/* ══════════════════════════════════════
   3D WORLD MAP - FULL CANVAS IMPLEMENTATION
══════════════════════════════════════ */
(function() {
  const canvas = document.getElementById('worldMap');
  const ctx = canvas.getContext('2d');
  const container = canvas.parentElement;
  let W, H, cx, cy, scale;
  let rotation = 0;
  let autoRotate = true;
  let isDragging = false;
  let lastX = 0;
  let rotationVelocity = 0;
  let tilt = 0.18; // slight vertical tilt angle

  // ── World map country paths (simplified polygons in lon/lat) ──
  const countries = [
    // North America
    { name: "USA", region: "Americas", members: "2,100+", coords: [
      [-125,49],[-66,49],[-66,25],[-87,25],[-97,26],[-105,20],[-117,32],[-125,32],[-125,49]
    ]},
    { name: "Canada", region: "Americas", members: "620+", coords: [
      [-140,60],[-52,60],[-52,47],[-67,47],[-76,44],[-83,46],[-95,49],[-110,49],[-125,49],[-140,60]
    ]},
    { name: "Mexico", region: "Americas", members: "480+", coords: [
      [-117,32],[-97,26],[-87,16],[-90,16],[-92,18],[-97,22],[-106,23],[-117,32]
    ]},
    { name: "Brazil", region: "Americas", members: "900+", coords: [
      [-73,-5],[-50,-5],[-35,-5],[-35,-15],[-40,-23],[-50,-33],[-55,-33],[-60,-25],[-60,-15],[-70,-10],[-73,-5]
    ]},
    { name: "Argentina", region: "Americas", members: "310+", coords: [
      [-70,-22],[-53,-22],[-53,-35],[-58,-38],[-65,-42],[-71,-42],[-70,-22]
    ]},
    { name: "Colombia", region: "Americas", members: "240+", coords: [
      [-77,-1],[-67,-1],[-67,5],[-72,11],[-77,8],[-77,-1]
    ]},

    // Europe
    { name: "United Kingdom", region: "Europe", members: "850+", coords: [
      [-5,50],[2,51],[2,53],[-2,58],[-5,58],[-5,50]
    ]},
    { name: "Germany", region: "Europe", members: "620+", coords: [
      [6,47],[15,47],[15,55],[6,55],[6,47]
    ]},
    { name: "France", region: "Europe", members: "540+", coords: [
      [-5,43],[8,43],[8,50],[-2,51],[-5,48],[-5,43]
    ]},
    { name: "Spain", region: "Europe", members: "380+", coords: [
      [-9,36],[3,36],[3,43],[-9,44],[-9,36]
    ]},
    { name: "Italy", region: "Europe", members: "290+", coords: [
      [7,37],[18,37],[18,46],[7,46],[7,37]
    ]},
    { name: "Netherlands", region: "Europe", members: "260+", coords: [
      [3,51],[7,51],[7,53],[3,53],[3,51]
    ]},
    { name: "Sweden", region: "Europe", members: "190+", coords: [
      [11,55],[24,55],[24,69],[11,69],[11,55]
    ]},
    { name: "Poland", region: "Europe", members: "210+", coords: [
      [14,49],[24,49],[24,55],[14,55],[14,49]
    ]},
    { name: "Turkey", region: "Europe", members: "450+", coords: [
      [26,36],[44,36],[44,42],[26,42],[26,36]
    ]},
    { name: "Russia", region: "Europe", members: "380+", coords: [
      [30,50],[60,50],[60,70],[30,70],[30,50]
    ]},

    // Africa
    { name: "Nigeria", region: "Africa", members: "720+", coords: [
      [3,4],[14,4],[14,14],[3,14],[3,4]
    ]},
    { name: "South Africa", region: "Africa", members: "410+", coords: [
      [17,-35],[32,-35],[32,-22],[17,-22],[17,-35]
    ]},
    { name: "Egypt", region: "Africa", members: "560+", coords: [
      [25,22],[35,22],[35,32],[25,32],[25,22]
    ]},
    { name: "Kenya", region: "Africa", members: "380+", coords: [
      [34,-5],[42,-5],[42,5],[34,5],[34,-5]
    ]},
    { name: "Ghana", region: "Africa", members: "290+", coords: [
      [-3,5],[1,5],[1,11],[-3,11],[-3,5]
    ]},
    { name: "Ethiopia", region: "Africa", members: "240+", coords: [
      [33,4],[48,4],[48,15],[33,15],[33,4]
    ]},
    { name: "Tanzania", region: "Africa", members: "180+", coords: [
      [29,-12],[40,-12],[40,-1],[29,-1],[29,-12]
    ]},

    // Middle East
    { name: "UAE", region: "Middle East", members: "980+", coords: [
      [51,22],[56,22],[56,26],[51,26],[51,22]
    ]},
    { name: "Saudi Arabia", region: "Middle East", members: "760+", coords: [
      [36,16],[55,16],[55,32],[36,32],[36,16]
    ]},
    { name: "Qatar", region: "Middle East", members: "320+", coords: [
      [50,24],[52,24],[52,26],[50,26],[50,24]
    ]},
    { name: "Kuwait", region: "Middle East", members: "210+", coords: [
      [46,28],[48,28],[48,30],[46,30],[46,28]
    ]},
    { name: "Bahrain", region: "Middle East", members: "180+", coords: [
      [50,25],[51,25],[51,26.5],[50,26.5],[50,25]
    ]},

    // South Asia
    { name: "Malaysia", region: "South Asia", members: "1,800+", coords: [
      [100,1],[119,1],[119,8],[100,8],[100,1]
    ]},
    { name: "India", region: "South Asia", members: "1,400+", coords: [
      [68,8],[88,8],[88,36],[68,36],[68,8]
    ]},
    { name: "Pakistan", region: "South Asia", members: "640+", coords: [
      [60,24],[77,24],[77,37],[60,37],[60,24]
    ]},
    { name: "Bangladesh", region: "South Asia", members: "420+", coords: [
      [88,21],[92,21],[92,26],[88,26],[88,21]
    ]},
    { name: "Sri Lanka", region: "South Asia", members: "190+", coords: [
      [80,6],[82,6],[82,10],[80,10],[80,6]
    ]},

    // Southeast Asia
    { name: "Indonesia", region: "Southeast Asia", members: "1,100+", coords: [
      [95,-8],[141,-8],[141,6],[95,6],[95,-8]
    ]},
    { name: "Singapore", region: "Southeast Asia", members: "580+", coords: [
      [103.6,1.2],[104.1,1.2],[104.1,1.5],[103.6,1.5],[103.6,1.2]
    ]},
    { name: "Philippines", region: "Southeast Asia", members: "490+", coords: [
      [117,5],[127,5],[127,20],[117,20],[117,5]
    ]},
    { name: "Thailand", region: "Southeast Asia", members: "380+", coords: [
      [98,6],[105,6],[105,21],[98,21],[98,6]
    ]},
    { name: "Vietnam", region: "Southeast Asia", members: "280+", coords: [
      [102,8],[108,8],[108,23],[102,23],[102,8]
    ]},

    // Asia Pacific
    { name: "China", region: "Asia Pacific", members: "820+", coords: [
      [73,20],[135,20],[135,53],[73,53],[73,20]
    ]},
    { name: "Japan", region: "Asia Pacific", members: "560+", coords: [
      [130,31],[145,31],[145,45],[130,45],[130,31]
    ]},
    { name: "South Korea", region: "Asia Pacific", members: "340+", coords: [
      [126,34],[130,34],[130,38],[126,38],[126,34]
    ]},
    { name: "Australia", region: "Asia Pacific", members: "620+", coords: [
      [113,-38],[153,-38],[153,-10],[113,-10],[113,-38]
    ]},
    { name: "New Zealand", region: "Asia Pacific", members: "180+", coords: [
      [166,-47],[178,-47],[178,-34],[166,-34],[166,-47]
    ]},
  ];

  // Region pulse dots (major cities / hubs)
  const hubs = [
    { name: "Kuala Lumpur", lon: 101.7, lat: 3.1, size: 7, region: "South Asia", pulse: true },
    { name: "Dubai", lon: 55.3, lat: 25.2, size: 6, region: "Middle East", pulse: true },
    { name: "London", lon: -0.1, lat: 51.5, size: 6, region: "Europe", pulse: true },
    { name: "New York", lon: -74, lat: 40.7, size: 6, region: "Americas", pulse: true },
    { name: "Singapore", lon: 103.8, lat: 1.3, size: 6, region: "Southeast Asia", pulse: true },
    { name: "Sydney", lon: 151.2, lat: -33.9, size: 5, region: "Asia Pacific", pulse: true },
    { name: "Lagos", lon: 3.4, lat: 6.5, size: 5, region: "Africa", pulse: true },
    { name: "Mumbai", lon: 72.8, lat: 19.1, size: 5, region: "South Asia", pulse: true },
    { name: "Tokyo", lon: 139.7, lat: 35.7, size: 5, region: "Asia Pacific", pulse: true },
    { name: "Johannesburg", lon: 28.0, lat: -26.2, size: 4, region: "Africa", pulse: true },
    { name: "Cairo", lon: 31.2, lat: 30.1, size: 4, region: "Africa", pulse: true },
    { name: "Jakarta", lon: 106.8, lat: -6.2, size: 4, region: "Southeast Asia", pulse: true },
    { name: "São Paulo", lon: -46.6, lat: -23.5, size: 4, region: "Americas", pulse: true },
    { name: "Toronto", lon: -79.4, lat: 43.7, size: 4, region: "Americas", pulse: true },
    { name: "Riyadh", lon: 46.7, lat: 24.7, size: 4, region: "Middle East", pulse: true },
    { name: "Karachi", lon: 67.0, lat: 24.9, size: 4, region: "South Asia", pulse: true },
    { name: "Dhaka", lon: 90.4, lat: 23.7, size: 3, region: "South Asia", pulse: true },
    { name: "Shanghai", lon: 121.5, lat: 31.2, size: 4, region: "Asia Pacific", pulse: true },
    { name: "Seoul", lon: 126.9, lat: 37.6, size: 4, region: "Asia Pacific", pulse: true },
    { name: "Manila", lon: 121.0, lat: 14.6, size: 3, region: "Southeast Asia", pulse: true },
    { name: "Bangkok", lon: 100.5, lat: 13.8, size: 3, region: "Southeast Asia", pulse: true },
    { name: "Nairobi", lon: 36.8, lat: -1.3, size: 3, region: "Africa", pulse: true },
    { name: "Accra", lon: -0.2, lat: 5.6, size: 3, region: "Africa", pulse: true },
  ];

  // Animated connection arcs between major hubs
  const connections = [
    [0, 1], [0, 2], [0, 4], [1, 2], [1, 7],
    [2, 3], [3, 5], [4, 7], [4, 9], [5, 8],
    [6, 1], [7, 8], [8, 13], [0, 14], [2, 15],
  ];

  let pulsePhase = 0;
  let arcPhase = 0;
  let hoveredCountry = null;

  const tooltip = document.getElementById('mapTooltip');
  const tooltipName = document.getElementById('tooltipName');
  const tooltipInfo = document.getElementById('tooltipInfo');

  function resize() {
    W = canvas.clientWidth;
    H = canvas.clientHeight;
    canvas.width = W * window.devicePixelRatio;
    canvas.height = H * window.devicePixelRatio;
    ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
    cx = W / 2;
    cy = H / 2;
    scale = Math.min(W, H) * 0.38;
  }

  // Project lon/lat to 3D rotated canvas coords
  function project(lon, lat) {
    const lonR = (lon * Math.PI / 180) + rotation;
    const latR = lat * Math.PI / 180;

    const x3 = Math.cos(latR) * Math.cos(lonR);
    const y3 = Math.sin(latR);
    const z3 = Math.cos(latR) * Math.sin(lonR);

    // Apply tilt
    const y3t = y3 * Math.cos(tilt) - z3 * Math.sin(tilt);
    const z3t = y3 * Math.sin(tilt) + z3 * Math.cos(tilt);

    const screenX = cx + x3 * scale;
    const screenY = cy - y3t * scale;

    return { x: screenX, y: screenY, z: z3t, visible: z3t > -0.1 };
  }

  function isVisible(lon, lat) {
    const p = project(lon, lat);
    return p.z > 0;
  }

  function getMidPoint(coords) {
    let sumLon = 0, sumLat = 0;
    coords.forEach(([lon, lat]) => { sumLon += lon; sumLat += lat; });
    return [sumLon / coords.length, sumLat / coords.length];
  }

  // Draw a great-circle arc between two hubs
  function drawArc(h1, h2, progress, alpha) {
    const steps = 40;
    const pts = [];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const lon = h1.lon + (h2.lon - h1.lon) * t;
      const lat = h1.lat + (h2.lat - h1.lat) * t + Math.sin(t * Math.PI) * 8;
      const p = project(lon, lat);
      if (p.visible) pts.push({ x: p.x, y: p.y, t });
      else pts.push(null);
    }

    const drawSteps = Math.floor(steps * progress);

    for (let i = 0; i < drawSteps; i++) {
      if (!pts[i] || !pts[i+1]) continue;
      const frac = i / steps;
      const grd = ctx.createLinearGradient(pts[i].x, pts[i].y, pts[i+1].x, pts[i+1].y);
      grd.addColorStop(0, `rgba(0,232,150,${alpha * (0.5 + frac * 0.5)})`);
      grd.addColorStop(1, `rgba(0,232,150,${alpha * (0.5 + (frac+.025) * 0.5)})`);
      ctx.beginPath();
      ctx.moveTo(pts[i].x, pts[i].y);
      ctx.lineTo(pts[i+1].x, pts[i+1].y);
      ctx.strokeStyle = grd;
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }

    // Traveling dot
    if (drawSteps > 0 && drawSteps < steps && pts[drawSteps]) {
      ctx.beginPath();
      ctx.arc(pts[drawSteps].x, pts[drawSteps].y, 2.5, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(0,232,150,${alpha * 0.9})`;
      ctx.shadowBlur = 8;
      ctx.shadowColor = 'rgba(0,232,150,.8)';
      ctx.fill();
      ctx.shadowBlur = 0;
    }
  }

  function drawFrame() {
    ctx.clearRect(0, 0, W, H);

    // Background ocean glow
    const oceanGrd = ctx.createRadialGradient(cx, cy, 0, cx, cy, scale * 1.1);
    oceanGrd.addColorStop(0, 'rgba(0,20,40,0.4)');
    oceanGrd.addColorStop(0.7, 'rgba(0,10,25,0.2)');
    oceanGrd.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.beginPath();
    ctx.arc(cx, cy, scale * 1.05, 0, Math.PI * 2);
    ctx.fillStyle = oceanGrd;
    ctx.fill();

    // Globe circle border
    ctx.beginPath();
    ctx.arc(cx, cy, scale, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(0,232,150,0.08)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.clip();

    // Grid lines (latitude)
    for (let lat = -75; lat <= 75; lat += 15) {
      ctx.beginPath();
      let first = true;
      for (let lon = -180; lon <= 180; lon += 2) {
        const p = project(lon, lat);
        if (!p.visible) { first = true; continue; }
        if (first) { ctx.moveTo(p.x, p.y); first = false; }
        else ctx.lineTo(p.x, p.y);
      }
      ctx.strokeStyle = 'rgba(0,232,150,0.04)';
      ctx.lineWidth = 0.5;
      ctx.stroke();
    }

    // Grid lines (longitude)
    for (let lon = 0; lon < 360; lon += 15) {
      ctx.beginPath();
      let first = true;
      for (let lat = -90; lat <= 90; lat += 2) {
        const p = project(lon - 180, lat);
        if (!p.visible) { first = true; continue; }
        if (first) { ctx.moveTo(p.x, p.y); first = false; }
        else ctx.lineTo(p.x, p.y);
      }
      ctx.strokeStyle = 'rgba(0,232,150,0.04)';
      ctx.lineWidth = 0.5;
      ctx.stroke();
    }

    // Draw countries
    countries.forEach(country => {
      const [mLon, mLat] = getMidPoint(country.coords);
      const midP = project(mLon, mLat);
      if (midP.z < -0.3) return;

      const allProj = country.coords.map(([lon, lat]) => project(lon, lat));
      const visibleCount = allProj.filter(p => p.z > 0).length;
      if (visibleCount < 2) return;

      const isHovered = hoveredCountry === country.name;
      const depthFactor = Math.max(0, Math.min(1, (midP.z + 0.3) / 1.3));
      const alpha = depthFactor * (isHovered ? 0.9 : 0.6);

      ctx.beginPath();
      let first = true;
      allProj.forEach(p => {
        if (p.z < -0.5) { first = true; return; }
        if (first) { ctx.moveTo(p.x, p.y); first = false; }
        else ctx.lineTo(p.x, p.y);
      });
      ctx.closePath();

      if (isHovered) {
        ctx.fillStyle = `rgba(0,232,150,${alpha * 0.35})`;
        ctx.shadowBlur = 12;
        ctx.shadowColor = 'rgba(0,232,150,0.5)';
      } else {
        ctx.fillStyle = `rgba(0,232,150,${alpha * 0.12})`;
        ctx.shadowBlur = 0;
      }
      ctx.fill();
      ctx.shadowBlur = 0;

      ctx.strokeStyle = `rgba(0,232,150,${isHovered ? alpha * 0.9 : alpha * 0.35})`;
      ctx.lineWidth = isHovered ? 1.5 : 0.7;
      ctx.stroke();
    });

    // Draw arcs
    connections.forEach(([i, j], idx) => {
      const h1 = hubs[i], h2 = hubs[j];
      const speed = 0.25 + (idx % 5) * 0.08;
      const offset = (idx * 0.4) % 1;
      const phase = ((arcPhase * speed + offset) % 1);
      drawArc(h1, h2, phase, 0.5);
    });

    // Draw hub dots
    hubs.forEach((hub, i) => {
      const p = project(hub.lon, hub.lat);
      if (!p.visible || p.z < 0.05) return;

      const depthAlpha = Math.min(1, p.z * 1.5);
      const r = hub.size * depthAlpha;

      // Pulse rings
      if (hub.pulse) {
        for (let ring = 0; ring < 2; ring++) {
          const rPhase = (pulsePhase * 0.7 + i * 0.15 + ring * 0.5) % 1;
          const pr = r + rPhase * 18;
          const pa = (1 - rPhase) * 0.4 * depthAlpha;
          ctx.beginPath();
          ctx.arc(p.x, p.y, pr, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(0,232,150,${pa})`;
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      }

      // Glow
      ctx.shadowBlur = 12 * depthAlpha;
      ctx.shadowColor = 'rgba(0,232,150,0.8)';

      // Core dot
      ctx.beginPath();
      ctx.arc(p.x, p.y, r * 0.5, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(0,232,150,${0.9 * depthAlpha})`;
      ctx.fill();

      ctx.shadowBlur = 0;
    });

    // Globe edge lighting
    const edgeGrd = ctx.createRadialGradient(cx - scale * 0.3, cy - scale * 0.3, 0, cx, cy, scale);
    edgeGrd.addColorStop(0, 'rgba(0,232,150,0.03)');
    edgeGrd.addColorStop(0.7, 'rgba(0,0,0,0)');
    edgeGrd.addColorStop(1, 'rgba(0,0,0,0.35)');
    ctx.beginPath();
    ctx.arc(cx, cy, scale, 0, Math.PI * 2);
    ctx.fillStyle = edgeGrd;
    ctx.fill();

    // Specular highlight
    const specGrd = ctx.createRadialGradient(cx - scale * 0.25, cy - scale * 0.3, 0, cx - scale * 0.25, cy - scale * 0.3, scale * 0.5);
    specGrd.addColorStop(0, 'rgba(255,255,255,0.04)');
    specGrd.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.beginPath();
    ctx.arc(cx, cy, scale, 0, Math.PI * 2);
    ctx.fillStyle = specGrd;
    ctx.fill();

    if (autoRotate) rotation += 0.003;
    if (!autoRotate && Math.abs(rotationVelocity) > 0.0001) {
      rotation += rotationVelocity;
      rotationVelocity *= 0.95;
    }
    pulsePhase += 0.008;
    arcPhase += 0.004;

    requestAnimationFrame(drawFrame);
  }

  // Mouse interaction
  canvas.addEventListener('mousemove', e => {
    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;

    if (isDragging) {
      const dx = mx - lastX;
      rotationVelocity = dx * 0.008;
      rotation += rotationVelocity;
      lastX = mx;
      autoRotate = false;
    }

    // Find hovered country
    let found = null;
    countries.forEach(country => {
      const [mLon, mLat] = getMidPoint(country.coords);
      const p = project(mLon, mLat);
      if (!p.visible) return;
      const allProj = country.coords.map(([lon, lat]) => project(lon, lat));

      // Point-in-polygon test
      let inside = false;
      for (let i = 0, j = allProj.length - 1; i < allProj.length; j = i++) {
        const xi = allProj[i].x, yi = allProj[i].y;
        const xj = allProj[j].x, yj = allProj[j].y;
        const intersect = ((yi > my) !== (yj > my)) && (mx < (xj - xi) * (my - yi) / (yj - yi) + xi);
        if (intersect) inside = !inside;
      }
      if (inside) found = country;
    });

    hoveredCountry = found ? found.name : null;

    if (found) {
      tooltip.classList.add('show');
      tooltip.style.left = (mx + 16) + 'px';
      tooltip.style.top = (my - 20) + 'px';
      tooltipName.textContent = found.name;
      tooltipInfo.textContent = `${found.region} · ${found.members} traders`;
    } else {
      tooltip.classList.remove('show');
    }
  });

  canvas.addEventListener('mousedown', e => {
    isDragging = true;
    lastX = e.clientX - canvas.getBoundingClientRect().left;
  });

  canvas.addEventListener('mouseup', () => { isDragging = false; });
  canvas.addEventListener('mouseleave', () => {
    isDragging = false;
    tooltip.classList.remove('show');
    hoveredCountry = null;
    setTimeout(() => { autoRotate = true; }, 2000);
  });

  // Touch support
  canvas.addEventListener('touchstart', e => {
    isDragging = true;
    lastX = e.touches[0].clientX - canvas.getBoundingClientRect().left;
    autoRotate = false;
  }, { passive: true });
  canvas.addEventListener('touchmove', e => {
    if (!isDragging) return;
    const mx = e.touches[0].clientX - canvas.getBoundingClientRect().left;
    rotation += (mx - lastX) * 0.008;
    lastX = mx;
  }, { passive: true });
  canvas.addEventListener('touchend', () => {
    isDragging = false;
    setTimeout(() => { autoRotate = true; }, 3000);
  });

  window.addEventListener('resize', () => { resize(); });

  resize();
  drawFrame();

  // Animate member count
  let count = 0;
  const target = 12400;
  const el = document.getElementById('memberCount');
  const step = () => {
    count = Math.min(count + 180, target);
    el.textContent = count.toLocaleString() + '+';
    if (count < target) requestAnimationFrame(step);
  };
  setTimeout(step, 500);
})();