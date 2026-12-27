// graph_draw.js
// -----------------------------
// Contains only drawing operations and canvas helpers.
// No graph data is created or modified here.

// Resize canvas with DPI scaling
export function resizeCanvas(canvas) {
    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    
    // If rect has no size, try to get parent container size
    let width = rect.width;
    let height = rect.height;
    
    if (width === 0 || height === 0) {
        const parent = canvas.parentElement;
        if (parent) {
            const parentRect = parent.getBoundingClientRect();
            width = parentRect.width;
            height = parentRect.height;
        }
    }

    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.style.width = width + "px";
    canvas.style.height = height + "px";

    const ctx = canvas.getContext("2d");
    ctx.scale(dpr, dpr);

    return { width, height };
}

// Draw the full graph
// `selection` ({ node, edge }) highlights the item that Delete/Backspace would remove.
export function drawGraph(
    ctx,
    graph,
    visitedNodes = new Set(),
    visitColor = "#00ff99",
    currentNode = null,
    selection = null
) {
    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";

    // ----- Edges -----
    graph.edges.forEach(edge => {
        const bothVisited =
            visitedNodes.has(edge.node1.id) &&
            visitedNodes.has(edge.node2.id);

        const color = bothVisited ? visitColor : "#4a5568";

        if (selection && selection.edge === edge) {
            drawSelectedEdge(ctx, edge);
        }
        drawEdge(ctx, edge, color, bothVisited);
    });

    // ----- Nodes -----
    graph.nodes.forEach(node => {
        const isStart = graph.startNode && node.id === graph.startNode.id;
        const isVisited = visitedNodes.has(node.id);
        const isCurrent = node.id === currentNode;

        let color = "#718096";
        if (isCurrent) color = "#f59e0b";
        else if (isVisited) color = "#34d399";

        drawNode(ctx, node, isStart, color, isCurrent ? 1.3 : 1);
    });

    if (selection && selection.node && graph.nodes.includes(selection.node)) {
        drawSelectionRing(ctx, selection.node);
    }
}

// Dashed ring around the selected node
function drawSelectionRing(ctx, node) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(node.x, node.y, node.radius + 7, 0, Math.PI * 2);
    ctx.strokeStyle = "rgba(230, 237, 243, 0.75)";
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 4]);
    ctx.stroke();
    ctx.restore();
}

// Soft glow behind the selected edge
function drawSelectedEdge(ctx, edge) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(edge.node1.x, edge.node1.y);
    ctx.lineTo(edge.node2.x, edge.node2.y);
    ctx.strokeStyle = "rgba(0, 255, 255, 0.35)";
    ctx.lineWidth = 10;
    ctx.lineCap = "round";
    ctx.stroke();
    ctx.restore();
}

// Highlight a node that an edge is being dragged onto
export function drawHoverRing(ctx, node) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(node.x, node.y, node.radius + 6, 0, Math.PI * 2);
    ctx.strokeStyle = "#00ffff";
    ctx.lineWidth = 2;
    ctx.shadowColor = "#00ffff";
    ctx.shadowBlur = 12;
    ctx.stroke();
    ctx.restore();
}

// Draw a single node
function drawNode(ctx, node, isStart, color, scale = 1) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(node.x, node.y, node.radius * scale, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.lineWidth = isStart ? 4 : 2;
    ctx.strokeStyle = isStart ? "#ff0080" : "#1a202c";
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = "white";
    ctx.font = "600 13px Inter, Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(node.id, node.x, node.y);
}

// Draw a single edge
function drawEdge(ctx, edge, color, bold = false) {
    ctx.beginPath();
    ctx.moveTo(edge.node1.x, edge.node1.y);
    ctx.lineTo(edge.node2.x, edge.node2.y);
    ctx.strokeStyle = color;
    ctx.lineWidth = bold ? 4 : 2;
    ctx.stroke();
}

// Animate a traversal sequence
// `onFrame(visited, currentNode)` is called after every drawn frame so callers can redraw it later.
export async function animateTraversal(ctx, graph, traversal, color, stopAnimationRef, onFrame = null) {
    while (!stopAnimationRef.stop) {
        const visited = new Set();

        drawGraph(ctx, graph, visited, color);
        if (onFrame) onFrame(visited, null);
        await sleep(500);
        if (stopAnimationRef.stop) break;

        for (let id of traversal) {
            if (stopAnimationRef.stop) break;
            
            drawGraph(ctx, graph, visited, color, id);
            if (onFrame) onFrame(visited, id);
            await sleep(400);
            if (stopAnimationRef.stop) break;

            visited.add(id);
            drawGraph(ctx, graph, visited, color);
            if (onFrame) onFrame(visited, null);
            await sleep(250);
        }

        if (stopAnimationRef.stop) break;
        await sleep(1500); // pause before restart
    }
}

// Utility function for sleep
function sleep(ms) {
    return new Promise(res => setTimeout(res, ms));
}