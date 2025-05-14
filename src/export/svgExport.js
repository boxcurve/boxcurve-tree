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
    // --- First pass: collect all projected 2D points ---
    const { size: treeRenderSize } = this.getCenteredTreeParams(targetWidth, targetHeight);
    const xPos = 0;
    const yPos = 0;
    const zPos = window.config.zPosition || 0;
    const effectiveTreeSize = treeRenderSize * (window.config.zoomFactor || 1.0);
    const rotX = (window.config.rotationX || 0) * Math.PI / 180;
    const rotY = (window.config.rotationY || 0) * Math.PI / 180;
    const rotZ = (window.config.rotationZ || 0) * Math.PI / 180;
    const p1 = vec3(-effectiveTreeSize / 2, -effectiveTreeSize / 2, 0);
    const p2 = vec3(effectiveTreeSize / 2, -effectiveTreeSize / 2, 0);
    const currentDepth = window.currentDepth || (window.config && window.config.currentDepth) || (window.config && window.config.startDepth) || 3;

    // Helper to collect all projected 2D points
    const allPoints2D = [];
    const collectPoints = (coordSet, depth, maxDepth, svgWidth, svgHeight, xOffset, yOffset, zOffset, rotX, rotY, rotZ, zoomVal) => {
      if (depth >= maxDepth) return;
      let currentP1 = [...coordSet[0]];
      let currentP2 = [...coordSet[1]];
      const segmentSize = length3(sub3(currentP2, currentP1));
      const transformPoint = (pt) => {
        let v = [...pt];
        v = rotateX(v, rotX);
        v = rotateY(v, rotY);
        v = rotateZ(v, rotZ);
        v = add3(v, [0, 0, zOffset]);
        return v;
      };
      const dir = normalize3(sub3(currentP2, currentP1));
      const up = [0, 0, 1];
      let perp = cross3(dir, up);
      if (length3(perp) < 0.0001) perp = normalize3(cross3(dir, [0,1,0]));
      if (length3(perp) < 0.0001) perp = [1,0,0];
      perp = normalize3(perp);
      const p3_orig = add3(currentP2, scale3(perp, segmentSize));
      const p4_orig = add3(currentP1, scale3(perp, segmentSize));
      const points3D = [currentP1, currentP2, p3_orig, p4_orig].map(pt => transformPoint(pt));
      const points2D = points3D.map(pt => project3Dto2D(pt, svgWidth, svgHeight, 60, null));
      allPoints2D.push(...points2D);
      const nextSegmentSize = segmentSize * (window.config.scaleFactor || 0.75);
      const branchAngle = window.config.branchAngle || 30;
      const triangleCoordSets = this.calculateTrianglePoints3D(p3_orig, p4_orig, depth, branchAngle, false, nextSegmentSize);
      for (let nextCoordSet of triangleCoordSets) {
        collectPoints(nextCoordSet, depth + 1, maxDepth, svgWidth, svgHeight, xOffset, yOffset, zOffset, rotX, rotY, rotZ, zoomVal);
      }
    };
    collectPoints([p1, p2], 0, currentDepth, targetWidth, targetHeight, xPos, yPos, zPos, rotX, rotY, rotZ, 1.0);
    // Compute bounding box
    let minX = Math.min(...allPoints2D.map(p => p[0]));
    let maxX = Math.max(...allPoints2D.map(p => p[0]));
    let minY = Math.min(...allPoints2D.map(p => p[1]));
    let maxY = Math.max(...allPoints2D.map(p => p[1]));
    // Calculate scale and translation to fit and center
    const margin = 0.1;
    const availableWidth = targetWidth * (1 - margin * 2);
    const availableHeight = targetHeight * (1 - margin * 2);
    const treeWidth = maxX - minX;
    const treeHeight = maxY - minY;
    const scale = Math.min(availableWidth / treeWidth, availableHeight / treeHeight);
    const offsetX = targetWidth / 2 - ((minX + maxX) / 2) * scale;
    const offsetY = targetHeight / 2 - ((minY + maxY) / 2) * scale;

    // --- Second pass: draw SVG with transform ---
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('width', targetWidth);
    svg.setAttribute('height', targetHeight);
    svg.setAttribute('viewBox', `0 0 ${targetWidth} ${targetHeight}`);
    svg.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    svg.setAttribute('style', 'background-color: transparent;');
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
    // Main group for the tree, applying scale and centering transform
    const treeGroup = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    treeGroup.setAttribute('transform', `translate(${offsetX}, ${offsetY}) scale(${scale})`);
    // Draw the tree for real
    this.generateTree3DRecursiveSVG(treeGroup, [p1, p2], 0, currentDepth, targetWidth, targetHeight, xPos, yPos, zPos, rotX, rotY, rotZ, 1.0);
    svg.appendChild(treeGroup);
    const serializer = new XMLSerializer();
    return serializer.serializeToString(svg);
  }

  // --- Recursive 3D tree drawing for SVG (remains mostly the same) ---
  // Ensure project3Dto2D uses a consistent FOV and camera distance if not matching live view
  generateTree3DRecursiveSVG(parentGroup, coordSet, depth, maxDepth, 
                             svgWidth, svgHeight, // These are for the projection's coordinate system
                             xOffset, yOffset, zOffset, // These are the offsets for the root of this segment (relative to parent group's center)
                             rotX, rotY, rotZ, zoomVal) { // zoomVal here is for the recursive scale, not global zoom
    if (depth >= maxDepth) return;

    const p1_orig = coordSet[0];
    const p2_orig = coordSet[1];

    // Apply transformations (rotation, zoom/scale, translation) to a copy of points
    // The generateTree3DRecursiveSVG is called with initial points already effectively centered
    // and scaled by effectiveTreeSize. Rotations and Z offset are applied based on config.
    // The xOffset, yOffset here are if we were to draw sub-branches relative to something other than 0,0 of the current group.
    // For the root call, xOffset and yOffset are 0 because the parent group is already translated.

    let currentP1 = [...p1_orig];
    let currentP2 = [...p2_orig];

    // The base size of this segment
    const segmentSize = length3(sub3(currentP2, currentP1)); 

    // Transformation for the points of *this* square before projection
    // These points are relative to the tree's own center (0,0) after parent group transform.
    const transformPoint = (pt) => {
      let v = [...pt];
      // v = add3(v, [xOffset, yOffset, zOffset]); // Offsets are for the whole tree via group transform
      // Rotations are applied to the whole tree structure
      v = rotateX(v, rotX);
      v = rotateY(v, rotY);
      v = rotateZ(v, rotZ);
      // zOffset from config is effectively a camera pull-back/push-in for the projection
      v = add3(v, [0, 0, zOffset]); 
      return v;
    };

    const dir = normalize3(sub3(currentP2, currentP1));
    const up = [0, 0, 1]; // Z-up for 3D calculations before projection
    let perp = cross3(dir, up);
    if (length3(perp) < 0.0001) perp = normalize3(cross3(dir, [0,1,0])); // Fallback if dir is Z-axis
    if (length3(perp) < 0.0001) perp = [1,0,0]; // Ultimate fallback
    perp = normalize3(perp);

    const p3_orig = add3(currentP2, scale3(perp, segmentSize));
    const p4_orig = add3(currentP1, scale3(perp, segmentSize));

    const points3D = [currentP1, currentP2, p3_orig, p4_orig].map(pt => transformPoint(pt));    

    // Project to 2D SVG coordinates. 
    // project3Dto2D maps to a coordinate system where 0,0 is top-left of svgWidth, svgHeight.
    // The treeGroup is already translated so that its local (0,0) is the center of the SVG.
    // So, the projection should effectively use svgWidth/2, svgHeight/2 as its conceptual center.
    const points2D = points3D.map(pt => {
        // Use a fixed FOV for SVG projection, or try to get from config if relevant
        // The projection function itself handles mapping to view coordinates (width/2 + ..., height/2 - ...)
        return project3Dto2D(pt, svgWidth, svgHeight, 60 /*fov*/, null /* default cameraZ */);
    });

    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', `M ${points2D[0][0]} ${points2D[0][1]} L ${points2D[1][0]} ${points2D[1][1]} L ${points2D[2][0]} ${points2D[2][1]} L ${points2D[3][0]} ${points2D[3][1]} Z`);
    
    const style = this.getStyleSVG(depth, 0); // scrollProgress for SVG is 0 for static export
    this.applyStylesSVG(path, style, 1.0); // shadeFactor for SVG is 1.0 unless we simulate lighting
    parentGroup.appendChild(path);

    // Recursively draw branches
    const nextSegmentSize = segmentSize * (window.config.scaleFactor || 0.75); 
    const branchAngle = window.config.branchAngle || 30;

    // Branch points are calculated in the current segment's coordinate system (before its own transformation)
    // then transformed with the same rotations/z-offset for the recursive call.
    // p3_orig and p4_orig are corners of the current square in its local 3D space before full transformation.
    const triangleCoordSets = this.calculateTrianglePoints3D(p3_orig, p4_orig, depth, branchAngle, false, nextSegmentSize);

    for (let nextCoordSet of triangleCoordSets) {
      // nextCoordSet is [newP1, newP2] for the base of the next square, in local 3D space.
      this.generateTree3DRecursiveSVG(parentGroup, nextCoordSet, depth + 1, maxDepth, 
                                        svgWidth, svgHeight, 
                                        xOffset, yOffset, zOffset, // Pass these through, they define tree's relation to group center
                                        rotX, rotY, rotZ, zoomVal); // Pass rotations and base zoom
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
    window.project3Dto2D = function(v, width, height, fov=60, cameraZ=null) {
      let fovRad = fov * Math.PI / 180;
      if (cameraZ === null) cameraZ = (height/2) / Math.tan(fovRad/2);
      // Corrected projection: v[2] is depth. Add cameraZ to it.
      // If v[2] is positive (towards viewer from origin), and cameraZ is positive (camera offset),
      // then effective Z for perspective division is v[2] + cameraZ.
      // If objects are at negative Z (away from viewer), then effective Z is -v[2] + cameraZ or cameraZ - v[2].
      // Assuming objects are drawn around z=0 and camera looks along -Z, then points have z values.
      // A common convention is camera at (0,0,cameraZ) looking at (0,0,0).
      // Points (vx,vy,vz) are projected. Perspective factor is cameraZ / (cameraZ - vz) or similar.
      // The p5.js WEBGL default camera places the origin at the center of the screen.
      // The camera is at (0, 0, (height/2) / tan(PI*30.0/180.0)) by default.
      // It looks towards negative Z.
      // So a point (x,y,z) will have its z value relative to the world origin.
      // The effective depth for perspective is cameraZ - z_world.
      // The current formula `z = v[2] + cameraZ` implies v[2] is positive *away* from camera, or camera is at -cameraZ.
      // Let's assume standard camera at +Z looking at origin, so objects at Z=0 are cameraZ away.
      // Points v = [x,y,z_obj] where z_obj is object's z coord.
      // Effective depth = cameraZ - z_obj (if camera looks along -Z and z_obj increases away from cam)
      // Or effective_depth = z_obj + cameraZ (if z_obj is positive towards camera, and camera is at origin looking along +Z, this implies camera is at -cameraZ)
      // The original `height/2 - v[1]*scale/z` inverts Y. This is good for screen coords.

      // Let's stick to the existing projection formula which seemed to work for p5 WEBGL-like views.
      // It implies v[2] is positive along the view direction if cameraZ pulls the origin back.
      let effectiveZ = v[2] + cameraZ;
      if (Math.abs(effectiveZ) < 0.0001) effectiveZ = effectiveZ < 0 ? -0.0001 : 0.0001;
      let scaleFactor = ( (height/2) / Math.tan(fovRad/2) ) / effectiveZ;
      // The projection is onto a plane at Z=0, camera is at Z = (height/2)/tan(fov/2).
      // Screen X = worldX * (focalLength / worldZ_from_camera) + screenCenterX
      // Screen Y = worldY * (focalLength / worldZ_from_camera) + screenCenterY
      // Here, focalLength is implied by (height/2)/tan(fov/2). WorldZ_from_camera is `effectiveZ`.
      // `svgWidth/2` and `svgHeight/2` are screen centers.
      return [ svgWidth/2 + v[0] * scaleFactor, svgHeight/2 - v[1] * scaleFactor ]; // Y is inverted for screen coords
    };
}

window.svgExporter = new SVGExporter(); 