// 3D Vector/Matrix Math Utilities (at top of file, outside class)
function vec3(x, y, z) { return [x, y, z]; }
function add3(a, b) { return [a[0]+b[0], a[1]+b[1], a[2]+b[2]]; }
function sub3(a, b) { return [a[0]-b[0], a[1]-b[1], a[2]-b[2]]; }
function scale3(a, s) { return [a[0]*s, a[1]*s, a[2]*s]; }
function dot3(a, b) { return a[0]*b[0]+a[1]*b[1]+a[2]*b[2]; }
function cross3(a, b) { return [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]]; }
function length3(a) { return Math.sqrt(dot3(a,a)); }
function normalize3(a) { let l=length3(a); return l===0?a:scale3(a,1/l); }
function rotateX(v, angle) { let c = Math.cos(angle), s = Math.sin(angle); return [v[0], v[1]*c-v[2]*s, v[1]*s+v[2]*c]; }
function rotateY(v, angle) { let c = Math.cos(angle), s = Math.sin(angle); return [v[0]*c+v[2]*s, v[1], -v[0]*s+v[2]*c]; }
function rotateZ(v, angle) { let c = Math.cos(angle), s = Math.sin(angle); return [v[0]*c-v[1]*s, v[0]*s+v[1]*c, v[2]]; }
function project3Dto2D(v, width, height, fov=60, cameraZ=null) {
  // Match p5.js WEBGL default cameraZ
  let fovRad = fov * Math.PI / 180;
  if (cameraZ === null) cameraZ = (height/2) / Math.tan(fovRad/2);
  let scale = (height/2) / Math.tan(fovRad/2);
  let z = v[2] + cameraZ;
  if (z === 0) z = 0.0001;
  return [ width/2 + v[0]*scale/z, height/2 - v[1]*scale/z ];
}

import { rgbToHex } from '../utils/helpers.js';

// SVG Export Module
class SVGExporter {
  constructor() {
    console.log('SVG Exporter initialized');
    this.setupExportButton();
  }

  setupExportButton() {
    const exportButton = document.getElementById('exportSVG');
    const exportStatus = document.getElementById('exportStatus');
    const exportQuality = document.getElementById('exportQuality');
    const exportFormat = document.getElementById('exportFormat');

    console.log('Export button:', exportButton);
    console.log('Export status:', exportStatus);
    console.log('Export quality:', exportQuality);
    console.log('Export format:', exportFormat);

    if (exportButton) {
      exportButton.addEventListener('click', async () => {
        if (!window.config) {
          console.error('Config not found');
          if (exportStatus) exportStatus.textContent = 'Error: Configuration not found';
          return;
        }

        const quality = exportQuality ? exportQuality.value : 'standard';
        const format = exportFormat ? exportFormat.value : 'svg';
        
        if (exportStatus) exportStatus.textContent = `Initializing export: ${format.toUpperCase()}...`;
        console.log(`Exporting as ${format.toUpperCase()} with quality: ${quality}`);

        try {
          if (format === 'svg') {
            await this.exportTreeAsSVG(quality);
            if (exportStatus) {
              exportStatus.textContent = 'SVG exported successfully!';
            }
          } else if (format === 'png') {
            await this.exportTreeAsPNG(quality);
          }
        } catch (error) {
          console.error(`Error exporting ${format.toUpperCase()}:`, error);
          if (exportStatus) {
            exportStatus.textContent = `Error exporting ${format.toUpperCase()}: ${error.message}`;
          }
        } finally {
          if (format === 'svg') {
             setTimeout(() => {
                if (exportStatus && (exportStatus.textContent.includes('SVG exported successfully!') || exportStatus.textContent.includes('Error exporting SVG'))) {
                    exportStatus.textContent = '';
                }
            }, 3000);
          }
        }
      });
      console.log('Export button event listener added/updated.');
    } else {
      console.error('Export button not found in DOM');
    }
  }

  // Map quality string to width/height
  getResolution(quality) {
    switch (quality) {
      // Favicon & Browser Icons
      case 'favicon-16': return { width: 16, height: 16 };
      case 'favicon-32': return { width: 32, height: 32 };
      case 'favicon-48': return { width: 48, height: 48 };
      // UI Icons & Interface Elements
      case 'ui-16': return { width: 16, height: 16 };
      case 'ui-24': return { width: 24, height: 24 };
      case 'ui-32': return { width: 32, height: 32 };
      case 'ui-48': return { width: 48, height: 48 };
      case 'ui-64': return { width: 64, height: 64 };
      // Responsive Assets (Retina & Hi-DPI)
      case 'retina-1x': return { width: 100, height: 100 };
      case 'retina-2x': return { width: 200, height: 200 };
      case 'retina-3x': return { width: 300, height: 300 };
      // Hero/Banner & Full-Bleed Headers
      case 'hero-1920x1080': return { width: 1920, height: 1080 };
      case 'hero-1600x600': return { width: 1600, height: 600 };
      case 'hero-2048x512': return { width: 2048, height: 512 };
      case 'hero-2560x1440': return { width: 2560, height: 1440 };
      // Web Thumbnails & Previews
      case 'thumb-150': return { width: 150, height: 150 };
      case 'thumb-300x200': return { width: 300, height: 200 };
      case 'thumb-320x180': return { width: 320, height: 180 };
      case 'thumb-400x225': return { width: 400, height: 225 };
      // Social-Media & Open-Graph
      case 'og-1200x630': return { width: 1200, height: 630 };
      case 'og-1024x512': return { width: 1024, height: 512 };
      case 'og-1080x1080': return { width: 1080, height: 1080 };
      case 'og-1080x1350': return { width: 1080, height: 1350 };
      case 'og-1080x566': return { width: 1080, height: 566 };
      case 'og-1128x191': return { width: 1128, height: 191 };
      case 'og-820x312': return { width: 820, height: 312 };
      case 'og-1500x500': return { width: 1500, height: 500 };
      // Digital Advertising Banners
      case 'ad-300x250': return { width: 300, height: 250 };
      case 'ad-728x90': return { width: 728, height: 90 };
      case 'ad-970x250': return { width: 970, height: 250 };
      case 'ad-160x600': return { width: 160, height: 600 };
      case 'ad-320x50': return { width: 320, height: 50 };
      case 'ad-300x50': return { width: 300, height: 50 };
      // Video Production Stills & Thumbnails
      case 'video-1280x720': return { width: 1280, height: 720 };
      case 'video-1920x1080': return { width: 1920, height: 1080 };
      case 'video-3840x2160': return { width: 3840, height: 2160 };
      // Presentation & Slide Decks
      case 'slide-1920x1080': return { width: 1920, height: 1080 };
      case 'slide-1280x720': return { width: 1280, height: 720 };
      case 'slide-1024x768': return { width: 1024, height: 768 };
      // Print & Storyboard Panels (300 DPI)
      case 'print-8.5x11': return { width: 2550, height: 3300 };
      case 'print-11x17': return { width: 3300, height: 5100 };
      case 'print-24x36': return { width: 7200, height: 10800 };
      // 3D & VR Panoramas
      case 'vr-4096x2048': return { width: 4096, height: 2048 };
      case 'vr-8192x4096': return { width: 8192, height: 4096 };
      // Animation & Motion-Graphics Overlays
      case 'overlay-1920x1080': return { width: 1920, height: 1080 };
      case 'overlay-3840x2160': return { width: 3840, height: 2160 };
      // Legacy/General
      case 'icon': return { width: 256, height: 256 };
      case '720p': return { width: 1280, height: 720 };
      case '1080p': return { width: 1920, height: 1080 };
      case '2k': return { width: 2560, height: 1440 };
      case '4k': return { width: 3840, height: 2160 };
      case '8k': return { width: 7680, height: 4320 };
      case 'high': return { width: window.innerWidth * 2, height: window.innerHeight * 2 };
      case 'standard':
      default:
        return { width: window.innerWidth, height: window.innerHeight };
    }
  }

  // Helper to calculate the largest centered square/rect for the tree
  getCenteredTreeParams(width, height) {
    // Use a margin (e.g. 10%) to avoid touching the edges
    const margin = 0.1;
    const availableWidth = width * (1 - margin * 2);
    const availableHeight = height * (1 - margin * 2);
    // Use the smaller dimension for a square tree, or fit to available area
    const size = Math.min(availableWidth, availableHeight);
    const offsetX = width / 2;
    const offsetY = height / 2;
    return { size, offsetX, offsetY };
  }

  async exportTreeAsSVG(quality = 'standard') {
    const { width, height } = this.getResolution(quality);
    const { size, offsetX, offsetY } = this.getCenteredTreeParams(width, height);
    console.log('Starting SVG export with quality:', quality);
    try {
      const scale = quality === 'high' ? 2 : 1;
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('width', width);
      svg.setAttribute('height', height);
      svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
      svg.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
      
      // Add metadata
      const metadata = document.createElementNS('http://www.w3.org/2000/svg', 'metadata');
      metadata.textContent = JSON.stringify({
        title: 'Boxcurve Tree',
        creator: 'Boxcurve Tree Generator',
        date: new Date().toISOString(),
        config: window.config
      });
      svg.appendChild(metadata);
      console.log('Metadata added');
      
      // Create definitions for gradients
      const defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
      
      // Add base gradient
      const gradient = document.createElementNS('http://www.w3.org/2000/svg', 'linearGradient');
      gradient.id = 'treeGradient';
      gradient.setAttribute('gradientTransform', 'rotate(90)');
      
      const stops = [
        { offset: '0%', color: rgbToHex(window.config.baseColor) },
        { offset: '100%', color: rgbToHex(window.config.brandColor) }
      ];
      
      stops.forEach(stop => {
        const stopElement = document.createElementNS('http://www.w3.org/2000/svg', 'stop');
        stopElement.setAttribute('offset', stop.offset);
        stopElement.setAttribute('stop-color', stop.color);
        gradient.appendChild(stopElement);
      });
      
      defs.appendChild(gradient);
      svg.appendChild(defs);
      console.log('Gradient definitions added');
      
      // --- 3D transform parameters from config ---
      const xPos = 0; // Centered
      const yPos = 0; // Centered
      const zPos = window.config.zPosition || 0;
      const zoomFactor = window.config.zoomFactor || 1.0;
      const rotX = (window.config.rotationX || 0) * Math.PI/180;
      const rotY = (window.config.rotationY || 0) * Math.PI/180;
      const rotZ = (window.config.rotationZ || 0) * Math.PI/180;
      // --- Tree root points (in 3D) ---
      const p1 = vec3(-size/2, -size/2, 0);
      const p2 = vec3(size/2, -size/2, 0);
      // --- SVG group for tree ---
      const treeGroup = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      // --- Recursive tree drawing ---
      const currentDepth = window.currentDepth || (window.config && window.config.currentDepth) 
        || (window.config && window.config.startDepth) || 3;
      this.generateTree3DRecursiveSVG(treeGroup, [p1, p2], 0, currentDepth, width, height, offsetX, offsetY, zPos, rotX, rotY, rotZ, zoomFactor);
      svg.appendChild(treeGroup);
      
      // Convert SVG to string
      const serializer = new XMLSerializer();
      const svgString = serializer.serializeToString(svg);
      console.log('SVG serialized, length:', svgString.length);
      
      // Create blob and download
      const blob = new Blob([svgString], { type: 'image/svg+xml' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'boxcurve-tree.svg';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      console.log('SVG download initiated');
    } catch (error) {
      console.error('Error in SVG export:', error);
      throw new Error(`SVG export failed: ${error.message}`);
    }
  }

  async exportTreeAsPNG(quality = 'standard') {
    const { width: exportWidth, height: exportHeight } = this.getResolution(quality);
    const exportStatus = document.getElementById('exportStatus');

    try {
      if (!exportStatus) {
        console.warn('exportStatus element not found in DOM for PNG export status updates.');
      }
      
      const setStatus = (msg) => {
        console.log(msg);
        if (exportStatus) exportStatus.textContent = msg;
      };

      setStatus('Initializing PNG export...');

      let sourceCanvas = null;
      const activeEngine = window.config.renderEngine;
      setStatus(`Engine: ${activeEngine}. Preparing capture...`);

      let captureFunction;
      if (window.sketchInstances && window.sketchInstances[activeEngine] && typeof window.sketchInstances[activeEngine].captureFrame === 'function') {
        captureFunction = window.sketchInstances[activeEngine].captureFrame;
      } else {
        // Fallback for engines not yet providing sketchInstances, or for testing
        // This part will be removed once all sketches implement captureFrame
        console.warn(`Capture function for engine '${activeEngine}' not found via window.sketchInstances. Attempting direct window call if available.`);
        if (activeEngine === 'p5' && typeof window.captureP5Frame === 'function') captureFunction = window.captureP5Frame;
        else if (activeEngine === 'r3f' && typeof window.captureR3FFrame === 'function') captureFunction = window.captureR3FFrame;
        else if (activeEngine === 'three' && typeof window.captureThreeFrame === 'function') captureFunction = window.captureThreeFrame;
        else if (activeEngine === 'babylon' && typeof window.captureBabylonFrame === 'function') captureFunction = window.captureBabylonFrame;
        else if (activeEngine === 'q5' && typeof window.captureQ5Frame === 'function') captureFunction = window.captureQ5Frame;
        
        if (!captureFunction) {
            throw new Error(`No capture function available for engine '${activeEngine}'. Implement window.sketchInstances.${activeEngine}.captureFrame OR window.capture[EngineName]Frame.`);
        }
      }
      
      setStatus(`Capturing ${exportWidth}x${exportHeight} frame from ${activeEngine}...`);
      
      // Pass a deep copy of config to prevent accidental modification by sketches
      const configCopy = JSON.parse(JSON.stringify(window.config));
      
      sourceCanvas = await captureFunction(exportWidth, exportHeight, configCopy, { transparent: true });

      if (!(sourceCanvas instanceof HTMLCanvasElement)) {
        throw new Error('Capture function did not return a valid HTMLCanvasElement.');
      }
      setStatus('Frame captured. Generating PNG...');

      return new Promise((resolve, reject) => {
        sourceCanvas.toBlob(blob => {
          if (!blob) {
            reject(new Error('Canvas toBlob returned null. This can happen if the canvas is empty, tainted, or too large.'));
            return;
          }
          const filename = `boxcurve-tree-${activeEngine}-${quality}-${exportWidth}x${exportHeight}.png`;
          const link = document.createElement('a');
          link.href = URL.createObjectURL(blob);
          link.download = filename;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          URL.revokeObjectURL(link.href);
          
          setStatus('PNG exported successfully!');
          setTimeout(() => { if (exportStatus && exportStatus.textContent.includes('PNG exported successfully!')) exportStatus.textContent = ''; }, 3000);
          resolve();
        }, 'image/png');
      }).catch(err => {
          console.error('Error during PNG blob creation or download:', err);
          setStatus(`Error: ${err.message}`);
          throw err;
      });

    } catch (error) {
      console.error('Error in exportTreeAsPNG:', error);
      if (exportStatus) {
        exportStatus.textContent = `PNG Export Error: ${error.message || 'Unknown error'}`;
      }
      throw error; 
    }
  }

  // Helper to generate SVG string at a given resolution and centering
  async generateSVGString(width, height, size = null, offsetX = null, offsetY = null) {
    // ... existing code ...
    // --- BEGIN COPY from exportTreeAsSVG ---
    if (!size || !offsetX || !offsetY) {
      const params = this.getCenteredTreeParams(width, height);
      size = params.size;
      offsetX = params.offsetX;
      offsetY = params.offsetY;
    }
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('width', width);
    svg.setAttribute('height', height);
    svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
    svg.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    // Add metadata
    const metadata = document.createElementNS('http://www.w3.org/2000/svg', 'metadata');
    metadata.textContent = JSON.stringify({
      title: 'Boxcurve Tree',
      creator: 'Boxcurve Tree Generator',
      date: new Date().toISOString(),
      config: window.config
    });
    svg.appendChild(metadata);
    // Create definitions for gradients
    const defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
    const gradient = document.createElementNS('http://www.w3.org/2000/svg', 'linearGradient');
    gradient.id = 'treeGradient';
    gradient.setAttribute('gradientTransform', 'rotate(90)');
    const stops = [
      { offset: '0%', color: rgbToHex(window.config.baseColor) },
      { offset: '100%', color: rgbToHex(window.config.brandColor) }
    ];
    stops.forEach(stop => {
      const stopElement = document.createElementNS('http://www.w3.org/2000/svg', 'stop');
      stopElement.setAttribute('offset', stop.offset);
      stopElement.setAttribute('stop-color', stop.color);
      gradient.appendChild(stopElement);
    });
    defs.appendChild(gradient);
    svg.appendChild(defs);
    // --- 3D transform parameters from config ---
    // Center the tree in the export
    const xPos = 0; // Centered
    const yPos = 0; // Centered
    const zPos = window.config.zPosition || 0;
    const zoomFactor = window.config.zoomFactor || 1.0;
    const rotX = (window.config.rotationX || 0) * Math.PI/180;
    const rotY = (window.config.rotationY || 0) * Math.PI/180;
    const rotZ = (window.config.rotationZ || 0) * Math.PI/180;
    // --- Tree root points (in 3D) ---
    const p1 = vec3(-size/2, -size/2, 0);
    const p2 = vec3(size/2, -size/2, 0);
    // --- SVG group for tree ---
    const treeGroup = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    // --- Recursive tree drawing ---
    const currentDepth = window.currentDepth || (window.config && window.config.currentDepth) 
      || (window.config && window.config.startDepth) || 3;
    this.generateTree3DRecursiveSVG(treeGroup, [p1, p2], 0, currentDepth, width, height, offsetX, offsetY, zPos, rotX, rotY, rotZ, zoomFactor);
    svg.appendChild(treeGroup);
    // Convert SVG to string
    const serializer = new XMLSerializer();
    return serializer.serializeToString(svg);
    // --- END COPY ---
  }

  // Helper function to map values (like p5's map function)
  mapValue(value, start1, stop1, start2, stop2) {
    return start2 + (stop2 - start2) * ((value - start1) / (stop1 - start1));
  }

  // --- Recursive 3D tree drawing for SVG ---
  generateTree3DRecursiveSVG(parentGroup, coordSet, depth, maxDepth, width, height, xPos, yPos, zPos, rotX, rotY, rotZ, zoomFactor) {
    if (depth >= maxDepth) return;
    const p1 = coordSet[0];
    const p2 = coordSet[1];
    // Calculate the direction and perpendicular vectors in 3D
    const dir = normalize3(sub3(p2, p1));
    const size = length3(sub3(p2, p1));
    // Perpendicular in XY plane (for 2D, but for 3D, use Z axis as up)
    const up = [0, 0, 1];
    let perp = cross3(dir, up);
    if (length3(perp) === 0) perp = [1, 0, 0]; // fallback if dir is Z axis
    perp = normalize3(perp);
    // Four corners of the square in 3D
    const p3 = add3(p2, scale3(perp, size));
    const p4 = add3(p1, scale3(perp, size));
    // Transform all points
    const points3D = [p1, p2, p3, p4].map(pt => {
      let v = pt;
      v = add3(v, [xPos, yPos, zPos]);
      v = scale3(v, zoomFactor);
      v = rotateX(v, rotX);
      v = rotateY(v, rotY);
      v = rotateZ(v, rotZ);
      return v;
    });
    // Project to 2D
    const points2D = points3D.map(pt => project3Dto2D(pt, width, height));
    // Draw SVG path for the square
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', `M ${points2D[0][0]},${points2D[0][1]} L ${points2D[1][0]},${points2D[1][1]} L ${points2D[2][0]},${points2D[2][1]} L ${points2D[3][0]},${points2D[3][1]} Z`);
    const style = this.getStyleSVG(depth, 0);
    this.applyStyles(path, style, 1.0);
    parentGroup.appendChild(path);
    // (Optional) Debug: draw circles at corners
    /*
    for (const pt of points2D) {
      const circ = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      circ.setAttribute('cx', pt[0]);
      circ.setAttribute('cy', pt[1]);
      circ.setAttribute('r', 2);
      circ.setAttribute('fill', '#00f');
      parentGroup.appendChild(circ);
    }
    */
    // Recursively draw branches
    const nextSize = size * window.config.scaleFactor;
    // Calculate next branch bases in 3D
    const triangleCoordSets = this.calculateTrianglePoints3D(p3, p4, depth, window.config.branchAngle, false, nextSize);
    for (let nextCoordSet of triangleCoordSets) {
      // nextCoordSet: [newP1, newP2] in 3D, must be spaced by nextSize along the new direction
      const newDir = normalize3(sub3(nextCoordSet[1], nextCoordSet[0]));
      const newPerp = normalize3(cross3(newDir, up));
      const newP1 = nextCoordSet[0];
      const newP2 = nextCoordSet[1];
      // The new square will be constructed from newP1, newP2, and their perp
      this.generateTree3DRecursiveSVG(parentGroup, [newP1, newP2], depth + 1, maxDepth, width, height, xPos, yPos, zPos, rotX, rotY, rotZ, zoomFactor);
    }
  }

  calculateTrianglePoints3D(p1, p2, depth, angle, mirror, nextSize) {
    let angle1 = Math.PI * ((90 - angle) / 180);
    let angle2 = Math.PI * (angle / 180);
    if (mirror) [angle1, angle2] = [angle2, angle1];
    const angle3 = Math.PI - angle1 - angle2;
    const p1_to_p2 = sub3(p2, p1);
    const length_p1_to_p2 = length3(p1_to_p2);
    const length_p1_to_p3 = length_p1_to_p2 * Math.sin(angle2) / Math.sin(angle3);
    const perp = normalize3([-p1_to_p2[1], p1_to_p2[0], 0]);
    const p3 = add3(p1, add3(scale3(normalize3(p1_to_p2), Math.cos(angle1)*length_p1_to_p3), scale3(perp, Math.sin(angle1)*length_p1_to_p3)));
    return [ [p3, p1], [p2, p3] ];
  }

  // Helper function to apply styles consistently
  applyStyles(element, style, shadeFactor) {
    // Apply fill
    if (style.fill) {
      // Apply shade factor to the color
      const shadedColor = [
        Math.round(style.fill[0] * shadeFactor),
        Math.round(style.fill[1] * shadeFactor),
        Math.round(style.fill[2] * shadeFactor)
      ];
      element.setAttribute('fill', rgbToHex(shadedColor));
    } else {
      element.setAttribute('fill', 'none');
    }
    
    // Apply stroke
    if (style.outline) {
      if (style.outline.length > 3) {
        // Handle opacity
        const strokeColor = rgbToHex([style.outline[0], style.outline[1], style.outline[2]]);
        element.setAttribute('stroke', strokeColor);
        element.setAttribute('stroke-opacity', style.outline[3] / 255);
      } else {
        element.setAttribute('stroke', rgbToHex(style.outline));
      }
      element.setAttribute('stroke-width', window.config.strokeWeight);
    } else {
      element.setAttribute('stroke', 'none');
    }
  }

  // Get style based on depth and settings (mimics p5Sketch's getStyle)
  getStyleSVG(depth, scrollProgress) {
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
        // Side walls only - use fill color but no outline for faces
        fillColor = (depth === 0) ? window.config.baseColor : window.config.brandColor;
        outlineColor = window.config.brandColor; // Still need outline for the edges
        break;
        
      case 'gradient':
      default:
        // Gradient fill based on depth
        if (window.config.intermediateColors && window.config.intermediateColors.length > 0) {
          const colorIndex = this.constrain(
            this.mapValue(depth, 0, window.config.maxDepth, 0, window.config.intermediateColors.length - 1), 
            0, 
            window.config.intermediateColors.length - 1
          );
          const lowerIndex = Math.floor(colorIndex);
          const upperIndex = Math.ceil(colorIndex);
          const blendFactor = colorIndex - lowerIndex;
          
          if (lowerIndex === upperIndex) {
            fillColor = window.config.intermediateColors[lowerIndex];
          } else {
            // Blend between colors
            fillColor = [
              this.lerp(window.config.intermediateColors[lowerIndex][0], window.config.intermediateColors[upperIndex][0], blendFactor),
              this.lerp(window.config.intermediateColors[lowerIndex][1], window.config.intermediateColors[upperIndex][1], blendFactor),
              this.lerp(window.config.intermediateColors[lowerIndex][2], window.config.intermediateColors[upperIndex][2], blendFactor)
            ];
          }
        } else {
          // Fallback if intermediate colors aren't available
          fillColor = window.config.brandColor;
        }
        
        // Progressively remove outline as we scroll
        const outlineOpacity = this.mapValue(scrollProgress, 0.3, 0.7, 255, 0);
        outlineColor = (outlineOpacity > 0) ? [...window.config.brandColor, outlineOpacity] : null;
        break;
    }
    
    return {
      fill: fillColor,
      outline: outlineColor,
      fillType: window.config.fillType
    };
  }

  // Helper math functions
  constrain(value, min, max) {
    return Math.min(Math.max(value, min), max);
  }
  
  lerp(start, end, amt) {
    return start + (end - start) * amt;
  }

  calculateTrianglePoints(p1, p2, depth, angle, mirror) {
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

  // Keep original methods for backward compatibility
  calculateSquarePoints(x, y, size) {
    const halfSize = size / 2;
    return [
      { x: x - halfSize, y: y - halfSize }, // top-left
      { x: x + halfSize, y: y - halfSize }, // top-right
      { x: x + halfSize, y: y + halfSize }, // bottom-right
      { x: x - halfSize, y: y + halfSize }  // bottom-left
    ];
  }
  
  calculateBranchPoints(points, angle) {
    const branches = [];
    const angleRad = (angle * Math.PI) / 180;
    
    // Calculate branch points and angles
    const p1 = points[0];
    const p2 = points[1];
    const dx = p2.x - p1.x;
    const dy = p2.y - p1.y;
    const length = Math.sqrt(dx * dx + dy * dy);
    
    // Left branch
    branches.push({
      x: p1.x + length * Math.cos(angleRad),
      y: p1.y + length * Math.sin(angleRad),
      angle: angle
    });
    
    // Right branch
    branches.push({
      x: p2.x + length * Math.cos(-angleRad),
      y: p2.y + length * Math.sin(-angleRad),
      angle: -angle
    });
    
    return branches;
  }
  
  pointsToPath(points) {
    return `M ${points[0].x} ${points[0].y} ` +
           `L ${points[1].x} ${points[1].y} ` +
           `L ${points[2].x} ${points[2].y} ` +
           `L ${points[3].x} ${points[3].y} Z`;
  }
  
  generateTreeSVG(x, y, size, depth = 0) {
    const group = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    
    if (depth >= window.config.maxDepth) return group;
    
    // Calculate points for the current square
    const points = this.calculateSquarePoints(x, y, size);
    
    // Create and style the square
    const square = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    square.setAttribute('d', this.pointsToPath(points));
    
    // Apply styles based on config
    if (window.config.fillType === 'gradient') {
      square.setAttribute('fill', 'url(#treeGradient)');
    } else if (window.config.fillType === 'solid') {
      square.setAttribute('fill', rgbToHex(depth === 0 ? window.config.baseColor : window.config.brandColor));
    } else {
      square.setAttribute('fill', 'none');
    }
    
    if (window.config.fillType === 'outline' || window.config.strokeWeight > 0) {
      square.setAttribute('stroke', rgbToHex(window.config.brandColor));
      square.setAttribute('stroke-width', window.config.strokeWeight);
    }
    
    group.appendChild(square);
    
    // Calculate and generate branches
    const nextSize = size * window.config.scaleFactor;
    const angle = window.config.branchAngle;
    const branchPoints = this.calculateBranchPoints(points, angle);
    
    branchPoints.forEach(branch => {
      const branchGroup = this.generateTreeSVG(
        branch.x,
        branch.y,
        nextSize,
        depth + 1
      );
      
      // Apply rotation to branch
      branchGroup.setAttribute(
        'transform',
        `rotate(${branch.angle} ${branch.x} ${branch.y})`
      );
      
      group.appendChild(branchGroup);
    });
    
    return group;
  }
}

// Create and export a singleton instance
window.svgExporter = new SVGExporter(); 