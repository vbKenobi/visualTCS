// graph_logic.js
// -------------------------
// Contains the underlying data model for Nodes, Edges, and Graph.

// -------- Node Class --------
export class Node {
    constructor(x, y, id, radius = 18) {
        this.x = x;
        this.y = y;
        this.id = id;
        this.radius = radius;
    }

    contains(px, py) {
        const dx = px - this.x;
        const dy = py - this.y;
        return dx * dx + dy * dy <= this.radius * this.radius;
    }
}

// -------- Edge Class --------
export class Edge {
    constructor(node1, node2) {
        this.node1 = node1;
        this.node2 = node2;
    }

    // Simple hit detection for clicking edges
    contains(px, py) {
        const { x: x1, y: y1 } = this.node1;
        const { x: x2, y: y2 } = this.node2;

        const A = px - x1;
        const B = py - y1;
        const C = x2 - x1;
        const D = y2 - y1;

        const dot = A * C + B * D;
        const lenSq = C * C + D * D;

        if (lenSq === 0) return false;

        let t = dot / lenSq;
        t = Math.max(0, Math.min(1, t));

        const closestX = x1 + t * C;
        const closestY = y1 + t * D;

        const distSq = (px - closestX) ** 2 + (py - closestY) ** 2;

        return distSq < 100; // edge thickness sensitivity
    }
}

// -------- Graph Model --------
export class Graph {
    constructor() {
        this.nodes = [];
        this.edges = [];
        this.startNode = null;
    }

    addNode(x, y) {
        const newNode = new Node(x, y, this.nodes.length);
        this.nodes.push(newNode);
        return newNode;
    }

    removeNode(node) {
        this.nodes = this.nodes.filter(n => n !== node);
        this.edges = this.edges.filter(e => e.node1 !== node && e.node2 !== node);

        // Reassign IDs
        this.nodes.forEach((n, i) => (n.id = i));

        if (this.startNode === node) this.startNode = null;
    }

    addEdge(node1, node2) {
        const exists = this.edges.some(
            e =>
                (e.node1 === node1 && e.node2 === node2) ||
                (e.node1 === node2 && e.node2 === node1)
        );

        if (!exists) {
            const edge = new Edge(node1, node2);
            this.edges.push(edge);
            return edge;
        }
        return null;
    }

    removeEdge(edge) {
        this.edges = this.edges.filter(e => e !== edge);
    }

    buildAdjList() {
        const graph = {};
        this.nodes.forEach(node => (graph[node.id] = []));

        this.edges.forEach(e => {
            graph[e.node1.id].push(e.node2.id);
            graph[e.node2.id].push(e.node1.id);
        });

        return graph;
    }

    runDFS(start) {
        const graph = this.buildAdjList();
        const visited = new Set();
        const traversal = [];

        function dfs(node) {
            visited.add(node);
            traversal.push(node);
            for (const neigh of graph[node]) {
                if (!visited.has(neigh)) dfs(neigh);
            }
        }

        dfs(start);
        return traversal;
    }

    runBFS(start) {
        const graph = this.buildAdjList();
        const visited = new Set([start]);
        const queue = [start];
        const traversal = [];

        while (queue.length) {
            const node = queue.shift();
            traversal.push(node);
            for (const neigh of graph[node]) {
                if (!visited.has(neigh)) {
                    visited.add(neigh);
                    queue.push(neigh);
                }
            }
        }

        return traversal;
    }
}

// -------- Layout helper --------
// Adds `count` nodes at random, well-spaced positions inside a
// width × height area (inset by `margin`). Returns the new nodes.
export function scatterNodes(graph, count, width, height, margin = 60) {
    const innerW = Math.max(1, width - 2 * margin);
    const innerH = Math.max(1, height - 2 * margin);
    const minDist = Math.max(60, Math.min(innerW, innerH) / (Math.sqrt(count) + 0.5));
    const added = [];

    for (let attempt = 0; added.length < count && attempt < count * 400; attempt++) {
        // Relax the spacing requirement if the area is too crowded
        const required = attempt > count * 200 ? minDist * 0.6 : minDist;
        const x = margin + Math.random() * innerW;
        const y = margin + Math.random() * innerH;
        if (added.every(n => Math.hypot(n.x - x, n.y - y) >= required)) {
            added.push(graph.addNode(x, y));
        }
    }

    return added;
}

// Keeps every node inside a width × height area (inset by `margin`) after the
// canvas shrinks. Nodes are translated if that's enough, and only scaled down
// when the layout is larger than the available space.
export function fitNodesInto(nodes, width, height, margin = 24) {
    if (!nodes.length || width <= 2 * margin || height <= 2 * margin) return;

    const xs = nodes.map(n => n.x);
    const ys = nodes.map(n => n.y);
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    const minY = Math.min(...ys);
    const maxY = Math.max(...ys);

    const fits = minX >= margin && minY >= margin &&
        maxX <= width - margin && maxY <= height - margin;
    if (fits) return;

    const availW = width - 2 * margin;
    const availH = height - 2 * margin;
    const spanX = maxX - minX;
    const spanY = maxY - minY;
    const scale = Math.min(1, spanX > 0 ? availW / spanX : 1, spanY > 0 ? availH / spanY : 1);

    // Keep the layout as close to where it was as possible
    const originX = Math.min(Math.max(minX, margin), width - margin - spanX * scale);
    const originY = Math.min(Math.max(minY, margin), height - margin - spanY * scale);

    nodes.forEach(n => {
        n.x = originX + (n.x - minX) * scale;
        n.y = originY + (n.y - minY) * scale;
    });
}
