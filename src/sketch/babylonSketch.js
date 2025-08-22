// Use global BABYLON namespace instead of imports
// Access all classes via the BABYLON global object
// For example: BABYLON.Engine, BABYLON.Scene, etc.

function lerp(a, b, t) {
  return a * (1 - t) + b * t;
}
function constrain(x, lo, hi) {
  return Math.min(Math.max(x, lo), hi);
}
function map(value, istart, istop, ostart, ostop, clamp) {
  let val = ostart + (ostop - ostart) * ((value - istart) / (istop - istart));
  if (!clamp) return val;
  if (ostart < ostop) return Math.min(Math.max(val, ostart), ostop);
  else return Math.min(Math.max(val, ostop), ostart);
}

function getStyle(depth, scrollProgress, config) {
  let fillColor, outlineColor;
  switch(config.fillType) {
    case 'outline':
      fillColor = null;
      outlineColor = config.brandColor;
      break;
    case 'solid':
      fillColor = (depth === 0) ? config.baseColor : config.brandColor;
      outlineColor = null;
      break;
    case 'sidewalls':
      fillColor = (depth === 0) ? config.baseColor : config.brandColor;
      outlineColor = config.brandColor;
      break;
    case 'gradient':
    default:
      const colorIndex = constrain(map(depth, 0, config.maxDepth, 0, config.intermediateColors.length - 1), 0, config.intermediateColors.length - 1);
      const lowerIndex = Math.floor(colorIndex);
      const upperIndex = Math.ceil(colorIndex);
      const blendFactor = colorIndex - lowerIndex;
      if (lowerIndex === upperIndex) {
        fillColor = config.intermediateColors[lowerIndex];
      } else {
        fillColor = [
          lerp(config.intermediateColors[lowerIndex][0], config.intermediateColors[upperIndex][0], blendFactor),
          lerp(config.intermediateColors[lowerIndex][1], config.intermediateColors[upperIndex][1], blendFactor),
          lerp(config.intermediateColors[lowerIndex][2], config.intermediateColors[upperIndex][2], blendFactor)
        ];
      }
      const outlineOpacity = map(scrollProgress, 0.3, 0.7, 255, 0);
      outlineColor = (outlineOpacity > 0) ? [...config.brandColor, outlineOpacity] : null;
      break;
  }
  return { fill: fillColor, outline: outlineColor };
}

// Helper: Get color hex for a given depth (gradient, solid, etc)
function getColor(depth, scrollProgress, config) {
  let fillColor;
  switch(config.fillType) {
    case 'solid':
      fillColor = (depth === 0) ? config.baseColor : config.brandColor;
      break;
    case 'outline':
      fillColor = config.brandColor;
      break;
    case 'wireframe':
      // Use gradient colors for wireframe to get nice alternating colors
      const colorIndex = constrain(map(depth, 0, config.maxDepth, 0, config.intermediateColors.length - 1), 0, config.intermediateColors.length - 1);
      const lowerIndex = Math.floor(colorIndex);
      const upperIndex = Math.ceil(colorIndex);
      const blendFactor = colorIndex - lowerIndex;
      if (lowerIndex === upperIndex) {
        fillColor = config.intermediateColors[lowerIndex];
      } else {
        fillColor = [
          lerp(config.intermediateColors[lowerIndex][0], config.intermediateColors[upperIndex][0], blendFactor),
          lerp(config.intermediateColors[lowerIndex][1], config.intermediateColors[upperIndex][1], blendFactor),
          lerp(config.intermediateColors[lowerIndex][2], config.intermediateColors[upperIndex][2], blendFactor)
        ];
      }
      break;
    case 'sidewalls':
      fillColor = (depth === 0) ? config.baseColor : config.brandColor;
      break;
    case 'gradient':
    default:
      const gradientColorIndex = constrain(map(depth, 0, config.maxDepth, 0, config.intermediateColors.length - 1), 0, config.intermediateColors.length - 1);
      const gradientLowerIndex = Math.floor(gradientColorIndex);
      const gradientUpperIndex = Math.ceil(gradientColorIndex);
      const gradientBlendFactor = gradientColorIndex - gradientLowerIndex;
      if (gradientLowerIndex === gradientUpperIndex) {
        fillColor = config.intermediateColors[gradientLowerIndex];
      } else {
        fillColor = [
          lerp(config.intermediateColors[gradientLowerIndex][0], config.intermediateColors[gradientUpperIndex][0], gradientBlendFactor),
          lerp(config.intermediateColors[gradientLowerIndex][1], config.intermediateColors[gradientUpperIndex][1], gradientBlendFactor),
          lerp(config.intermediateColors[gradientLowerIndex][2], config.intermediateColors[gradientUpperIndex][2], gradientBlendFactor)
        ];
      }
      break;
  }
  return fillColor;
}

function rgbToBabylonColor(rgb) {
  if (Array.isArray(rgb)) {
    return new BABYLON.Color3(rgb[0] / 255, rgb[1] / 255, rgb[2] / 255);
  }
  return BABYLON.Color3.White();
}

// These are set inside initializeBabylonSketch and captured by closures
let treeRoot;

function getCurrentDepth(scrollProgress, config) {
  const normalizedScroll = constrain(
    map(scrollProgress * 100, config.growthStart, config.growthEnd, 0, 1),
    0, 1
  );
  return Math.floor(map(normalizedScroll, 0, 1, config.startDepth, config.maxDepth));
}

// Draw a cube following the threeSketch/r3f approach and add to treeRoot
function drawCube(p1, p2, depth, scrollProgress, config, scene) {
  // Calculate p3,p4 as in threeSketch (exact same logic)
  const p1_to_p2 = [p1[0] - p2[0], p1[1] - p2[1]];
  const p1_to_p4 = [-p1_to_p2[1], p1_to_p2[0]];
  const p3 = [p2[0] + p1_to_p4[0], p2[1] + p1_to_p4[1]];
  const p4 = [p1[0] + p1_to_p4[0], p1[1] + p1_to_p4[1]];
  
  // Calculate cube depth (thickness) - make much thinner for flat appearance
  let d = Math.max(0.5, config.pixelDepth * 0.1); // Much thinner than original
  if (config.depthByLevel) {
    d *= (1.0 - (depth / config.maxDepth) * 0.5);
  }
  
  // Compute size and orientation - match threeSketch exactly
  const size = Math.hypot(p1_to_p2[0], p1_to_p2[1]);
  const vx = p2[0] - p1[0];
  const vy = p2[1] - p1[1];
  const angleZ = Math.atan2(vy, vx);
  
  // Compute centroid for positioning - match threeSketch exactly
  const cx = (p1[0] + p2[0] + p3[0] + p4[0]) / 4;
  const cy = (p1[1] + p2[1] + p3[1] + p4[1]) / 4;
  
  const colorHex = getColor(depth, scrollProgress, config);

  // Create a group to handle rotation around centroid (like threeSketch)
  const cubeGroup = new BABYLON.TransformNode('cubeGroup' + Math.random(), scene);
  cubeGroup.position = new BABYLON.Vector3(cx, cy, 0);
  cubeGroup.rotation = new BABYLON.Vector3(0, 0, angleZ);

  if (config.fillType === 'outline') {
    // Create box with edge-only rendering (like Three.js EdgesGeometry)
    const box = BABYLON.MeshBuilder.CreateBox('box' + Math.random(), 
      { width: size, height: size, depth: d }, scene);
    box.position = new BABYLON.Vector3(0, 0, -d / 2);
    box.parent = cubeGroup;
    
    // Create edge-only material (not full wireframe)
    const mat = new BABYLON.StandardMaterial('outlineMat' + Math.random(), scene);
    mat.diffuseColor = new BABYLON.Color3(0, 0, 0); // Transparent fill
    mat.alpha = 0; // Make fill invisible
    mat.wireframe = false; // Don't use wireframe
    
    // Create edge lines using LineSystem
    const edges = [];
    const halfSize = size / 2;
    const halfDepth = d / 2;
    
    // Define the 12 edges of a box
    const points = [
      // Front face
      new BABYLON.Vector3(-halfSize, -halfSize, halfDepth),
      new BABYLON.Vector3(halfSize, -halfSize, halfDepth),
      new BABYLON.Vector3(halfSize, halfSize, halfDepth),
      new BABYLON.Vector3(-halfSize, halfSize, halfDepth),
      // Back face  
      new BABYLON.Vector3(-halfSize, -halfSize, -halfDepth),
      new BABYLON.Vector3(halfSize, -halfSize, -halfDepth),
      new BABYLON.Vector3(halfSize, halfSize, -halfDepth),
      new BABYLON.Vector3(-halfSize, halfSize, -halfDepth)
    ];
    
    // Front face edges
    edges.push([points[0], points[1]]);
    edges.push([points[1], points[2]]);
    edges.push([points[2], points[3]]);
    edges.push([points[3], points[0]]);
    
    // Back face edges
    edges.push([points[4], points[5]]);
    edges.push([points[5], points[6]]);
    edges.push([points[6], points[7]]);
    edges.push([points[7], points[4]]);
    
    // Connecting edges
    edges.push([points[0], points[4]]);
    edges.push([points[1], points[5]]);
    edges.push([points[2], points[6]]);
    edges.push([points[3], points[7]]);
    
    const lineSystem = BABYLON.MeshBuilder.CreateLineSystem('edges' + Math.random(), {lines: edges}, scene);
    lineSystem.color = rgbToBabylonColor(colorHex);
    lineSystem.position = new BABYLON.Vector3(0, 0, -d / 2);
    lineSystem.parent = cubeGroup;
    
    box.dispose(); // We only need the edges, not the box
  } else if (config.fillType === 'wireframe') {
    // Create wireframe box with crosses - the original "error" that looked good!
    console.log('Babylon: Creating wireframe box with color:', colorHex);
    const box = BABYLON.MeshBuilder.CreateBox('wireframeBox' + Math.random(), 
      { width: size, height: size, depth: d }, scene);
    box.position = new BABYLON.Vector3(0, 0, -d / 2);
    box.parent = cubeGroup;
    
    // Create full wireframe material with crosses
    const mat = new BABYLON.StandardMaterial('wireframeMat' + Math.random(), scene);
    mat.wireframe = true; // This creates the crosses!
    mat.diffuseColor = rgbToBabylonColor(colorHex);
    mat.specularColor = BABYLON.Color3.Black();
    box.material = mat;
    console.log('Babylon: Wireframe box created');
  } else {
    // Create solid box
    const box = BABYLON.MeshBuilder.CreateBox('solidBox' + Math.random(), 
      { width: size, height: size, depth: d }, scene);
    box.position = new BABYLON.Vector3(0, 0, -d / 2);
    box.parent = cubeGroup;
    
    const mat = new BABYLON.StandardMaterial('solidMat' + Math.random(), scene);
    mat.diffuseColor = rgbToBabylonColor(colorHex);
    mat.specularColor = BABYLON.Color3.Black();
    box.material = mat;
  }
  
  // Add group to tree root
  cubeGroup.parent = treeRoot;
  
  // Return the top edge points for next level (match threeSketch: [p3, p4])
  return [p3, p4];
}

// Compute the two child coordinate sets for next branches (mirror threeSketch)
function drawTriangle(p1, p2, scrollProgress, config) {
  const angle = config.branchAngle;
  const a1 = Math.PI * ((90 - angle) / 180);
  const a2 = Math.PI * (angle / 180);
  const a3 = Math.PI - a1 - a2;
  const vx = p2[0] - p1[0];
  const vy = p2[1] - p1[1];
  const len12 = Math.hypot(vx, vy);
  const len13 = len12 * Math.sin(a2) / Math.sin(a3);
  const eq1 = p1[0] * vx + p1[1] * vy + len13 * len12 * Math.cos(a1);
  const eq2 = p2[1] * vx - p2[0] * vy + len13 * len12 * Math.sin(a1);
  const factor = 1 / (len12 * len12);
  const x3 = factor * (vx * eq1 - vy * eq2);
  const y3 = factor * (vy * eq1 + vx * eq2);
  const p3 = [x3, y3];
  return [[p3, p1], [p2, p3]];
}

// Recursively generate the tree (align with threeSketch)
function generateTree(coordSet, depth, maxDepth, scrollProgress, config, scene) {
  if (depth >= maxDepth) return;
  
  const [p1, p2] = coordSet;
  
  // Draw the cube for this branch
  const cubeCoordSet = drawCube(p1, p2, depth, scrollProgress, config, scene);
  
  // Calculate next squares
  const size = Math.sqrt((p1[0] - p2[0]) ** 2 + (p1[1] - p2[1]) ** 2);
  const nextSize = size * config.scaleFactor;
  
  // Draw the triangle for branch connection
  const triangleCoordSets = drawTriangle(cubeCoordSet[0], cubeCoordSet[1], scrollProgress, config);
  
  // Continue with recursion for next branches
  triangleCoordSets.forEach(nextSet => {
    generateTree(nextSet, depth + 1, maxDepth, scrollProgress, config, scene);
  });
}

window.initializeBabylonSketch = function() {
  // Cleanup any existing renderers first
  if (window.cleanupBabylonSketch) window.cleanupBabylonSketch();
  if (window.cleanupThreeSketch) window.cleanupThreeSketch();
  if (window.cleanupR3fSketch) window.cleanupR3fSketch();

  // Establish a baseline orientation unique to babylon so controls read as 0
  if (window.config.renderEngine === 'babylon') {
    window.babylonBaseline = {
      rotationX: 0,
      rotationY: 0,
      rotationZ: 180, // Rotate 180 degrees on Z-axis to fix upside-down orientation
      xPosition: 0,
      yPosition: 0,
      zPosition: 0
    };
    Object.assign(window.config, {
      rotationX: 0,
      rotationY: 0,
      rotationZ: 0
    });
    if (window.controlPanel) {
      window.controlPanel.updateControlsFromConfig();
      window.controlPanel.needsUpdate = true;
    }
  }

  // Remove any existing canvas
  const canvases = document.querySelectorAll('canvas');
  canvases.forEach(canvas => canvas.remove());
  // Remove any previous roots
  const oldRoots = document.querySelectorAll('#babylon-root, #three-root, #r3f-root');
  oldRoots.forEach(root => root.remove());
  // Create a new root div
  const rootDiv = document.createElement('div');
  rootDiv.id = 'babylon-root';
  document.body.appendChild(rootDiv);
  // Create canvas
  const canvas = document.createElement('canvas');
  canvas.id = 'babylon-canvas';
  canvas.style.position = 'fixed';
  canvas.style.top = '0';
  canvas.style.left = '0';
  canvas.style.width = '100vw';
  canvas.style.height = '100vh';
  canvas.style.zIndex = '-1';
  canvas.style.pointerEvents = 'none';
  rootDiv.appendChild(canvas);
  
  // Babylon engine and scene
  const engine = new BABYLON.Engine(canvas, true);
  const scene = new BABYLON.Scene(engine);
  
  // Set background color to match other renderers
  scene.clearColor = new BABYLON.Color3(1, 1, 1); // White background
  
  // Create a camera and fit distance similar to threeSketch
  const maxTreeSize = window.config.startingSize * Math.pow(window.config.scaleFactor, window.config.maxDepth) * 2 + 200;
  const distance = maxTreeSize * 1.2;
  
  // Position camera like threeSketch - looking down the Z axis towards origin
  const camera = new BABYLON.ArcRotateCamera('camera', 0, 0, distance, new BABYLON.Vector3(0, 0, 0), scene);
  camera.attachControl(canvas, false);
  camera.inputs.clear(); // Disable user controls
  
  // Set camera to look straight down Z-axis (like threeSketch perspective camera)
  camera.setPosition(new BABYLON.Vector3(0, 0, distance));
  
  // Lighting
  const ambientLight = new BABYLON.HemisphericLight('hemi', new BABYLON.Vector3(0, 1, 0), scene);
  ambientLight.intensity = 0.5;
  const directionalLight = new BABYLON.DirectionalLight('dir', new BABYLON.Vector3(1, 1, 2), scene);
  directionalLight.intensity = 1;
  
  // Animation loop
  let scrollProgress = 0;
  let treeGroupContainer = null;
  let lastUpdateState = null; // Track when we need to rebuild
  let isUpdating = false; // Prevent simultaneous updates
  
  function updateScene() {
    if (isUpdating) return; // Prevent overlapping updates
    isUpdating = true;
    // Get current config
    const config = window.config;
    
    // Get current window scroll position
    const maxScroll = document.body.scrollHeight - window.innerHeight;
    const currentScroll = window.scrollY;
    scrollProgress = constrain(currentScroll / maxScroll, 0, 1);
    
    // Calculate current depth based on scroll progress
    const currentDepth = getCurrentDepth(scrollProgress, config);
    
    // Create state hash to detect changes (excluding auto-rotation values)
    const currentState = {
      depth: currentDepth,
      fillType: config.fillType, // This should trigger rebuild when changed
      branchAngle: Math.round(config.branchAngle * 100), // Round to avoid float precision issues
      startingSize: Math.round(config.startingSize),
      xPos: Math.round(config.xPosition),
      yPos: Math.round(config.yPosition),
      zPos: Math.round(config.zPosition || 0),
      // Don't include rotationX/Y/Z in state - they're handled in render loop
      scrollProgress: Math.round(scrollProgress * 1000) // Round scroll to avoid micro-changes
    };
    
    // Only rebuild tree if something actually changed
    const stateChanged = !lastUpdateState || 
      JSON.stringify(currentState) !== JSON.stringify(lastUpdateState);
    
    if (!stateChanged) {
      // Still update camera position even if tree doesn't change
      const xPos = map(config.xPosition, 0, 100, -window.innerWidth / 2, window.innerWidth / 2);
      const yPos = map(config.yPosition, 0, 100, -window.innerHeight / 2, window.innerHeight / 2);
      const zPos = config.zPosition || 0;
      const zoomFactor = map(scrollProgress, 0, 1, 1.0, config.maxZoom);
      
      camera.setTarget(new BABYLON.Vector3(xPos, yPos, zPos));
      camera.setPosition(new BABYLON.Vector3(xPos, yPos, zPos + distance / zoomFactor));
      return; // Skip tree rebuild
    }
    
    console.log('Babylon: Rebuilding tree due to state change');
    lastUpdateState = { ...currentState };
    
    // Remove previous tree group if present and dispose properly
    if (treeGroupContainer && stateChanged) {
      // Dispose all child meshes and materials
      treeGroupContainer.getChildMeshes().forEach(mesh => {
        if (mesh.geometry) mesh.geometry.dispose();
        if (mesh.material) {
          if (Array.isArray(mesh.material)) {
            mesh.material.forEach(mat => mat.dispose());
          } else {
            mesh.material.dispose();
          }
        }
        mesh.dispose();
      });
      treeGroupContainer.dispose();
      treeGroupContainer = null;
    }
    
    // Tree position
    const xPos = map(config.xPosition, 0, 100, -window.innerWidth / 2, window.innerWidth / 2);
    const yPos = map(config.yPosition, 0, 100, -window.innerHeight / 2, window.innerHeight / 2);
    const zPos = config.zPosition || 0;
    
    // Zoom and camera positioning (match threeSketch approach)
    const zoomFactor = map(scrollProgress, 0, 1, 1.0, config.maxZoom);
    camera.setTarget(new BABYLON.Vector3(xPos, yPos, zPos));
    camera.setPosition(new BABYLON.Vector3(xPos, yPos, zPos + distance / zoomFactor));
    
    // Create tree group only if we need to rebuild
    if (!treeGroupContainer || stateChanged) {
      if (!treeGroupContainer) {
        treeGroupContainer = new BABYLON.TransformNode('treeContainer', scene);
      }
      treeGroupContainer.position = new BABYLON.Vector3(xPos, yPos, zPos);
      treeGroupContainer.scaling = new BABYLON.Vector3(zoomFactor, zoomFactor, zoomFactor);
    }
    
    // Only rebuild tree geometry if state changed
    if (stateChanged) {
      // Update intermediate colors when needed
      if (!config.intermediateColors) {
        config.intermediateColors = [
          config.baseColor,
          [80, 30, 80],  // Purple
          [120, 40, 70], // Maroon
          [180, 60, 60], // Dark Red
          config.brandColor
        ];
      }
      
      // Prepare a fresh root group for this frame's tree
      treeRoot = new BABYLON.TransformNode('treeRoot', scene);
      treeGroupContainer.addChild(treeRoot);
      
      // Seed points for initial square (match threeSketch exactly)
      const size = config.startingSize;
      const p1 = [-size / 2, size / 2];
      const p2 = [ size / 2, size / 2];
      
      // Generate tree using proper Pythagoras geometry
      generateTree([p1, p2], 0, currentDepth, scrollProgress, config, scene);
    }

    // Apply rotations: baseline + user config - only when state changes
    if (treeRoot && stateChanged) {
      const rotXDeg = (window.babylonBaseline?.rotationX || 0) + config.rotationX;
      const rotYDeg = (window.babylonBaseline?.rotationY || 0) + config.rotationY;
      const rotZDeg = (window.babylonBaseline?.rotationZ || 0) + config.rotationZ;
      treeRoot.rotation = new BABYLON.Vector3(
        rotXDeg * Math.PI / 180,
        rotYDeg * Math.PI / 180,
        rotZDeg * Math.PI / 180
      );
    }
    
    isUpdating = false; // Reset flag
  }
  
  // Initial draw
  updateScene();
  
  // Throttle updates heavily to prevent flickering
  let updateTimeout;
  let lastScrollY = window.scrollY;
  
  function throttledUpdate() {
    if (updateTimeout) clearTimeout(updateTimeout);
    updateTimeout = setTimeout(updateScene, 200); // Even slower updates
  }
  
  // Only update on significant scroll changes
  function handleScroll() {
    const currentScrollY = window.scrollY;
    if (Math.abs(currentScrollY - lastScrollY) > 10) { // Only update if scroll changed by 10px+
      lastScrollY = currentScrollY;
      throttledUpdate();
    }
  }
  
  // Listen for scroll and resize with heavy throttling
  window.addEventListener('scroll', handleScroll);
  window.addEventListener('resize', () => {
    engine.resize();
    throttledUpdate();
  });
  
  // Listen for fillType changes directly
  const fillTypeSelect = document.getElementById('fillType');
  if (fillTypeSelect) {
    fillTypeSelect.addEventListener('change', () => {
      console.log('Babylon: FillType changed, forcing update');
      setTimeout(updateScene, 50); // Small delay to ensure config is updated
    });
  }

  // Poll for config changes more frequently to catch fillType changes
  const configInterval = setInterval(() => {
    updateScene(); // Always check for changes, including fillType
  }, 100);
  
  // Cleanup function for when renderer is switched
  window.cleanupBabylonSketch = function() {
    if (updateTimeout) clearTimeout(updateTimeout);
    clearInterval(configInterval);
    if (treeGroupContainer) {
      treeGroupContainer.getChildMeshes().forEach(mesh => {
        if (mesh.geometry) mesh.geometry.dispose();
        if (mesh.material) {
          if (Array.isArray(mesh.material)) {
            mesh.material.forEach(mat => mat.dispose());
          } else {
            mesh.material.dispose();
          }
        }
        mesh.dispose();
      });
      treeGroupContainer.dispose();
    }
    if (engine) {
      engine.dispose();
    }
    const canvas = document.getElementById('babylon-canvas');
    if (canvas) canvas.remove();
    const root = document.getElementById('babylon-root');
    if (root) root.remove();
  };
  
  // Render loop - simple and stable
  engine.runRenderLoop(() => {
    // Only handle auto-rotation in render loop, not full updates
    if (window.config && window.config.autoRotate && treeRoot) {
      window.config.rotationY += window.config.rotationSpeed * 0.5;
      window.config.rotationZ += window.config.rotationSpeed * 0.2;
      if (window.config.rotationY > 180) window.config.rotationY -= 360;
      if (window.config.rotationZ > 180) window.config.rotationZ -= 360;
      
      // Apply rotations smoothly
      const rotXDeg = (window.babylonBaseline?.rotationX || 0) + window.config.rotationX;
      const rotYDeg = (window.babylonBaseline?.rotationY || 0) + window.config.rotationY;
      const rotZDeg = (window.babylonBaseline?.rotationZ || 0) + window.config.rotationZ;
      treeRoot.rotation = new BABYLON.Vector3(
        rotXDeg * Math.PI / 180,
        rotYDeg * Math.PI / 180,
        rotZDeg * Math.PI / 180
      );
    }
    scene.render();
  });
  
  console.log('Babylon.js tree sketch initialized (using proper Pythagoras geometry)');
}; 