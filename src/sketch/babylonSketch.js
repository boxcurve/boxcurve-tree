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

function rgbToBabylonColor(rgb) {
  if (Array.isArray(rgb)) {
    return new BABYLON.Color3(rgb[0] / 255, rgb[1] / 255, rgb[2] / 255);
  }
  return BABYLON.Color3.White();
}

function drawBoxcurveTree(scene, config, scrollProgress, depth, size, position) {
  if (depth >= config.maxDepth) return;
  const [x, y, z] = position;
  const style = getStyle(depth, scrollProgress, config);
  let shadeFactor = 1.0;
  if (config.enableLighting) {
    const lightX = (config.lightAngleX * Math.PI) / 180;
    const lightY = (config.lightAngleY * Math.PI) / 180;
    const lightDirZ = Math.cos(lightY) * Math.cos(lightX);
    const lightIntensityFactor = config.lightIntensity / 100;
    shadeFactor = 0.3 + 0.7 * Math.max(0, lightDirZ) * lightIntensityFactor;
  }
  let color = style.fill ? style.fill.map((c) => Math.round(c * shadeFactor)) : [255,255,255];
  // Create the square as a thin box (plane)
  const box = BABYLON.MeshBuilder.CreateBox('box'+Math.random(), { size: size, height: 0.1 }, scene);
  box.position = new BABYLON.Vector3(x, y, z);
  // Material
  const mat = new BABYLON.StandardMaterial('mat'+Math.random(), scene);
  mat.diffuseColor = rgbToBabylonColor(color);
  mat.specularColor = BABYLON.Color3.Black();
  box.material = mat;
  // Recursion for branches
  const half = size / 2;
  const nextSize = size * config.scaleFactor;
  const angle = config.branchAngle;
  const angleRad = (angle * Math.PI) / 180;
  const p1 = [x - half, y - half, z];
  const p2 = [x + half, y - half, z];
  const dx = p2[0] - p1[0];
  const dy = p2[1] - p1[1];
  const length = Math.sqrt(dx * dx + dy * dy);
  const leftBranch = [
    p1[0] + length * Math.cos(angleRad),
    p1[1] + length * Math.sin(angleRad),
    z
  ];
  const rightBranch = [
    p2[0] + length * Math.cos(-angleRad),
    p2[1] + length * Math.sin(-angleRad),
    z
  ];
  drawBoxcurveTree(scene, config, scrollProgress, depth + 1, nextSize, leftBranch);
  drawBoxcurveTree(scene, config, scrollProgress, depth + 1, nextSize, rightBranch);
}

window.initializeBabylonSketch = function() {
  // Remove any existing canvas
  const canvases = document.querySelectorAll('canvas');
  canvases.forEach(canvas => canvas.remove());
  // Remove any previous Babylon root
  const oldRoot = document.getElementById('babylon-root');
  if (oldRoot) oldRoot.remove();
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
  // Camera
  const camera = new BABYLON.ArcRotateCamera('camera', Math.PI / 2, Math.PI / 2.5, 800, new BABYLON.Vector3(0, 0, 0), scene);
  camera.attachControl(canvas, false);
  camera.inputs.clear(); // Disable user controls
  // Lighting
  new BABYLON.HemisphericLight('hemi', new BABYLON.Vector3(0, 1, 0), scene);
  new BABYLON.DirectionalLight('dir', new BABYLON.Vector3(1, 1, 2), scene);
  // Render loop
  let config = window.config;
  let scrollProgress = 0;
  function updateScene() {
    // Remove all meshes except camera and lights
    scene.meshes.slice().forEach(mesh => { if (!mesh.isCamera && !mesh.isLight) mesh.dispose(); });
    config = { ...window.config };
    const maxScroll = document.body.scrollHeight - window.innerHeight;
    const currentScroll = window.scrollY;
    scrollProgress = constrain(currentScroll / maxScroll, 0, 1);
    // Camera position and zoom
    const xPos = map(config.xPosition, 0, 100, -window.innerWidth / 2, window.innerWidth / 2);
    const yPos = map(config.yPosition, 0, 100, -window.innerHeight / 2, window.innerHeight / 2);
    const zPos = config.zPosition || 0;
    const zoomFactor = map(scrollProgress, 0, 1, 1.0, config.maxZoom);
    camera.setTarget(new BABYLON.Vector3(xPos, yPos, zPos));
    camera.radius = 800 / zoomFactor;
    // Calculate normalized scroll progress for growth
    const normalizedScrollProgress = constrain(
      map(scrollProgress * 100, config.growthStart, config.growthEnd, 0, 1),
      0,
      1
    );
    const currentDepth = Math.floor(map(normalizedScrollProgress, 0, 1, config.startDepth, config.maxDepth));
    // Draw the tree
    drawBoxcurveTree(scene, config, scrollProgress, 0, config.startingSize, [0, 0, 0]);
  }
  // Initial draw
  updateScene();
  // Listen for scroll and resize
  window.addEventListener('scroll', updateScene);
  window.addEventListener('resize', () => {
    engine.resize();
    updateScene();
  });
  // Poll for config changes
  setInterval(updateScene, 100);
  // Render loop
  engine.runRenderLoop(() => {
    scene.render();
  });
  console.log('Babylon.js tree sketch initialized');
}; 