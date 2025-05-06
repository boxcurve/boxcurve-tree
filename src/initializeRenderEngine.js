// src/initializeRenderEngine.js
function cleanupCanvas() {
  // Remove any existing canvas
  const canvases = document.querySelectorAll('canvas');
  canvases.forEach(canvas => canvas.remove());
  console.log('Cleaned up existing canvases');
}

// Clean up before initializing
cleanupCanvas();

// Initialize the selected engine based on window.config
// This script assumes window.config and window.config.renderEngine are set by src/config/config.js
if (window.config && window.config.renderEngine) {
  const engine = window.config.renderEngine;
  console.log(`Attempting to initialize render engine: ${engine}`);

  let sketchPath = '';
  let engineName = '';

  switch (engine) {
    case 'babylon':
      sketchPath = './src/sketch/babylonSketch.js';
      engineName = 'Babylon.js';
      break;
    case '3js':
      sketchPath = './src/sketch/threeJsSketch.js'; // Assuming this will be the path
      engineName = 'Three.js';
      break;
    case 'r3f':
      sketchPath = './src/sketch/r3fSketch.js'; // Assuming this will be the path
      engineName = 'React Three Fiber';
      break;
    // p5 and q5 cases are intentionally omitted as they are being removed.
    default:
      console.warn(`Render engine "${engine}" is selected, but it's not one of the configured engines (babylon, 3js, r3f).`);
      document.body.innerHTML += `<div style="color:orange;background:black;padding:20px;position:fixed;top:0;left:0;right:0;z-index:9999">Selected render engine "${engine}" is not supported or no initialization logic present.</div>`;
      break;
  }

  if (sketchPath) {
    import(sketchPath)
      .then(module => {
        console.log(`${engineName} sketch module (${sketchPath}) loaded`);
        if (module.initializeSketch) {
          module.initializeSketch();
        } else {
          console.error(`initializeSketch function not found in ${sketchPath}`);
          document.body.innerHTML += `<div style="color:red;background:black;padding:20px;position:fixed;top:0;left:0;right:0;z-index:9999">Failed to initialize ${engineName}: initializeSketch not found in module.</div>`;
        }
      })
      .catch(err => {
        console.error(`Error loading or initializing ${engineName} sketch (${sketchPath}):`, err);
        document.body.innerHTML += `<div style="color:red;background:black;padding:20px;position:fixed;top:0;left:0;right:0;z-index:9999">Failed to load or initialize ${engineName} sketch module: ${err.message}</div>`;
      });
  }
} else {
  console.error('window.config or window.config.renderEngine is not defined. Cannot initialize renderer.');
  document.body.innerHTML += '<div style="color:red;background:black;padding:20px;position:fixed;top:0;left:0;right:0;z-index:9999">Render engine configuration not found. Please ensure config.js is loaded and sets window.config.renderEngine.</div>';
} 