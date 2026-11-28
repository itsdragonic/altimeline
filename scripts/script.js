var canvas = document.getElementById('main');
var ctx = canvas.getContext('2d');
var buffer = document.getElementById('buffer');
var ctx2 = buffer.getContext('2d');

buffer.width = 2560;
buffer.height = 1297;

// Toggles
var physicalMap = false;
var showNames = true;
var showNews = true;
var disableSpinning = false;
var dontSpin = false;
var adjustTextPosition = true;

if (typeof isGlobe !== 'undefined' && isGlobe) physicalMap = true;

// Zoom
var zoomAmount = 1;
var lastX, lastY, dragStart, dragged;
var scaleFactor = 1.1;

const baseImages = {
    map: null,
    ocean: null,
    world: null,
    loaded: false,
};

function loadBaseMaps() {
    if (baseImages.loaded) return Promise.resolve();

    return Promise.all([
        loadImage("images/map.png"),
        loadImage("images/ocean.png"),
        loadImage("images/world.png")
    ]).then(([map, ocean, world]) => {
        baseImages.map = map;
        baseImages.ocean = ocean;
        baseImages.world = world;
        baseImages.loaded = true;
    });
}

// --- COLLISION DETECTION HELPERS FOR TEXT ---
function getTextBoxCorners(x, y, width, height, angle) {
    const top = -height * 0.8;
    const bottom = height * 0.2;
    const left = 0;
    const right = width;

    const corners = [
        { x: left, y: top },
        { x: right, y: top },
        { x: right, y: bottom },
        { x: left, y: bottom }
    ];

    return corners.map(p => {
        return {
            x: x + p.x * Math.cos(angle) - p.y * Math.sin(angle),
            y: y + p.x * Math.sin(angle) + p.y * Math.cos(angle)
        };
    });
}

function getAxes(poly) {
    let axes = [];
    for (let i = 0; i < poly.length; i++) {
        let p1 = poly[i];
        let p2 = poly[(i + 1) % poly.length];
        let edge = { x: p2.x - p1.x, y: p2.y - p1.y };
        let normal = { x: -edge.y, y: edge.x };
        axes.push(normal);
    }
    return axes;
}

function project(poly, axis) {
    let min = (poly[0].x * axis.x + poly[0].y * axis.y);
    let max = min;
    for (let i = 1; i < poly.length; i++) {
        let proj = (poly[i].x * axis.x + poly[i].y * axis.y);
        if (proj < min) min = proj;
        if (proj > max) max = proj;
    }
    return { min, max };
}

function polygonsIntersect(poly1, poly2) {
    // Fast AABB reject
    let minX1 = Infinity, maxX1 = -Infinity, minY1 = Infinity, maxY1 = -Infinity;
    for (const p of poly1) {
        if (p.x < minX1) minX1 = p.x; if (p.x > maxX1) maxX1 = p.x;
        if (p.y < minY1) minY1 = p.y; if (p.y > maxY1) maxY1 = p.y;
    }
    let minX2 = Infinity, maxX2 = -Infinity, minY2 = Infinity, maxY2 = -Infinity;
    for (const p of poly2) {
        if (p.x < minX2) minX2 = p.x; if (p.x > maxX2) maxX2 = p.x;
        if (p.y < minY2) minY2 = p.y; if (p.y > maxY2) maxY2 = p.y;
    }
    if (maxX1 < minX2 || maxX2 < minX1 || maxY1 < minY2 || maxY2 < minY1) return false;

    // SAT
    let axes = [...getAxes(poly1), ...getAxes(poly2)];
    for (let i = 0; i < axes.length; i++) {
        let p1 = project(poly1, axes[i]);
        let p2 = project(poly2, axes[i]);
        if (p1.max < p2.min || p2.max < p1.min) return false;
    }
    return true;
}

function overlapsAny(polys, placed) {
    for (const p of polys) {
        for (const q of placed) {
            if (polygonsIntersect(p, q)) return true;
        }
    }
    return false;
}

function drawMap(ctx, canvas, thickLines) {
    if (typeof isGlobe !== 'undefined' && isGlobe) ctx.imageSmoothingEnabled = false;

    if (physicalMap && baseImages.map) {
        ctx.drawImage(baseImages.map, 0, 0, canvas.width, canvas.height);
    }

    // Draw Map
    ctx.drawImage(buffer, 0, 0, canvas.width, canvas.height);

    if (physicalMap) {
        if (baseImages.ocean) {
            ctx.drawImage(baseImages.ocean, 0, 0, canvas.width, canvas.height);
        }
    } else {
        if (baseImages.world) {
            ctx.drawImage(baseImages.world, 0, 0, canvas.width, canvas.height);
        }
    }
  
    // Draw Text Settings
    ctx.fillStyle = 'white';
    ctx.lineWidth = zoomAmount > 4 ? 1 : zoomAmount > 2 ? 2 : 3;
    if (thickLines) {
        ctx.lineWidth = 5;
    }

    ctx.lineJoin = 'round';
    ctx.miterLimit = 2;
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.9)';
  
    // Get all valid nations and sort them by size descending (largest to smallest)
    const nations = Object.keys(civs[timeline])
        .filter(nation => civs[timeline][nation].strength > 0)
        .sort((a, b) => civs[timeline][b].size - civs[timeline][a].size);
  
    if (showNames) {
        const placedTexts = []; 

        // Iterate forwards since the array is now sorted largest to smallest
        for (let i = 0; i < nations.length; i++) {
            const nation = nations[i];
            const civ = civs[timeline][nation];
            if (civ.hideName) continue;

            const scaleRatio = canvas.width / buffer.width;
            const originalX = civ.x * 0.96 * scaleRatio;
            const originalY = civ.y * canvas.height / buffer.height;
            
            if (adjustTextPosition) {
                let placed = false;
                let currentSize = civ.size;
                const minSize = isGlobe ? 4 : 1;
                const fontFamily = (typeof isGlobe !== 'undefined' && isGlobe) ? 'px Georgia' : 'px carolingia';

                let text = civ.name;
                text = (fontFamily == 'px Georgia') ? text : text.normalize("NFD").replace(/[\u0300-\u036f]/g, "");

                // Multiply offsets by the original civ size.
                // The bigger the text, the larger the step it can take away from origin.
                const step = civ.size;
                const offsets = [
                    {dx: 0, dy: 0},
                    // Inner radius
                    {dx: step, dy: -step/2}, {dx: -step, dy: -step/2},
                    {dx: 0, dy: -step}, {dx: 0, dy: step},
                    {dx: step * 1.5, dy: 0}, {dx: -step * 1.5, dy: 0},
                    // Outer radius
                    {dx: step * 2, dy: -step}, {dx: -step * 2, dy: -step},
                    {dx: step * 2, dy: step}, {dx: -step * 2, dy: step},
                    {dx: 0, dy: -step * 2}, {dx: 0, dy: step * 2}
                ];
                const angles = [0, -0.15, 0.15, -0.3, 0.3];

                while (!placed && currentSize >= minSize) {
                    const fontSize = currentSize * 3 * scaleRatio;
                    ctx.font = fontSize + fontFamily;
                    ctx.textAlign = 'left';
                    const textWidth = ctx.measureText(text).width;
                    const textHeight = fontSize;

                    for (const offset of offsets) {
                        for (const angle of angles) {
                            const testX = originalX + offset.dx * scaleRatio;
                            const testY = originalY + offset.dy * scaleRatio;
                            const poly = getTextBoxCorners(testX, testY, textWidth, textHeight, angle);

                            if (!overlapsAny([poly], placedTexts)) {
                                placedTexts.push(poly);
                                ctx.save();
                                ctx.translate(testX, testY);
                                ctx.rotate(angle);
                                ctx.strokeText(text, 0, 0);
                                ctx.fillText(text, 0, 0);
                                ctx.restore();
                                placed = true;
                                break;
                            }
                        }
                        if (placed) break;
                    }

                    if (!placed) currentSize -= 1;
                }

                // Note: The previous block that forced a fallback text placement 
                // if (!placed) has been removed. If the text hits the minimum size 
                // and still overlaps, it will simply skip drawing this text entirely.
                
            } else {
                ctx.font = (civ.size * 3 * scaleRatio) + (typeof isGlobe !== 'undefined' && isGlobe ? 'px Georgia' : 'px carolingia');
                ctx.strokeText(civ.name, originalX, originalY);
                ctx.fillText(civ.name, originalX, originalY);
            }
        }
    }
}

function redraw() {
    clearCanvas();
    drawMap(ctx, canvas, false);   
}

function displayNews(year) {
    const allnews = newsContainer.children;
    for (let i = 0; i < allnews.length; i++) {
        allnews[i].style.display = 'none';
    }
    Object.keys(news).forEach(key => {
        const item = news[key];
        const element = document.getElementById(item.id);
        if (element && showNews) {
            if (item.startDate <= year && year <= item.startDate + item.duration) {
                element.style.display = 'flex';
            }
        }
    });
}

// Generate Random Seed Button
const generateSeedButton = document.getElementById('randomSeed');
const generateDownloadButton = document.getElementById('downloadButton');

generateSeedButton.addEventListener('click', () => {
    seedInput.value = generateRandomString();
    changingDimensions = enableGlitching ? true : false;
    calcSeed(seedInput.value);
    redraw();
    displayNews(timeline);
});

generateDownloadButton.addEventListener('click', () => {
    let tempCanvas = document.createElement('canvas');
    let tempCtx = tempCanvas.getContext('2d');
    tempCanvas.width = buffer.width;
    tempCanvas.height = buffer.height;

    tempCtx.fillStyle = 'white';
    tempCtx.fillRect(0, 0, tempCanvas.width, tempCanvas.height);

    drawMap(tempCtx, buffer, true);

    let link = document.createElement('a');
    link.href = tempCanvas.toDataURL('image/png');
    if (typeof seed !== 'undefined' && seed != "" && seed != 0 && seed != null) {
        link.download = `year${timeline}_seed${seed}.png`;
    } else {
        link.download = `year${timeline}.png`;
    }
    link.click();
});

// Scale map
var scaleAmount = 1.4;
window.addEventListener('resize', function() {
    if (canvas) {
        canvas.width = window.innerWidth / scaleAmount;
        canvas.height = window.innerWidth / scaleAmount * 9 / 16;
    }
});
window.dispatchEvent(new Event('resize'));


// Settings Modal
document.getElementById("settings").addEventListener("click", function() {
    document.getElementById("popup").classList.toggle("hidden");
    addOverlay(); 
});
  
document.getElementById("close-popup").addEventListener("click", function() {
    document.getElementById("popup").classList.add("hidden");
    removeOverlay(); 
});
  
const links = document.querySelectorAll(".sidebar ul li a");
  
links.forEach(link => {
    link.addEventListener("click", function(e) {
        e.preventDefault();
        links.forEach(link => link.classList.remove("active"));
        this.classList.add("active");

        const targetSection = document.querySelector(this.getAttribute("href"));
        document.querySelectorAll(".content-section").forEach(section => section.classList.add("hidden"));
        targetSection.classList.remove("hidden");
    });
});
  
function addOverlay() {
    const overlay = document.createElement("div");
    overlay.classList.add("overlay"); 
    document.body.appendChild(overlay); 
}
  
function removeOverlay() {
    const overlay = document.querySelector(".overlay");
    if (overlay) {
        overlay.parentNode.removeChild(overlay); 
    }
}

// Checkboxes
document.getElementById('phy').addEventListener('change', function() {
    dontSpin = true;
    physicalMap = this.checked;
    updateCivs();
    fallback();
});
document.getElementById('names').addEventListener('change', function() {
    dontSpin = true;
    showNames = this.checked;
    updateCivs();
});
document.getElementById('news').addEventListener('change', function() {
    showNews = this.checked;
    displayNews(timeline);
});
document.getElementById('jagged').addEventListener('change', function() {
    if (this.checked) {
        canvas.style.clipPath = 'var(--jagged-edges)';
        canvas.style.boxShadow = '0 0 50px rgba(0, 0, 0, 0.9)';
    } else {
        canvas.style.clipPath = 'none';
        canvas.style.boxShadow = '0 0 10px rgba(0, 0, 0, 0.5)';
    }
});
document.getElementById('adjust').addEventListener('change', function() {
    dontSpin = true; 
    adjustTextPosition = this.checked;
    updateCivs(); 
});