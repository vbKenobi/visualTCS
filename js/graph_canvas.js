// graph_canvas.js
// ----------------------------------------------------
// Main UI controller that connects the canvas events,
// graph logic classes, and drawing code.

// Imports
import { Graph, Node, Edge, scatterNodes, fitNodesInto } from "./graph_lib/graph_logic.js?v=20261227";
import { drawGraph, resizeCanvas, animateTraversal, drawHoverRing } from "./graph_lib/graph_draw.js?v=20261227";
import { showStatus, setEmptyState } from "./ui_feedback.js?v=20261227";

// ----------------------------------------------------
// Graph instance + UI state
// ----------------------------------------------------
const graph = new Graph();

let selectedNode = null;
let selectedEdge = null;
let isDragging = false;
let dragStartNode = null;

let animationRunning = false;
const stopAnimationRef = { stop: false };
let currentAnimationPromise = null;
// Last frame drawn on the visualization canvas, so it can be restored after a resize
let lastVizFrame = null;

// ----------------------------------------------------
// Canvas setup
// ----------------------------------------------------
const drawCanvas = document.getElementById("drawingCanvas");
const drawCtx = drawCanvas?.getContext("2d");

const vizCanvas = document.getElementById("visualizationCanvas");
const vizCtx = vizCanvas?.getContext("2d");

const vizTitle = document.getElementById("vizTitle");

// Redraw the input canvas (with current selection) and sync its empty state
function renderInput() {
    if (!drawCtx) return;
    drawGraph(drawCtx, graph, undefined, undefined, null, { node: selectedNode, edge: selectedEdge });
    setEmptyState("drawingEmpty", graph.nodes.length === 0);
}

if (drawCanvas && vizCanvas) {
    resizeCanvas(drawCanvas);
    resizeCanvas(vizCanvas);

    window.addEventListener("resize", () => {
        const { width, height } = resizeCanvas(drawCanvas);
        resizeCanvas(vizCanvas);
        // Side panels can narrow the canvas; keep the drawn graph visible
        fitNodesInto(graph.nodes, width, height);
        renderInput();
        // Resizing clears the canvas; restore the last traversal frame
        if (lastVizFrame) {
            const { visited, color, current } = lastVizFrame;
            drawGraph(vizCtx, graph, visited, color, current);
        }
    });
} else {
    console.error("Canvas elements not found!");
}

// ----------------------------------------------------
// Mouse Down – Select node/edge or create node
// ----------------------------------------------------
if (drawCanvas) {
    drawCanvas.addEventListener("mousedown", (e) => {
        const { x, y} = getMousePos(drawCanvas, e);

        // Try selecting node
        selectedNode = graph.nodes.find(n => n.contains(x, y));

        if (selectedNode) {
            selectedEdge = null;
            isDragging = true;
            dragStartNode = selectedNode;
            renderInput();
            return;
        }

        // Try selecting edge
        selectedEdge = graph.edges.find(edge => edge.contains(x, y));
        if (!selectedEdge) {
            // Create new node
            graph.addNode(x, y);
        }
        renderInput();
    });

    // ----------------------------------------------------
    // Mouse Move – Draw preview line when dragging
    // ----------------------------------------------------
    drawCanvas.addEventListener("mousemove", (e) => {
        const { x, y } = getMousePos(drawCanvas, e);
        const hoverNode = graph.nodes.find(n => n.contains(x, y));
        drawCanvas.style.cursor = hoverNode ? "pointer" : "";

        if (!isDragging || !dragStartNode) return;

        renderInput();
        if (hoverNode && hoverNode !== dragStartNode) drawHoverRing(drawCtx, hoverNode);

        // Draw temporary O-O line
        drawCtx.beginPath();
        drawCtx.moveTo(dragStartNode.x, dragStartNode.y);
        drawCtx.lineTo(x, y);
        drawCtx.strokeStyle = "#00ffff";
        drawCtx.lineWidth = 2;
        drawCtx.setLineDash([5, 5]);
        drawCtx.stroke();
        drawCtx.setLineDash([]);
    });

    // ----------------------------------------------------
    // Mouse Up – Create edge if dragging onto another node
    // ----------------------------------------------------
    drawCanvas.addEventListener("mouseup", (e) => {
        if (!isDragging || !dragStartNode) return;

    const { x, y } = getMousePos(drawCanvas, e);
    const targetNode = graph.nodes.find(
        n => n.contains(x, y) && n !== dragStartNode
    );

    if (targetNode) {
        graph.addEdge(dragStartNode, targetNode);
    }

    isDragging = false;
    dragStartNode = null;

        renderInput();
    });

    // ----------------------------------------------------
    // Double Click – Set start node
    // ----------------------------------------------------
    drawCanvas.addEventListener("dblclick", (e) => {
    const { x, y } = getMousePos(drawCanvas, e);
    const node = graph.nodes.find(n => n.contains(x, y));

    if (node) {
        graph.startNode = node;
        showStatus(`Start node set to ${node.id}`, "success");
        renderInput();
        }
    });
}

// ----------------------------------------------------
// Keyboard – Delete selected node or edge
// ----------------------------------------------------
document.addEventListener("keydown", (e) => {
    if (e.key !== "Delete" && e.key !== "Backspace") return;

    if (selectedNode) {
        graph.removeNode(selectedNode);
        selectedNode = null;
        renderInput();
        e.preventDefault();
        return;
    }

    if (selectedEdge) {
        graph.removeEdge(selectedEdge);
        selectedEdge = null;
        renderInput();
        e.preventDefault();
        return;
    }
});

// ----------------------------------------------------
// Clear Button
// ----------------------------------------------------
// Stop any running traversal and reset the visualization canvas
function resetVisualization() {
    if (animationRunning) stopAnimationRef.stop = true;
    lastVizFrame = null;
    if (vizCtx) drawGraph(vizCtx, new Graph());
    if (vizTitle) vizTitle.textContent = "Algorithm Visualization";
    setEmptyState("vizEmpty", true);
}

const clearBtn = document.getElementById("clearBtn");
if (clearBtn) {
    clearBtn.addEventListener("click", () => {
        graph.nodes = [];
        graph.edges = [];
        graph.startNode = null;

        selectedNode = null;
        selectedEdge = null;

        renderInput();
        resetVisualization();

        showStatus("Graph cleared", "info");
    });
}

// ----------------------------------------------------
// Sample Graph Button – random connected graph
// ----------------------------------------------------
const sampleBtn = document.getElementById("sampleBtn");
if (sampleBtn && drawCanvas) {
    sampleBtn.addEventListener("click", () => {
        buildSampleGraph();
        resetVisualization();
        renderInput();
        showStatus("Sample graph ready — press Run to traverse it", "success");
    });
}

function buildSampleGraph() {
    const { width, height } = drawCanvas.getBoundingClientRect();
    graph.nodes = [];
    graph.edges = [];
    graph.startNode = null;
    selectedNode = null;
    selectedEdge = null;

    const nodes = scatterNodes(graph, 7 + Math.floor(Math.random() * 3), width, height);
    if (nodes.length < 2) return;
    const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

    // Spanning tree: link each node to its nearest earlier node so the graph is connected
    for (let i = 1; i < nodes.length; i++) {
        const nearest = nodes.slice(0, i).reduce((best, n) =>
            dist(n, nodes[i]) < dist(best, nodes[i]) ? n : best
        );
        graph.addEdge(nodes[i], nearest);
    }

    // A few extra short edges to create cycles
    for (let k = 0; k < 3; k++) {
        const a = nodes[Math.floor(Math.random() * nodes.length)];
        const candidates = nodes
            .filter(n => n !== a)
            .sort((p, q) => dist(a, p) - dist(a, q))
            .slice(0, 3);
        graph.addEdge(a, candidates[Math.floor(Math.random() * candidates.length)]);
    }

    graph.startNode = nodes[0];
}

// ----------------------------------------------------
// Run Algorithms
// ----------------------------------------------------
const runBtn = document.getElementById("runBtn");
if (runBtn) {
    runBtn.addEventListener("click", async () => {
    if (graph.nodes.length === 0) {
        showStatus("Please add some nodes first!", "error");
        return;
    }

    if (animationRunning) {
        stopAnimationRef.stop = true;
        setRunButton(false);
        showStatus("Stopping animation...", "info");
        
        // Wait for animation to fully stop
        if (currentAnimationPromise) {
            await currentAnimationPromise;
        }
        
        animationRunning = false;
        showStatus("Animation stopped", "info");
        return;
    }

    const algorithmChoice = document.getElementById("algorithmSelect").value;
    const algorithmLabel = algorithmChoice.toUpperCase();

    if (!graph.startNode) {
        graph.startNode = graph.nodes[0];
        renderInput();
        showStatus(`Running ${algorithmLabel} from node ${graph.startNode.id} — double-click a node to change the start`, "info", 4000);
    } else {
        showStatus(`Running ${algorithmLabel} from node ${graph.startNode.id}`, "success");
    }

    stopAnimationRef.stop = false;
    animationRunning = true;
    setEmptyState("vizEmpty", false);

    setRunButton(true);

    if (algorithmChoice === "dfs") {
        if (vizTitle) vizTitle.textContent = "DFS Traversal";
        const result = graph.runDFS(graph.startNode.id);
        currentAnimationPromise = animateTraversal(vizCtx, graph, result, "#00ff99", stopAnimationRef, recordFrame("#00ff99"));
        await currentAnimationPromise;
    } else if (algorithmChoice === "bfs") {
        if (vizTitle) vizTitle.textContent = "BFS Traversal";
        const result = graph.runBFS(graph.startNode.id);
        currentAnimationPromise = animateTraversal(vizCtx, graph, result, "#9b59b6", stopAnimationRef, recordFrame("#9b59b6"));
        await currentAnimationPromise;
    }

    currentAnimationPromise = null;
    animationRunning = false;
    setRunButton(false);
    });
}

function recordFrame(color) {
    return (visited, current) => {
        lastVizFrame = { visited, color, current };
    };
}

function setRunButton(running) {
    if (!runBtn) return;
    runBtn.innerHTML = running
        ? '<svg class="icon"><use href="#i-stop"/></svg><span class="label">Stop</span>'
        : '<svg class="icon"><use href="#i-play"/></svg><span class="label">Run</span>';
    runBtn.classList.toggle("is-running", running);
}

// ----------------------------------------------------
// Utilities
// ----------------------------------------------------
function getMousePos(canvas, evt) {
    const rect = canvas.getBoundingClientRect();
    return {
        x: evt.clientX - rect.left,
        y: evt.clientY - rect.top
    };
}

// Initial draw
renderInput();