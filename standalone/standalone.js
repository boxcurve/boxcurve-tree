// Standalone Q5 Boxcurve Tree Implementation
// This script contains only the essential code to run the q5 graphic with the classic preset

// Helper functions
const lerp = (start, end, amt) => start + (end - start) * amt;
const constrain = (n, low, high) => Math.max(low, Math.min(n, high));
const map = (value, start1, stop1, start2, stop2) => 
  start2 + (stop2 - start2) * ((value - start1) / (stop1 - start1));

// Classic preset configuration
const classicConfig = {
  maxDepth: 7,
  startDepth: 2,
  branchAngle: 35,
  angleSpeed: 0.3,
  scaleFactor: 0.7,
  xPosition: 50,
  yPosition: 50,
  zPosition: 0,
  moveSpeed: 0.1,
  startingSize: 120,
  rotationX: 0,
  rotationY: 0,
  rotationZ: 0,
  rotationSpeed: 0.7,
  maxZoom: 6.0,
  zoomSpeed: 0.1,
  growthStart: 2,
  growthEnd: 80,
  strokeWeight: 4,
  pixelDepth: 10,
  lightAngleX: 45,
  lightAngleY: 45,
  lightIntensity: 80,
  autoAngle: true,
  autoMove: true,
  autoRotate: true,
  autoDepth: true,
  depthByLevel: true,
  enableLighting: true,
  fillType: 'outline',
  baseColor: [20, 40, 100], // Navy Blue
  brandColor: [240, 78, 35], // Boxcurve Orange
  intermediateColors: [
    [20, 40, 100],  // Base color
    [80, 30, 80],   // Purple
    [120, 40, 70],  // Maroon
    [180, 60, 60],  // Dark Red
    [240, 78, 35]   // Brand color
  ],
  // Animation phases
  movePhase: 0,
  anglePhase: 0,
  depthPhase: 0
};

// Initialize Q5 sketch
function initializeBoxcurveTree() {
  // Wait for Q5 to be available
  if (typeof Q5 === 'undefined') {
    console.error('Q5 library not found! Make sure q5.js is properly loaded.');
    setTimeout(initializeBoxcurveTree, 100);
    return;
  }

  // Create scroller div for page scrolling
  if (!document.getElementById('scroller')) {
    const scroller = document.createElement('div');
    scroller.id = 'scroller';
    document.body.appendChild(scroller);
  }

  // Save config to window for access in the sketch
  window.config = classicConfig;

  // Initialize Q5
  const q = new Q5();
  
  // Runtime variables
  let needsUpdate = true;
  let currentDepth = window.config.startDepth;
  let zoomFactor = 1.0;
  let targetZoom = 1.0;
  let squaresDrawn = 0;
  let lastFrameTime = 0;
  let frameCount = 0;

  // DRAWING FUNCTIONS
  
  function drawBoxcurveTree(x, y, size, depth, scrollProgress) {
    q.push();
    q.translate(x, y);
    
    if (depth > 0) {
      const p1 = [-size / 2, -size / 2];
      const p2 = [size / 2, -size / 2];
      generateTree([p1, p2], 0, depth, scrollProgress);
    }
    
    q.pop();
  }
  
  function generateTree(coordSet, depth, maxDepth, scrollProgress) {
    if (depth >= maxDepth) return;
    
    const p1 = coordSet[0];
    const p2 = coordSet[1];
    
    // Draw the cube (square in 2D mode)
    const cubeCoordSet = drawCube(p1, p2, depth, scrollProgress);
    
    // Calculate next branch angle
    let mirror = false;
    
    // Draw the triangle for branch connection
    const triangleCoordSets = drawTriangle(cubeCoordSet[0], cubeCoordSet[1], depth, window.config.branchAngle, mirror, scrollProgress);
    
    // Continue with recursion for next branches
    for (let nextCoordSet of triangleCoordSets) {
      generateTree(nextCoordSet, depth + 1, maxDepth, scrollProgress);
    }
  }
  
  function drawCube(p1, p2, depth, scrollProgress) {
    // Calculate the other two points of the square
    const p1_to_p2 = [p1[0] - p2[0], p1[1] - p2[1]];
    const p1_to_p4 = [-p1_to_p2[1], p1_to_p2[0]];
    
    const p3 = [p2[0] + p1_to_p4[0], p2[1] + p1_to_p4[1]];
    const p4 = [p1[0] + p1_to_p4[0], p1[1] + p1_to_p4[1]];
    
    // Get style based on settings
    const style = getStyle(depth, "cube", scrollProgress);
    
    // Calculate actual depth based on settings (used for shading)
    let actualDepth = window.config.pixelDepth;
    
    // Vary depth by level if enabled
    if (window.config.depthByLevel) {
      actualDepth = window.config.pixelDepth * (1.0 - (depth / window.config.maxDepth) * 0.5);
    }
    
    // Calculate lighting effect if enabled
    let shadeFactor = 1.0;
    
    if (window.config.enableLighting) {
      // Convert light angles to radians
      const lightX = q.radians(window.config.lightAngleX);
      const lightY = q.radians(window.config.lightAngleY);
      
      // Calculate light direction vector (simplified)
      const lightDirX = Math.cos(lightY) * Math.sin(lightX);
      const lightDirY = Math.sin(lightY);
      const lightDirZ = Math.cos(lightY) * Math.cos(lightX);
      
      // We'll use a simple directional lighting model
      // The face normal is just (0, 0, 1) for the front face
      const dotProduct = lightDirZ; // Simplified dot product for front face
      
      // Map the dot product to shade
      const lightIntensityFactor = window.config.lightIntensity / 100;
      shadeFactor = 0.3 + 0.7 * Math.max(0, dotProduct) * lightIntensityFactor;
    }
    
    q.beginShape();
    
    // Set fill color if specified
    if (style.fill) {
      const r = style.fill[0] * shadeFactor / 255;
      const g = style.fill[1] * shadeFactor / 255;
      const b = style.fill[2] * shadeFactor / 255;
      q.fill(r, g, b);
    } else {
      q.noFill();
    }
    
    // Set stroke if specified
    if (style.outline) {
      if (style.outline.length > 3) {
        q.stroke(
          style.outline[0] / 255, 
          style.outline[1] / 255, 
          style.outline[2] / 255, 
          style.outline[3] / 255
        );
      } else {
        q.stroke(
          style.outline[0] / 255, 
          style.outline[1] / 255, 
          style.outline[2] / 255
        );
      }
      q.strokeWeight(window.config.strokeWeight);
    } else {
      q.noStroke();
    }
    
    // Draw the square with 4 vertices
    q.vertex(p1[0], p1[1]);
    q.vertex(p2[0], p2[1]);
    q.vertex(p3[0], p3[1]);
    q.vertex(p4[0], p4[1]);
    q.endShape(q.CLOSE);
    
    squaresDrawn++;
    
    return [p3, p4];
  }
  
  function drawTriangle(p1, p2, depth, angle, mirror, scrollProgress) {
    // Convert angle to radians
    let angle1 = Math.PI * ((90 - angle) / 180);
    let angle2 = Math.PI * (angle / 180);
    
    if (mirror) {
      [angle1, angle2] = [angle2, angle1];
    }
    
    const angle3 = Math.PI - angle1 - angle2;
    
    // Calculate vectors and lengths
    const p1_to_p2 = [p2[0] - p1[0], p2[1] - p1[1]];
    const length_p1_to_p2 = Math.sqrt(p1_to_p2[0] * p1_to_p2[0] + p1_to_p2[1] * p1_to_p2[1]);
    const length_p1_to_p3 = length_p1_to_p2 * Math.sin(angle2) / Math.sin(angle3);
    
    const x = p1_to_p2[0];
    const y = p1_to_p2[1];
    
    // Calculate third point using the equations
    const equation_1 = p1[0] * x + p1[1] * y + length_p1_to_p3 * length_p1_to_p2 * Math.cos(angle1);
    const equation_2 = p2[1] * x - p2[0] * y + length_p1_to_p3 * length_p1_to_p2 * Math.sin(angle1);
    
    const factor = 1 / (length_p1_to_p2 * length_p1_to_p2);
    const x3 = factor * (x * equation_1 - y * equation_2);
    const y3 = factor * (y * equation_1 + x * equation_2);
    
    const p3 = [x3, y3];
    
    // Return the coordinates for the next branches
    return [[p3, p1], [p2, p3]];
  }
  
  function getStyle(depth, shape, scrollProgress) {
    // Determine color based on depth and settings
    let fillColor, outlineColor;
    
    switch(window.config.fillType) {
      case 'outline':
        // Just outlines, no fill
        fillColor = null;
        outlineColor = window.config.brandColor;
        break;
        
      case 'solid':
        // Solid fill based on depth
        fillColor = (depth === 0) ? window.config.baseColor : window.config.brandColor;
        outlineColor = null;
        break;
        
      case 'sidewalls':
        // Side walls only - use fill color but no outline
        fillColor = (depth === 0) ? window.config.baseColor : window.config.brandColor;
        outlineColor = window.config.brandColor; // Still need outline for the edges
        break;
        
      case 'gradient':
      default:
        // Gradient fill based on depth
        const colorIndex = constrain(map(depth, 0, window.config.maxDepth, 0, window.config.intermediateColors.length - 1), 0, window.config.intermediateColors.length - 1);
        const lowerIndex = Math.floor(colorIndex);
        const upperIndex = Math.ceil(colorIndex);
        const blendFactor = colorIndex - lowerIndex;
        
        if (lowerIndex === upperIndex) {
          fillColor = window.config.intermediateColors[lowerIndex];
        } else {
          // Blend between colors
          fillColor = [
            lerp(window.config.intermediateColors[lowerIndex][0], window.config.intermediateColors[upperIndex][0], blendFactor),
            lerp(window.config.intermediateColors[lowerIndex][1], window.config.intermediateColors[upperIndex][1], blendFactor),
            lerp(window.config.intermediateColors[lowerIndex][2], window.config.intermediateColors[upperIndex][2], blendFactor)
          ];
        }
        
        // Progressively remove outline as we scroll
        const outlineOpacity = map(scrollProgress, 0.3, 0.7, 255, 0);
        outlineColor = (outlineOpacity > 0) ? [...window.config.brandColor, outlineOpacity] : null;
        break;
    }
    
    return {
      fill: fillColor,
      outline: outlineColor,
      fillType: window.config.fillType
    };
  }

  // MAIN Q5 FUNCTIONS
  
  // Setup function
  q.setup = function() {
    console.log('Q5 Boxcurve Tree setup called');
    
    // Create canvas with proper positioning
    const canvas = q.createCanvas(window.innerWidth, window.innerHeight);
    
    // Set canvas ID and positioning
    if (canvas && canvas.canvas) {
      canvas.canvas.id = 'treeCanvas';
      canvas.canvas.style.position = 'fixed';
      canvas.canvas.style.top = '0';
      canvas.canvas.style.left = '0';
      canvas.canvas.style.width = '100%';
      canvas.canvas.style.height = '100%';
      canvas.canvas.style.zIndex = '1';
      canvas.canvas.style.pointerEvents = 'none';
    }
    
    // Set color mode to match float values used in q5 (0-1 instead of 0-255)
    q.colorMode(q.RGB, 1);
    
    // Center rectangle mode for consistent drawing
    if (typeof q.rectMode === 'function') {
      q.rectMode(q.CENTER);
    }
    
    q.noStroke();
    
    // Initialize parameters
    lastFrameTime = performance.now();
    
    // Force first update
    needsUpdate = true;
  };

  // Draw function
  q.draw = function() {
    const currentTime = performance.now();
    const deltaTime = (currentTime - lastFrameTime) / 1000; // Convert to seconds
    lastFrameTime = currentTime;
    frameCount++;

    // Handle auto-animations
    if (window.config.autoRotate || window.config.autoMove || window.config.autoAngle || window.config.autoDepth) {
      if (window.config.autoRotate) {
        window.config.rotationY += window.config.rotationSpeed * deltaTime * 15;
        window.config.rotationZ += window.config.rotationSpeed * deltaTime * 5;
        
        if (window.config.rotationY > 180) window.config.rotationY -= 360;
        if (window.config.rotationZ > 180) window.config.rotationZ -= 360;
      }
      
      if (window.config.autoMove) {
        window.config.movePhase += window.config.moveSpeed * deltaTime;
        if (window.config.movePhase > Math.PI * 2) window.config.movePhase -= Math.PI * 2;
        
        const xRange = 30;
        const yRange = 8;
        const zRange = 100;
        
        const newX = 50 + xRange * Math.sin(window.config.movePhase);
        const newY = 50 + yRange * Math.cos(window.config.movePhase * 0.3);
        const newZ = zRange * Math.sin(window.config.movePhase * 0.5);
        
        const xzLerpFactor = Math.min(0.05 * (60 * deltaTime), 0.2);
        const yLerpFactor = Math.min(0.02 * (60 * deltaTime), 0.08);
        
        window.config.xPosition = lerp(window.config.xPosition, newX, xzLerpFactor);
        window.config.yPosition = lerp(window.config.yPosition, newY, yLerpFactor);
        window.config.zPosition = lerp(window.config.zPosition, newZ, xzLerpFactor);
      }
      
      if (window.config.autoAngle) {
        window.config.anglePhase += window.config.angleSpeed * deltaTime;
        if (window.config.anglePhase > Math.PI * 2) window.config.anglePhase -= Math.PI * 2;
        
        const minAngle = 15;
        const maxAngle = 75;
        const range = maxAngle - minAngle;
        
        const newAngle = minAngle + range * (0.5 + 0.5 * Math.sin(window.config.anglePhase));
        window.config.branchAngle = newAngle;
      }
      
      if (window.config.autoDepth) {
        window.config.depthPhase += 0.2 * deltaTime;
        if (window.config.depthPhase > Math.PI * 2) window.config.depthPhase -= Math.PI * 2;
        
        const minDepth = 5;
        const maxDepth = 25;
        const rangeDepth = maxDepth - minDepth;
        
        const newDepth = minDepth + rangeDepth * (0.5 + 0.5 * Math.sin(window.config.depthPhase));
        window.config.pixelDepth = newDepth;
      }
      
      needsUpdate = true;
    }
    
    if (!needsUpdate) return;
    
    // Start measuring rendering time
    squaresDrawn = 0;
    
    // Clear the canvas with a white background
    q.background(1, 1, 1, 1);
    
    // Calculate scroll progress (0-1 based on page scroll position)
    const maxScroll = document.body.scrollHeight - window.innerHeight;
    const currentScroll = window.scrollY;
    const scrollProgress = constrain(currentScroll / maxScroll, 0, 1);
    
    // Calculate normalized scroll progress based on growth start/end settings
    const growthRange = window.config.growthEnd - window.config.growthStart;
    const normalizedScrollProgress = constrain(
      map(scrollProgress * 100, window.config.growthStart, window.config.growthEnd, 0, 1), 
      0, 
      1
    );
    
    // Map the normalized scroll progress to determine tree depth
    currentDepth = Math.floor(map(normalizedScrollProgress, 0, 1, window.config.startDepth, window.config.maxDepth));
    
    // Calculate target zoom based on scroll
    targetZoom = map(scrollProgress, 0, 1, 1.0, window.config.maxZoom);
    
    // Smoothly adjust zoom
    zoomFactor += (targetZoom - zoomFactor) * window.config.zoomSpeed;
    
    // Ensure zoom is exactly 1.0 when at the top of the page (with a small tolerance)
    if (scrollProgress < 0.01) {
      zoomFactor = lerp(zoomFactor, 1.0, 0.1);
      if (Math.abs(zoomFactor - 1.0) < 0.01) {
        zoomFactor = 1.0;
      }
    }
    
    // Apply transformations and draw the tree
    q.push();
    
    // First translate to center of canvas
    q.translate(q.width/2, q.height/2);
    
    // Then add position offsets
    const xPos = map(window.config.xPosition, 0, 100, -q.width/2, q.width/2);
    const yPos = map(window.config.yPosition, 0, 100, -q.height/2, q.height/2);
    q.translate(xPos, yPos);
    
    // Apply Z rotation
    q.rotate(q.radians(window.config.rotationZ));
    
    // Scale based on zoom factor
    q.scale(zoomFactor);
    
    // Draw the tree with current depth
    drawBoxcurveTree(0, 0, window.config.startingSize, currentDepth, scrollProgress);
    
    q.pop();
    
    // Mark update as complete
    needsUpdate = false;
  };

  // Window resize handler
  q.windowResized = function() {
    q.resizeCanvas(window.innerWidth, window.innerHeight);
    needsUpdate = true; // Force redraw after resize
  };
  
  // Add scroll listener
  window.addEventListener('scroll', function() {
    needsUpdate = true;
  });

  console.log('Q5 Boxcurve Tree initialized successfully');
  return q;
}

// Initialize when the document is ready
document.addEventListener('DOMContentLoaded', function() {
  // Make sure body has white background and scrollable height
  document.body.style.background = '#ffffff';
  document.body.style.margin = '0';
  document.body.style.padding = '0';
  document.body.style.minHeight = '500vh';
  
  // Add necessary CSS to ensure proper canvas positioning
  const style = document.createElement('style');
  style.innerHTML = `
    #treeCanvas {
      position: fixed !important;
      top: 0 !important;
      left: 0 !important;
      width: 100% !important;
      height: 100% !important;
      z-index: 1 !important;
      pointer-events: none !important;
    }
    #scroller {
      position: absolute;
      top: 0;
      left: 0;
      width: 100%;
      height: 500vh;
      z-index: 0;
      background: transparent;
      pointer-events: none;
    }
  `;
  document.head.appendChild(style);
  
  // Initialize the Q5 Boxcurve Tree
  initializeBoxcurveTree();
}); 