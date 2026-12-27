// Hero Background Animation
const canvas = document.getElementById("backgroundCanvas");
const ctx = canvas.getContext("2d");

let width = canvas.width = window.innerWidth;
let height = canvas.height = window.innerHeight;

const dpr = window.devicePixelRatio || 1;
canvas.width = width * dpr;
canvas.height = height * dpr;
ctx.scale(dpr, dpr);

const NODE_COUNT = 50;
const COLORS = ["#00ffff", "#00ff99", "#9b59b6"];
const MIN_DIST = 50;
const MAX_EDGES_PER_NODE = 4;
const nodes = [];
const edgeMap = new Map();
function getEdgeKey(i, j) { return i < j ? `${i}-${j}` : `${j}-${i}`; }

class Node {
    constructor(x, y) {
        this.x = x !== undefined ? x : Math.random() * width;
        this.y = y !== undefined ? y : Math.random() * height;
        this.vx = (Math.random() - 0.5) * 0.4;
        this.vy = (Math.random() - 0.5) * 0.4;
        this.color = COLORS[Math.floor(Math.random() * COLORS.length)];
    }
    move() {
        this.x += this.vx;
        this.y += this.vy;
        if (this.x < 0 || this.x > width) this.vx *= -1;
        if (this.y < 0 || this.y > height) this.vy *= -1;
    }
}

function generateNodes(count, minDist){
    const result = [];
    let attempts = 0;
    while(result.length < count && attempts < count*50){
        let x = Math.random() * width;
        let y = Math.random() * height;
        let tooClose = false;
        for(const n of result){
            const dx = n.x - x;
            const dy = n.y - y;
            if(Math.sqrt(dx*dx + dy*dy) < minDist){
                tooClose = true;
                break;
            }
        }
        if(!tooClose){
            result.push(new Node(x, y));
        }
        attempts++;
    }
    return result;
}

nodes.push(...generateNodes(NODE_COUNT, MIN_DIST));
let MAX_DISTANCE = Math.sqrt((width*height)/NODE_COUNT) * 0.9;

// Connect nodes based on distance, cap edges per node
nodes.forEach((node, i) => {
    let neighbors = [];
    nodes.forEach((other,j)=>{
        if(i===j) return;
        const dx = node.x - other.x;
        const dy = node.y - other.y;
        const dist = Math.sqrt(dx*dx+dy*dy);
        if(dist < MAX_DISTANCE){
            neighbors.push({idx:j, dist});
        }
    });
    neighbors.sort((a,b)=>a.dist-b.dist);
    for(let k=0;k<Math.min(MAX_EDGES_PER_NODE, neighbors.length);k++){
        const j = neighbors[k].idx;
        const key = getEdgeKey(i,j);
        edgeMap.set(key,1);
    }
});

function animate(){
    ctx.clearRect(0,0,width,height);

    for(let i=0;i<nodes.length;i++){
        for(let j=i+1;j<nodes.length;j++){
            const dx = nodes[i].x - nodes[j].x;
            const dy = nodes[i].y - nodes[j].y;
            const dist = Math.sqrt(dx*dx + dy*dy);
            const key = getEdgeKey(i,j);

            if(!edgeMap.has(key)) edgeMap.set(key,0);
            let opacity = edgeMap.get(key);
            const fadeSpeed = 0.02;

            // Only use distance to control fading, remove edgeCount check
            if(dist < MAX_DISTANCE){
                opacity += fadeSpeed;
                if(opacity>1) opacity=1;
            } else {
                opacity -= fadeSpeed;
                if(opacity<0) opacity=0;
            }
            edgeMap.set(key,opacity);

            if(opacity>0){
                const gradient = ctx.createLinearGradient(nodes[i].x,nodes[i].y,nodes[j].x,nodes[j].y);
                gradient.addColorStop(0,nodes[i].color);
                gradient.addColorStop(1,nodes[j].color);
                ctx.strokeStyle = gradient;
                ctx.globalAlpha = opacity;
                ctx.lineWidth = 1.2;
                ctx.lineCap = 'round';
                ctx.beginPath();
                ctx.moveTo(nodes[i].x,nodes[i].y);
                ctx.lineTo(nodes[j].x,nodes[j].y);
                ctx.stroke();
                ctx.globalAlpha = 1;
            }
        }
    }

    nodes.forEach(node=>{
        node.move();
        node.vx *= 0.999;
        node.vy *= 0.999;
        ctx.fillStyle = node.color;
        ctx.beginPath();
        ctx.arc(node.x,node.y,3,0,Math.PI*2);
        ctx.fill();
    });

    requestAnimationFrame(animate);
}
animate();

window.addEventListener('resize',()=>{
    width = canvas.width = window.innerWidth;
    height = canvas.height = window.innerHeight;
    MAX_DISTANCE = Math.sqrt((width*height)/NODE_COUNT) * 0.9;
});

canvas.addEventListener('mousemove',(e)=>{
    const mouse = {x: e.clientX, y: e.clientY};
    nodes.forEach(node=>{
        const dx = node.x - mouse.x;
        const dy = node.y - mouse.y;
        const dist = Math.sqrt(dx*dx+dy*dy);
        if(dist<100){
            node.vx += dx*0.00003;
            node.vy += dy*0.00003;
        }
    });
});

// ----------------------------------------------------
// Feature card previews
// Small looping animations that hint at each visualization.
// ----------------------------------------------------
const PREVIEW = {
    cyan: "#00ffff",
    green: "#00ff99",
    purple: "#b57edc",
    mint: "#34d399",
    amber: "#f59e0b",
    pink: "#ff0080",
    red: "#ff5c7a",
    edge: "rgba(139, 148, 158, 0.28)",
    node: "#1c2330",
    nodeStroke: "rgba(230, 237, 243, 0.35)",
    muted: "rgba(230, 237, 243, 0.85)",
};

const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

function drawDot(ctx, x, y, r, fill, glow = 0) {
    ctx.save();
    if (glow) {
        ctx.shadowColor = fill;
        ctx.shadowBlur = glow;
    }
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
}

function drawLine(ctx, x1, y1, x2, y2, color, width, glow = 0) {
    ctx.save();
    if (glow) {
        ctx.shadowColor = color;
        ctx.shadowBlur = glow;
    }
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.restore();
}

function buildAdjacency(nodeCount, edges) {
    const adj = Array.from({ length: nodeCount }, () => []);
    edges.forEach(([a, b]) => {
        adj[a].push(b);
        adj[b].push(a);
    });
    return adj;
}

// USTCON: a random walk from s that eventually reaches t
const ustconScene = {
    nodes: [[0.10, 0.60], [0.24, 0.30], [0.27, 0.82], [0.42, 0.55], [0.52, 0.24],
            [0.60, 0.80], [0.70, 0.50], [0.84, 0.26], [0.90, 0.68]],
    edges: [[0, 1], [0, 2], [1, 3], [2, 3], [1, 4], [3, 4], [2, 5], [3, 5], [3, 6],
            [4, 6], [5, 6], [4, 7], [6, 7], [6, 8], [7, 8], [5, 8]],
    s: 0,
    t: 8,
    init() {
        const st = { adj: buildAdjacency(this.nodes.length, this.edges), trail: [], flash: 0, pause: 0 };
        this.restart(st);
        return st;
    },
    restart(st) {
        st.prev = -1;
        st.from = this.s;
        st.to = this.chooseNext(st, this.s);
        st.p = 0;
        st.trail = [];
    },
    // Non-backtracking walk, nudged towards t so a loop doesn't take too long
    chooseNext(st, v) {
        let options = st.adj[v].filter((u) => u !== st.prev);
        if (options.length === 0) options = st.adj[v];
        if (Math.random() < 0.45) {
            const [tx, ty] = this.nodes[this.t];
            const d = (u) => Math.hypot(this.nodes[u][0] - tx, this.nodes[u][1] - ty);
            return options.reduce((best, u) => (d(u) < d(best) ? u : best));
        }
        return options[Math.floor(Math.random() * options.length)];
    },
    update(st, dt) {
        st.trail.forEach((e) => (e.age += dt));
        st.trail = st.trail.filter((e) => e.age < 2600);
        st.flash = Math.max(0, st.flash - dt);

        if (st.pause > 0) {
            st.pause -= dt;
            if (st.pause <= 0) this.restart(st);
            return;
        }

        st.p += dt / 480;
        if (st.p >= 1) {
            st.trail.push({ a: st.from, b: st.to, age: 0 });
            st.prev = st.from;
            st.from = st.to;
            st.p = 0;
            if (st.from === this.t) {
                st.flash = 900;
                st.pause = 1200;
                return;
            }
            st.to = this.chooseNext(st, st.from);
        }
    },
    draw(ctx, w, h, st) {
        const pos = this.nodes.map(([x, y]) => [x * w, y * h]);
        const r = Math.max(4.5, Math.min(w, h) * 0.03);

        this.edges.forEach(([a, b]) => drawLine(ctx, ...pos[a], ...pos[b], PREVIEW.edge, 1.2));

        st.trail.forEach(({ a, b, age }) => {
            const alpha = 1 - age / 2600;
            drawLine(ctx, ...pos[a], ...pos[b], `rgba(0, 255, 255, ${0.85 * alpha})`, 2.2, 8 * alpha);
        });

        const [fx, fy] = pos[st.from];
        const [tx, ty] = pos[st.to];
        const k = st.pause > 0 ? 0 : easeInOut(st.p);
        const wx = fx + (tx - fx) * k;
        const wy = fy + (ty - fy) * k;
        if (st.pause <= 0) drawLine(ctx, fx, fy, wx, wy, "rgba(0, 255, 255, 0.9)", 2.2, 8);

        const visited = new Set(st.trail.flatMap((e) => [e.a, e.b]));
        pos.forEach(([x, y], i) => {
            if (i === this.s || i === this.t) return;
            drawDot(ctx, x, y, r, PREVIEW.node);
            ctx.save();
            ctx.strokeStyle = visited.has(i) ? "rgba(0, 255, 255, 0.7)" : PREVIEW.nodeStroke;
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.arc(x, y, r, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
        });

        if (st.flash > 0) {
            const f = st.flash / 900;
            ctx.save();
            ctx.strokeStyle = `rgba(255, 92, 122, ${f})`;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(...pos[this.t], r + (1 - f) * 16, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
        }

        drawDot(ctx, ...pos[this.s], r + 1.5, PREVIEW.green, 12);
        drawDot(ctx, ...pos[this.t], r + 1.5, PREVIEW.red, 12);

        ctx.save();
        ctx.font = "600 11px Inter, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = PREVIEW.green;
        ctx.fillText("s", pos[this.s][0], pos[this.s][1] - r - 11);
        ctx.fillStyle = PREVIEW.red;
        ctx.fillText("t", pos[this.t][0], pos[this.t][1] - r - 11);
        ctx.restore();

        drawDot(ctx, wx, wy, 3.5, "#ffffff", 14);
    },
};

// Behrend: points on a circle never contain a 3-term AP,
// because the midpoint of any chord lies strictly inside
const behrendScene = {
    pointCount: 16,
    pairs: [[1, 6], [3, 10], [14, 8], [5, 12], [0, 9], [2, 13]],
    cycle: 2800,
    init() {
        return { pair: 0, phase: 0 };
    },
    update(st, dt) {
        st.phase += dt;
        if (st.phase > this.cycle) {
            st.phase = 0;
            st.pair = (st.pair + 1) % this.pairs.length;
        }
    },
    draw(ctx, w, h, st) {
        const cx = w / 2;
        const cy = h * 0.56;
        const R = Math.min(w, h) * 0.35;
        const pointAt = (i) => {
            const a = (i / this.pointCount) * Math.PI * 2 + 0.2;
            return [cx + R * Math.cos(a), cy + R * Math.sin(a)];
        };

        // Integer lattice the points are drawn from
        const step = R / 3;
        ctx.fillStyle = "rgba(139, 148, 158, 0.18)";
        for (let x = cx - step * 8; x <= cx + step * 8; x += step) {
            for (let y = cy - step * 5; y <= cy + step * 5; y += step) {
                ctx.fillRect(x - 0.75, y - 0.75, 1.5, 1.5);
            }
        }

        ctx.save();
        ctx.strokeStyle = "rgba(0, 255, 255, 0.55)";
        ctx.lineWidth = 1.4;
        ctx.shadowColor = PREVIEW.cyan;
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(cx, cy, R, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        for (let i = 0; i < this.pointCount; i++) {
            drawDot(ctx, ...pointAt(i), 2.6, "rgba(0, 255, 255, 0.85)");
        }

        const [i, j] = this.pairs[st.pair];
        const [ax, ay] = pointAt(i);
        const [bx, by] = pointAt(j);
        const fadeOut = 1 - clamp01((st.phase - (this.cycle - 350)) / 350);
        const chord = easeInOut(clamp01(st.phase / 700));

        ctx.save();
        ctx.globalAlpha = fadeOut;
        ctx.setLineDash([4, 4]);
        drawLine(ctx, ax, ay, ax + (bx - ax) * chord, ay + (by - ay) * chord, "rgba(0, 255, 153, 0.85)", 1.6);
        ctx.setLineDash([]);
        drawDot(ctx, ax, ay, 4.2, PREVIEW.green, 12);
        drawDot(ctx, bx, by, 4.2, PREVIEW.green, 12);

        const mid = clamp01((st.phase - 700) / 300);
        if (mid > 0) {
            const mx = (ax + bx) / 2;
            const my = (ay + by) / 2;
            ctx.globalAlpha = fadeOut * mid;

            // Ray from the centre through the midpoint shows it falls short of the circle
            const len = Math.hypot(mx - cx, my - cy) || 1;
            const ex = cx + ((mx - cx) / len) * R;
            const ey = cy + ((my - cy) / len) * R;
            ctx.setLineDash([2, 4]);
            drawLine(ctx, mx, my, ex, ey, "rgba(181, 126, 220, 0.7)", 1.2);
            ctx.setLineDash([]);

            const pulse = (st.phase % 1000) / 1000;
            ctx.strokeStyle = `rgba(181, 126, 220, ${0.6 * (1 - pulse)})`;
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.arc(mx, my, 5 + pulse * 10, 0, Math.PI * 2);
            ctx.stroke();
            drawDot(ctx, mx, my, 4.5, PREVIEW.purple, 14);
        }
        ctx.restore();
    },
};

// BFS / DFS: alternate traversals over the same small graph
const traversalScene = {
    nodes: [[0.50, 0.20], [0.30, 0.47], [0.70, 0.47], [0.17, 0.78], [0.42, 0.78], [0.58, 0.78], [0.83, 0.78]],
    edges: [[0, 1], [0, 2], [1, 3], [1, 4], [2, 5], [2, 6], [4, 5]],
    runs: [
        { name: "BFS", color: "#9b59b6", order: [0, 1, 2, 3, 4, 5, 6], parent: { 1: 0, 2: 0, 3: 1, 4: 1, 5: 2, 6: 2 } },
        { name: "DFS", color: "#00ff99", order: [0, 1, 3, 4, 5, 2, 6], parent: { 1: 0, 3: 1, 4: 1, 5: 4, 2: 5, 6: 2 } },
    ],
    stepTime: 520,
    holdTime: 1400,
    init() {
        return { run: 0, step: 0, timer: 0 };
    },
    update(st, dt) {
        const run = this.runs[st.run];
        st.timer += dt;
        if (st.step < run.order.length) {
            if (st.timer > this.stepTime) {
                st.timer = 0;
                st.step++;
            }
        } else if (st.timer > this.holdTime) {
            st.timer = 0;
            st.step = 0;
            st.run = (st.run + 1) % this.runs.length;
        }
    },
    draw(ctx, w, h, st) {
        const run = this.runs[st.run];
        const pos = this.nodes.map(([x, y]) => [x * w, y * h]);
        const r = Math.max(8, Math.min(w, h) * 0.055);
        const visited = new Set(run.order.slice(0, st.step));
        const current = st.step < run.order.length ? run.order[st.step] : null;

        this.edges.forEach(([a, b]) => drawLine(ctx, ...pos[a], ...pos[b], PREVIEW.edge, 1.4));

        [...visited, current].forEach((v) => {
            if (v === null || run.parent[v] === undefined) return;
            const p = run.parent[v];
            const k = v === current ? easeInOut(clamp01(st.timer / (this.stepTime * 0.6))) : 1;
            const [px, py] = pos[p];
            const [vx, vy] = pos[v];
            drawLine(ctx, px, py, px + (vx - px) * k, py + (vy - py) * k, run.color, 2.6, 10);
        });

        pos.forEach(([x, y], i) => {
            let fill = "#2d3748";
            let glow = 0;
            let scale = 1;
            if (i === current) {
                fill = PREVIEW.amber;
                glow = 16;
                scale = 1 + 0.12 * Math.sin((st.timer / this.stepTime) * Math.PI);
            } else if (visited.has(i)) {
                fill = PREVIEW.mint;
                glow = 8;
            }
            drawDot(ctx, x, y, r * scale, fill, glow);

            if (i === run.order[0]) {
                ctx.save();
                ctx.strokeStyle = PREVIEW.pink;
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.arc(x, y, r * scale + 2.5, 0, Math.PI * 2);
                ctx.stroke();
                ctx.restore();
            }

            ctx.save();
            ctx.font = `600 ${Math.round(r * 0.95)}px Inter, sans-serif`;
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillStyle = fill === "#2d3748" ? "rgba(230, 237, 243, 0.8)" : "#0d1117";
            ctx.fillText(String(i), x, y + 0.5);
            ctx.restore();
        });

        // Algorithm label in the top-right corner
        ctx.save();
        ctx.font = "600 11px Inter, sans-serif";
        const label = run.name;
        const tw = ctx.measureText(label).width;
        const bx = w - tw - 34;
        const by = 12;
        ctx.fillStyle = "rgba(13, 17, 23, 0.8)";
        ctx.strokeStyle = "rgba(240, 246, 252, 0.12)";
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(bx, by, tw + 24, 24, 12);
        else ctx.rect(bx, by, tw + 24, 24);
        ctx.fill();
        ctx.stroke();
        drawDot(ctx, bx + 10, by + 12, 3, run.color, 6);
        ctx.fillStyle = PREVIEW.muted;
        ctx.textBaseline = "middle";
        ctx.fillText(label, bx + 17, by + 12.5);
        ctx.restore();
    },
};

const PREVIEW_SCENES = { ustcon: ustconScene, behrend: behrendScene, traversal: traversalScene };

function mountPreview(canvas, scene) {
    const ctx = canvas.getContext("2d");
    const card = canvas.closest(".card");
    const state = scene.init();
    let width = 0;
    let height = 0;
    let visible = true;
    let hovered = false;
    let last = performance.now();

    function render() {
        ctx.clearRect(0, 0, width, height);
        scene.draw(ctx, width, height, state);
    }

    function resize() {
        const rect = canvas.getBoundingClientRect();
        const dpr = window.devicePixelRatio || 1;
        width = rect.width;
        height = rect.height;
        canvas.width = Math.max(1, Math.round(width * dpr));
        canvas.height = Math.max(1, Math.round(height * dpr));
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        // Resizing clears the canvas; redraw so off-screen previews aren't blank
        render();
    }

    resize();
    new ResizeObserver(resize).observe(canvas);

    if (prefersReducedMotion) {
        // Show a representative still frame instead of animating
        for (let i = 0; i < 120; i++) scene.update(state, 16);
        render();
        return;
    }

    if (card) {
        card.addEventListener("mouseenter", () => (hovered = true));
        card.addEventListener("mouseleave", () => (hovered = false));
    }

    new IntersectionObserver((entries) => {
        visible = entries[0].isIntersecting;
    }).observe(canvas);

    function frame(now) {
        const dt = Math.min(64, now - last);
        last = now;
        if (visible && width > 0) {
            scene.update(state, dt * (hovered ? 1.5 : 1));
            render();
        }
        requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
}

document.querySelectorAll("canvas[data-preview]").forEach((canvas) => {
    const scene = PREVIEW_SCENES[canvas.dataset.preview];
    if (scene) mountPreview(canvas, scene);
});

// Cursor-following spotlight on the cards
document.querySelectorAll(".card").forEach((card) => {
    card.addEventListener("pointermove", (e) => {
        const rect = card.getBoundingClientRect();
        card.style.setProperty("--mx", `${e.clientX - rect.left}px`);
        card.style.setProperty("--my", `${e.clientY - rect.top}px`);
    });
});
