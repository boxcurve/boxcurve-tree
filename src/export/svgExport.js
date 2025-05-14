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
function project3Dto2D(v, width, height, fov=45, cameraZ=null) {
  // Match p5.js WEBGL default cameraZ
  let fovRad = fov * Math.PI / 180;
  if (cameraZ === null) cameraZ = (height/2) / Math.tan(fovRad/2);
  let scaleFactor = (height/2) / Math.tan(fovRad/2);
  // Ensure positive effective Z (camera is looking along -Z)
  let effectiveZ = v[2] + cameraZ;
  if (Math.abs(effectiveZ) < 0.0001) effectiveZ = 0.0001;
  // Standard perspective projection formula
  return [ width/2 + v[0]*scaleFactor/effectiveZ, height/2 - v[1]*scaleFactor/effectiveZ ];
}

import { rgbToHex } from '../utils/helpers.js'; // Corrected path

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
        console.log('Export button clicked');
        if (!window.config) {
          console.error('Config not found');
          if (exportStatus) exportStatus.textContent = 'Error: Configuration not found';
          return;
        }

        const qualityValue = exportQuality ? exportQuality.value : 'standard';
        const formatValue = exportFormat ? exportFormat.value : 'svg';
        const { width: exportWidth, height: exportHeight } = this.getResolution(qualityValue);

        console.log(`Export format: ${formatValue}, Quality: ${qualityValue} (${exportWidth}x${exportHeight})`);

        if (formatValue === 'png') {
          if (window.pngExporter && typeof window.pngExporter.exportSceneAsPNG === 'function') {
            try {
              if (exportStatus) exportStatus.textContent = 'Generating PNG...';
              await window.pngExporter.exportSceneAsPNG(exportWidth, exportHeight, window.config);
              if (exportStatus) {
                exportStatus.textContent = 'PNG exported successfully!';
                setTimeout(() => { exportStatus.textContent = ''; }, 3000);
              }
            } catch (error) {
              console.error('Error exporting PNG:', error);
              if (exportStatus) {
                exportStatus.textContent = `Error exporting PNG: ${error.message}`.substring(0, 100); // Prevent overly long messages
                setTimeout(() => { exportStatus.textContent = ''; }, 5000);
              }
            }
          } else {
            console.error('PNGExporter function not found on window object.');
            if (exportStatus) exportStatus.textContent = 'Error: PNG export module not loaded.';
            setTimeout(() => { exportStatus.textContent = ''; }, 3000);
          }
        } else if (formatValue === 'svg') {
          let is3DEngine = ['r3f', 'threejs', 'babylon'].includes(window.config.renderEngine);
          if (window.config.renderEngine === 'p5' && window.p5Instance && window.p5Instance.WEBGL) {
            is3DEngine = true;
          }

          if (is3DEngine) {
            if (exportStatus) exportStatus.textContent = 'Note: SVG for 3D is a 2D projection.';
            // Display note for a short period before proceeding
            await new Promise(resolve => setTimeout(resolve, 2000)); 
          }

          if (exportStatus) exportStatus.textContent = 'Generating SVG...';
          try {
            await this.exportTreeAsSVG(qualityValue);
            console.log('SVG export completed successfully');
            if (exportStatus) {
              exportStatus.textContent = 'SVG exported successfully!';
              setTimeout(() => { exportStatus.textContent = ''; }, 3000);
            }
          } catch (error) {
            console.error('Error exporting SVG:', error);
            if (exportStatus) {
              exportStatus.textContent = `Error exporting SVG: ${error.message}`.substring(0,100);
              setTimeout(() => { exportStatus.textContent = ''; }, 5000);
            }
          }
        }
      });
      console.log('Export button event listener added');
    } else {
      console.error('Export button (exportSVG) not found in DOM');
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
    // Use a smaller margin to utilize more of the canvas
    const margin = 0.05; // Reduced margin for more space
    const availableWidth = width * (1 - margin * 2);
    const availableHeight = height * (1 - margin * 2);
    // Use the smaller dimension for a square tree, or fit to available area
    const size = Math.min(availableWidth, availableHeight);
    // Center in the SVG canvas
    const offsetX = width / 2;
    const offsetY = height / 2;
    return { size, offsetX, offsetY };
  }

  async exportTreeAsSVG(quality = 'standard') {
    const { width: targetWidth, height: targetHeight } = this.getResolution(quality);
    // For SVG, we are constructing it element by element based on config.
    // The visual representation will be different from a direct canvas capture for 3D engines.
    console.log(`Starting SVG export: Quality=${quality}, TargetSize=${targetWidth}x${targetHeight}`);

    try {
      // Use generateSVGString which now incorporates centering and better scaling logic
      const svgString = await this.generateSVGString(targetWidth, targetHeight);
      
      const blob = new Blob([svgString], { type: 'image/svg+xml' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      link.download = `boxcurve-tree-${targetWidth}x${targetHeight}-${timestamp}.svg`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      // console.log('SVG download initiated');
    } catch (error) {
      console.error('Error in SVG export:', error);
      throw new Error(`SVG export failed: ${error.message}`);
    }
  }

  async generateSVGString(targetWidth, targetHeight) {
    const { size: treeRenderSize, offsetX: treeOffsetX, offsetY: treeOffsetY } = this.getCenteredTreeParams(targetWidth, targetHeight);
    
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('width', targetWidth);
    svg.setAttribute('height', targetHeight);
    svg.setAttribute('viewBox', `0 0 ${targetWidth} ${targetHeight}`);
    svg.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    svg.setAttribute('style', 'background-color: transparent;'); // Attempt for transparent bg

    const metadata = document.createElementNS('http://www.w3.org/2000/svg', 'metadata');
    metadata.textContent = JSON.stringify({
      title: 'Boxcurve Tree',
      creator: 'Boxcurve Tree Generator',
      date: new Date().toISOString(),
      config: window.config,
      exportTargetSize: { width: targetWidth, height: targetHeight },
      renderedTreeSize: treeRenderSize
    });
    svg.appendChild(metadata);

    const defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
    if (window.config.fillType === 'gradient') {
        const gradient = document.createElementNS('http://www.w3.org/2000/svg', 'linearGradient');
        gradient.id = 'treeGradientSvg';
        gradient.setAttribute('gradientTransform', 'rotate(90)');
        const baseColorHex = rgbToHex(window.config.baseColor);
        const brandColorHex = rgbToHex(window.config.brandColor);
        const stopsData = [
            { offset: '0%', color: baseColorHex },
            { offset: '100%', color: brandColorHex }
        ];
        stopsData.forEach(stopData => {
            const stopElement = document.createElementNS('http://www.w3.org/2000/svg', 'stop');
            stopElement.setAttribute('offset', stopData.offset);
            stopElement.setAttribute('stop-color', stopData.color);
            gradient.appendChild(stopElement);
        });
        defs.appendChild(gradient);
    }
    svg.appendChild(defs);

    // Main group for the tree
    const treeGroup = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    treeGroup.setAttribute('transform', `translate(${treeOffsetX}, ${treeOffsetY})`);
    
    // Get tree parameters from config
    const zPos = window.config.zPosition || 0;
    
    // Adjust scaling to match viewport
    const zoomFactor = window.config.zoomFactor || 1.0;
    // Scale tree to better fill the canvas
    const effectiveTreeSize = treeRenderSize * 0.8; // Fixed scaling factor for better visibility
    
    // Convert rotation angles to radians, using actual rotation from app view
    const rotX = (window.config.rotationX || 0) * Math.PI / 180;
    const rotY = (window.config.rotationY || 0) * Math.PI / 180;
    const rotZ = (window.config.rotationZ || 0) * Math.PI / 180;

    // Base coordinates for the root of the tree
    const p1 = vec3(-effectiveTreeSize / 2, -effectiveTreeSize / 2, 0);
    const p2 = vec3(effectiveTreeSize / 2, -effectiveTreeSize / 2, 0);

    // Get current depth from config
    const currentDepth = window.currentDepth || (window.config && window.config.currentDepth) || 
                         (window.config && window.config.startDepth) || 3;

    // Use consistent FOV for export that matches app view
    const exportFOV = window.config.fov || 45;
    
    // Add a reference rectangle to visualize the bounding box
    const boundingBox = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    boundingBox.setAttribute('x', -effectiveTreeSize/2);
    boundingBox.setAttribute('y', -effectiveTreeSize/2);
    boundingBox.setAttribute('width', effectiveTreeSize);
    boundingBox.setAttribute('height', effectiveTreeSize);
    boundingBox.setAttribute('fill', 'none');
    boundingBox.setAttribute('stroke', 'rgba(0,0,0,0.1)');
    boundingBox.setAttribute('stroke-width', '1');
    boundingBox.setAttribute('stroke-dasharray', '5,5');
    treeGroup.appendChild(boundingBox);

    // Generate the tree with fixed camera position
    this.generateTree3DRecursiveSVG(treeGroup, [p1, p2], 0, currentDepth, 
                                      targetWidth, targetHeight, 
                                      0, 0, zPos, rotX, rotY, rotZ, 
                                      zoomFactor, exportFOV);
    svg.appendChild(treeGroup);

    const serializer = new XMLSerializer();
    return serializer.serializeToString(svg);
  }

  // Improved 3D tree drawing with corrected transformations
  generateTree3DRecursiveSVG(parentGroup, coordSet, depth, maxDepth, 
                             svgWidth, svgHeight, 
                             xOffset, yOffset, zOffset, 
                             rotX, rotY, rotZ, zoomVal, fov) {
    if (depth >= maxDepth) return;

    const p1_orig = coordSet[0];
    const p2_orig = coordSet[1];

    let currentP1 = [...p1_orig];
    let currentP2 = [...p2_orig];

    // The base size of this segment
    const segmentSize = length3(sub3(currentP2, currentP1)); 

    // Apply transformations in the correct order for consistent 3D viewing
    const transformPoint = (pt) => {
      let v = [...pt];
      
      // Apply transformations in the order that matches the app's rendering
      // First apply rotations - order matters in 3D!
      v = rotateY(v, rotY); // Apply Y rotation first (typically around vertical axis)
      v = rotateX(v, rotX); // Then X rotation (typically around horizontal axis)
      v = rotateZ(v, rotZ); // Finally Z rotation (typically around depth axis)
      
      // Apply position offset for camera adjustment
      v = add3(v, [0, 0, zOffset]); 
      
      return v;
    };

    // Calculate square corners
    const dir = normalize3(sub3(currentP2, currentP1));
    const up = [0, 0, 1]; // Z-up for 3D calculations
    let perp = cross3(dir, up);
    if (length3(perp) < 0.0001) perp = normalize3(cross3(dir, [0,1,0])); // Fallback if dir is Z-axis
    if (length3(perp) < 0.0001) perp = [1,0,0]; // Ultimate fallback
    perp = normalize3(perp);

    const p3_orig = add3(currentP2, scale3(perp, segmentSize));
    const p4_orig = add3(currentP1, scale3(perp, segmentSize));

    // Transform points with specified rotations
    const points3D = [currentP1, currentP2, p3_orig, p4_orig].map(pt => transformPoint(pt));    

    // Project to 2D with consistent camera parameters
    const points2D = points3D.map(pt => {
        return project3Dto2D(pt, svgWidth, svgHeight, fov, null);
    });

    // Create path for this segment
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', `M ${points2D[0][0]-svgWidth/2+xOffset} ${points2D[0][1]-svgHeight/2+yOffset} 
                           L ${points2D[1][0]-svgWidth/2+xOffset} ${points2D[1][1]-svgHeight/2+yOffset} 
                           L ${points2D[2][0]-svgWidth/2+xOffset} ${points2D[2][1]-svgHeight/2+yOffset} 
                           L ${points2D[3][0]-svgWidth/2+xOffset} ${points2D[3][1]-svgHeight/2+yOffset} Z`);
    
    // Apply styles
    const style = this.getStyleSVG(depth, 0);
    this.applyStylesSVG(path, style, 1.0);
    parentGroup.appendChild(path);

    // Calculate parameters for branches
    const nextSegmentSize = segmentSize * (window.config.scaleFactor || 0.75); 
    const branchAngle = window.config.branchAngle || 30;

    // Calculate branch points
    const triangleCoordSets = this.calculateTrianglePoints3D(p3_orig, p4_orig, depth, branchAngle, false, nextSegmentSize);

    // Recursively draw branches
    for (let nextCoordSet of triangleCoordSets) {
      this.generateTree3DRecursiveSVG(parentGroup, nextCoordSet, depth + 1, maxDepth, 
                                        svgWidth, svgHeight, 
                                        xOffset, yOffset, zOffset,
                                        rotX, rotY, rotZ, zoomVal, fov);
    }
  }

  // Renamed from applyStyles to avoid conflict if this class is merged/used more broadly
  applyStylesSVG(element, style, shadeFactor) {
    if (style.fill) {
      const shadedColor = [
        Math.round(style.fill[0] * shadeFactor),
        Math.round(style.fill[1] * shadeFactor),
        Math.round(style.fill[2] * shadeFactor)
      ];
      element.setAttribute('fill', style.fillType === 'gradient' ? 'url(#treeGradientSvg)' : rgbToHex(shadedColor));
    } else {
      element.setAttribute('fill', 'none');
    }
    if (style.outline) {
      let strokeColorHex;
      let strokeOpacity = 1.0;
      if (style.outline.length > 3) { // Check for alpha in outline color array
        strokeColorHex = rgbToHex([style.outline[0], style.outline[1], style.outline[2]]);
        strokeOpacity = style.outline[3] / 255;
      } else {
        strokeColorHex = rgbToHex(style.outline);
      }
      element.setAttribute('stroke', strokeColorHex);
      if (strokeOpacity < 1.0) {
        element.setAttribute('stroke-opacity', strokeOpacity);
      }
      element.setAttribute('stroke-width', window.config.strokeWeight || 1);
    } else {
      element.setAttribute('stroke', 'none');
    }
  }

  // mapValue, constrain, lerp, rgbToHex (if not imported), project3Dto2D, vector math helpers
  // should be here or imported/available globally.
  // For brevity, assuming they exist as previously defined.
  mapValue(value, start1, stop1, start2, stop2) { return start2 + (stop2 - start2) * ((value - start1) / (stop1 - start1)); }
  constrain(value, min, max) { return Math.min(Math.max(value, min), max); }
  lerp(start, end, amt) { return start + (end - start) * amt; }
  getStyleSVG(depth, scrollProgress) { /* ...as defined before, ensure it uses window.config ... */ 
    let fillColor, outlineColor;
    const config = window.config;
    switch(config.fillType) {
      case 'outline':
        fillColor = null;
        outlineColor = config.brandColor;
        break;
      case 'solid':
        fillColor = (depth === 0) ? config.baseColor : config.brandColor;
        outlineColor = null;
        break;
      case 'sidewalls': // Sidewalls concept is harder in pure 2D SVG projection
        fillColor = (depth === 0) ? config.baseColor : config.brandColor;
        outlineColor = config.brandColor;
        break;
      case 'gradient':
      default:
        if (config.intermediateColors && config.intermediateColors.length > 0) {
          const colorIndex = this.constrain(
            this.mapValue(depth, 0, config.maxDepth, 0, config.intermediateColors.length - 1), 
            0, 
            config.intermediateColors.length - 1
          );
          const lowerIndex = Math.floor(colorIndex);
          const upperIndex = Math.ceil(colorIndex);
          const blendFactor = colorIndex - lowerIndex;
          
          if (lowerIndex === upperIndex) {
            fillColor = config.intermediateColors[lowerIndex];
          } else {
            fillColor = [
              this.lerp(config.intermediateColors[lowerIndex][0], config.intermediateColors[upperIndex][0], blendFactor),
              this.lerp(config.intermediateColors[lowerIndex][1], config.intermediateColors[upperIndex][1], blendFactor),
              this.lerp(config.intermediateColors[lowerIndex][2], config.intermediateColors[upperIndex][2], blendFactor)
            ];
          }
        } else {
          fillColor = config.brandColor; // Fallback
        }
        // For static SVG, scrollProgress dependent outline might not be what's wanted unless mimicking a specific state
        // const outlineOpacity = this.mapValue(scrollProgress, 0.3, 0.7, 255, 0);
        // outlineColor = (outlineOpacity > 0) ? [...config.brandColor, outlineOpacity] : null;
        outlineColor = config.brandColor; // Simpler for static SVG, or null if fill implies no outline
        break;
    }
    return {
      fill: fillColor,
      outline: outlineColor,
      fillType: config.fillType
    };
  }
  calculateTrianglePoints3D(p1, p2, depth, angle, mirror, nextSize) { /* ... as defined before ... */ 
    let angle1 = Math.PI * ((90 - angle) / 180);
    let angle2 = Math.PI * (angle / 180);
    if (mirror) [angle1, angle2] = [angle2, angle1];
    const angle3 = Math.PI - angle1 - angle2;
    const p1_to_p2 = sub3(p2, p1);
    const length_p1_to_p2 = length3(p1_to_p2);
    // Ensure nextSize is used for the length of the new base, not just calculated from angles
    // The points p1, p2 define the TOP of the current square. The new squares branch off this.
    // This calculation might need review if it's for the base of the *next* square directly.
    // For now, assuming it gives two new pairs: [new_base_p1, new_base_p2] and [another_new_base_p1, another_new_base_p2]
    // However, the original recursive call was generateTree3DRecursiveSVG(parentGroup, [newP1, newP2], ...)
    // where [newP1, newP2] was one such base.
    // The current function returns [ [p3, p1], [p2, p3] ] which are pairs of points defining the *sides* of the triangle from the top edge.
    // This needs to become two new *bases* for the next squares.

    // Re-thinking branch generation for SVG based on a simple branching logic:
    // From the top edge (p1, p2), find the midpoint. Project two new scaled-down top edges from here.
    const midPoint = scale3(add3(p1, p2), 0.5);
    const dir = normalize3(sub3(p2, p1)); // Direction of the current top edge
    const normal = normalize3(cross3(dir, vec3(0,0,1))); // Normal to the top edge, in XY plane of the edge
    if (length3(normal) < 0.0001) normal = normalize3(cross3(dir, vec3(0,1,0)));

    const angleRad = angle * Math.PI / 180;

    // Branch 1
    let dir1 = rotateZ(dir, angleRad); // Rotate around Z-axis of the current segment's system
    let new_p1_1 = midPoint; // A common origin for branches for simplicity here
    let new_p2_1 = add3(new_p1_1, scale3(dir1, nextSize));
    
    // Branch 2
    let dir2 = rotateZ(dir, -angleRad);
    let new_p1_2 = midPoint;
    let new_p2_2 = add3(new_p1_2, scale3(dir2, nextSize));

    return [ [new_p1_1, new_p2_1], [new_p1_2, new_p2_2] ];
  }

}

// Ensure global vector math functions and rgbToHex are available if not part of this class/file
// vec3, add3, sub3, scale3, dot3, cross3, length3, normalize3, rotateX, rotateY, rotateZ, project3Dto2D, rgbToHex
if (typeof rgbToHex === 'undefined' && typeof window !== 'undefined') {
    window.rgbToHex = function(rgbArray) {
        if (!rgbArray || rgbArray.length < 3) return '#000000';
        return "#" + ((1 << 24) + (rgbArray[0] << 16) + (rgbArray[1] << 8) + rgbArray[2]).toString(16).slice(1).toUpperCase();
    };
}
// Define vector functions globally if they aren't already, for SVG part
// (Copied from top of original svgExport.js for self-containment if needed)
if (typeof vec3 === 'undefined') {
    window.vec3 = function(x, y, z) { return [x, y, z]; };
    window.add3 = function(a, b) { return [a[0]+b[0], a[1]+b[1], a[2]+b[2]]; };
    window.sub3 = function(a, b) { return [a[0]-b[0], a[1]-b[1], a[2]-b[2]]; };
    window.scale3 = function(a, s) { return [a[0]*s, a[1]*s, a[2]*s]; };
    window.dot3 = function(a, b) { return a[0]*b[0]+a[1]*b[1]+a[2]*b[2]; };
    window.cross3 = function(a, b) { return [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]]; };
    window.length3 = function(a) { return Math.sqrt(window.dot3(a,a)); };
    window.normalize3 = function(a) { let l=window.length3(a); return l===0?a:window.scale3(a,1/l); };
    window.rotateX = function(v, angle) { let c = Math.cos(angle), s = Math.sin(angle); return [v[0], v[1]*c-v[2]*s, v[1]*s+v[2]*c]; };
    window.rotateY = function(v, angle) { let c = Math.cos(angle), s = Math.sin(angle); return [v[0]*c+v[2]*s, v[1], -v[0]*s+v[2]*c]; };
    window.rotateZ = function(v, angle) { let c = Math.cos(angle), s = Math.sin(angle); return [v[0]*c-v[1]*s, v[0]*s+v[1]*c, v[2]]; };
    window.project3Dto2D = function(v, svgWidth, svgHeight, fov=45, cameraZ=null) {
      let fovRad = fov * Math.PI / 180;
      if (cameraZ === null) cameraZ = (svgHeight/2) / Math.tan(fovRad/2);
      
      // Ensure positive effective Z to avoid division by zero or negative values
      let effectiveZ = v[2] + cameraZ;
      if (Math.abs(effectiveZ) < 0.0001) effectiveZ = 0.0001;
      
      // Calculate scale factor based on FOV and effective Z
      let scaleFactor = ((svgHeight/2) / Math.tan(fovRad/2)) / effectiveZ;
      
      // Apply standard perspective projection with consistent center point
      return [svgWidth/2 + v[0] * scaleFactor, svgHeight/2 - v[1] * scaleFactor];
    };
}

window.svgExporter = new SVGExporter(); 