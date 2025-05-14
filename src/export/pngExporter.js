/**
 * Attempts to find the currently active rendering canvas.
 * @param {string} renderEngine - The name of the current render engine.
 * @returns {HTMLCanvasElement|null} The active canvas element or null if not found.
 */
function getActiveCanvas(renderEngine) {
    let canvas = null;
    // console.log(`getActiveCanvas called for engine: ${renderEngine}`);
    switch (renderEngine) {
        case 'p5':
            // p5.js default canvas usually has id 'defaultCanvas0' or is accessible via a global p5 instance
            canvas = document.getElementById('defaultCanvas0');
            if (!canvas && window.p5Instance && typeof window.p5Instance.canvas !== 'undefined') {
                canvas = window.p5Instance.canvas;
            }
            // console.log('p5 canvas:', canvas);
            break;
        case 'q5':
             if (window.q5Instance && typeof window.q5Instance.canvas !== 'undefined') {
                canvas = window.q5Instance.canvas;
            }
            // console.log('q5 canvas:', canvas);
            break;
        case 'r3f':
            // React Three Fiber renders into a canvas. We might need a specific selector.
            // Common: it's the only canvas, or inside a specific container, or has a data attribute.
            // Prioritize more specific selectors if they exist.
            canvas = document.querySelector('canvas[data-engine="r3f"]'); // If we add a data-attribute
            if (!canvas) {
                 // Attempt to find canvas within a known R3F root or a general canvas
                const r3fRoot = document.getElementById('r3f-root'); // If R3F mounts into a div with this ID
                if (r3fRoot) {
                    canvas = r3fRoot.querySelector('canvas');
                }
            }
            if (!canvas && window.reactRoot && window.reactRoot._internalRoot && window.reactRoot._internalRoot.containerInfo) {
                canvas = window.reactRoot._internalRoot.containerInfo.querySelector('canvas');
            }
            // console.log('r3f canvas:', canvas);
            break;
        case 'threejs':
            // Vanilla Three.js might have a specific ID or be accessible via renderer.domElement
            canvas = document.getElementById('threejs-canvas'); // Example ID
            if (!canvas && window.threeJsRenderer && typeof window.threeJsRenderer.domElement !== 'undefined') {
                canvas = window.threeJsRenderer.domElement;
            }
            // console.log('threejs canvas:', canvas);
            break;
        case 'babylon':
            canvas = document.getElementById('babylon-canvas'); // As used in babylonSketch
             if (!canvas && window.babylonEngine && typeof window.babylonEngine.getRenderingCanvas === 'function') {
                canvas = window.babylonEngine.getRenderingCanvas();
            }
            // console.log('babylon canvas:', canvas);
            break;
        default:
            // console.log(`Unknown render engine for canvas detection: ${renderEngine}`);
            break;
    }

    // Fallback if no specific canvas was found for the engine
    if (!canvas) {
        // console.log('No specific canvas found, trying generic querySelector for a single canvas.');
        const canvases = document.querySelectorAll('canvas');
        if (canvases.length === 1) {
            // console.log('Found a single canvas on the page.');
            canvas = canvases[0];
        } else if (canvases.length > 1) {
            // console.warn('Multiple canvases found. PNG export might pick the wrong one without a more specific selector for engine:', renderEngine);
            // Attempt to find one that isn't part of the control panel or other UI elements
            for (let i = 0; i < canvases.length; i++) {
                if (!canvases[i].closest('#controlPanel')) { // Basic check
                    canvas = canvases[i];
                    // console.log('Selected a canvas not in control panel:', canvas);
                    break;
                }
            }
            if (!canvas) canvas = canvases[0]; // Default to first if still not found
        }
    }
    // console.log('Final selected canvas:', canvas);
    return canvas;
}

/**
 * Exports the currently rendered scene as a PNG image.
 * The PNG will have a transparent background if the source canvas supports it.
 * The image will be scaled to the target dimensions while maintaining aspect ratio and centered.
 *
 * @param {number} targetWidth The desired width of the exported PNG.
 * @param {number} targetHeight The desired height of the exported PNG.
 * @param {object} currentConfig The global configuration object.
 * @returns {Promise<void>} A promise that resolves when the download is initiated or rejects on error.
 */
async function exportSceneAsPNG(targetWidth, targetHeight, currentConfig) {
    const renderEngine = currentConfig.renderEngine;
    const sourceCanvas = getActiveCanvas(renderEngine);

    if (!sourceCanvas) {
        return Promise.reject(new Error(`Source canvas for engine '${renderEngine}' not found.`));
    }

    // Use clientWidth/Height for aspect ratio calculation as it reflects the displayed size
    const sourceDisplayWidth = sourceCanvas.clientWidth;
    const sourceDisplayHeight = sourceCanvas.clientHeight;

    if (sourceDisplayWidth === 0 || sourceDisplayHeight === 0) {
        return Promise.reject(new Error('Source canvas has zero display dimensions. Is it visible?'));
    }

    // Create a new canvas for the final output
    const exportCanvas = document.createElement('canvas');
    exportCanvas.width = targetWidth;
    exportCanvas.height = targetHeight;
    const ctx = exportCanvas.getContext('2d');

    // Calculate scaling and centering
    // The goal is to fit the content (with sourceDisplay aspect ratio) into the target dimensions
    const sourceAspect = sourceDisplayWidth / sourceDisplayHeight;
    const targetAspect = targetWidth / targetHeight;

    let drawWidth, drawHeight, drawX, drawY;

    if (targetAspect > sourceAspect) {
        // Target is wider than source content (letterbox): fit to height
        drawHeight = targetHeight;
        drawWidth = drawHeight * sourceAspect;
        drawX = (targetWidth - drawWidth) / 2;
        drawY = 0;
    } else {
        // Target is taller or same aspect as source content (pillarbox): fit to width
        drawWidth = targetWidth;
        drawHeight = drawWidth / sourceAspect;
        drawX = 0;
        drawY = (targetHeight - drawHeight) / 2;
    }
    
    // Ensure canvas context is clean (for transparency)
    ctx.clearRect(0, 0, targetWidth, targetHeight);

    // Draw the source canvas content to the export canvas
    // The source for drawImage should be the canvas element itself.
    // It will draw the current buffer of that canvas.
    // Transparency depends on how the sourceCanvas was rendered by its engine.
    try {
        // Draw from the sourceCanvas (its internal buffer) respecting its internal w/h for source crop,
        // then scale that into the drawWidth/drawHeight in the exportCanvas.
        ctx.drawImage(
            sourceCanvas,
            0, 0, sourceCanvas.width, sourceCanvas.height, // Source rect (full internal buffer of source)
            drawX, drawY, drawWidth, drawHeight            // Destination rect (scaled and centered in export canvas)
        );
    } catch (e) {
        console.error("Error during ctx.drawImage:", e);
        return Promise.reject(new Error('Failed to draw source canvas to export canvas. Content might be tainted (CORS) or invalid.'));
    }


    // Convert to Blob and trigger download
    return new Promise((resolve, reject) => {
        exportCanvas.toBlob(blob => {
            if (!blob) {
                reject(new Error('Canvas toBlob operation failed.'));
                return;
            }
            const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
            const filename = `boxcurve-tree-${targetWidth}x${targetHeight}-${timestamp}.png`;
            
            const link = document.createElement('a');
            link.href = URL.createObjectURL(blob);
            link.download = filename;
            
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            
            URL.revokeObjectURL(link.href); // Clean up
            resolve();
        }, 'image/png'); // Specify PNG format
    });
}

// Expose the function, e.g., on the window object if not using ES6 modules for this part
if (typeof window !== 'undefined') {
    window.pngExporter = {
        exportSceneAsPNG,
        // Potentially add getActiveCanvas if it needs to be called from elsewhere for debugging
    };
} 