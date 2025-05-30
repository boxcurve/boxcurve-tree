# Welcome to Boxcurve

Boxcurve is a creative exploration of mathematics, art, and interactivity—born from our logo, inspired by the elegant structure of the Pythagoras Tree. This application is not just a visual tool—it's a live, interactive version of our identity. Our name comes from the curve created by the recursive geometric growth that gives the tree its hypnotic form, and this app lets you shape it in real time.

Explore the tree. Tweak the parameters. See math in motion.

---

# Boxcurve Tree Animation

An interactive, modular 2D tree animation system that creates beautiful, customizable recursive tree structures.

## Overview

This application generates dynamic, fractal-like tree animations. Users can interact with a comprehensive control panel to customize various aspects of the tree's appearance and behavior. The system supports multiple rendering engines and fill types, offering a wide range of visual styles.

## Control Panel

The control panel provides real-time customization of the tree animation. It is organized into several sections:

### Render Engine
- **Render Engine**: Select the rendering library. Supported options include:
    - `p5`: The default 2D rendering engine using p5.js.
    - `3js`: (Experimental) A 3D rendering engine using Three.js.
    - `r3f`: (Experimental) A 3D rendering engine using React Three Fiber.
    - `babylon`: (Experimental) A 3D rendering engine using Babylon.js.
    *(Note: q5.js 3D rendering is currently not supported).*

### Presets
- **Classic Tree**: A standard, balanced tree structure.
- **Spiral Galaxy**: A preset creating a swirling, galaxy-like pattern.
- **Static**: A non-animated, fixed tree display.
- *Users can save their current settings as a new preset, which is stored in local browser storage.*

### Tree Structure
- **Max Depth**: Controls the maximum recursion level of the tree branches (integer, 3-15).
- **Start Depth**: Sets the initial depth at which branches begin to render (integer, 1-5).
- **Branch Angle**: Defines the angle between parent and child branches (degrees, 10-80°).
- **Auto-Change Angle**: Toggle automatic, periodic changes to the branch angle.
- **Angle Change Speed**: Speed of the automatic branch angle changes (float, 0.1-3.0).
- **Scale Factor**: The ratio of a child branch's length to its parent's (float, 0.5-0.9).

### Position & Size
- **X Position**: Horizontal starting position of the tree base (percentage, 0-100%).
- **Y Position**: Vertical starting position of the tree base (percentage, 0-100%).
- **Z Position**: (3D Engines Only) Depth starting position of the tree base (integer, -100 to 100).
- **Auto-Move**: Toggle automatic, subtle movement of the tree's base position.
- **Movement Speed**: Speed of the automatic movement (float, 0.1-3.0).
- **Starting Size**: Initial length of the main trunk (integer, 50-200).

### Rotation (3D Engines Only)
- **X-Axis Rotation**: Manually set the rotation around the X-axis (degrees, -180 to 180°).
- **Y-Axis Rotation**: Manually set the rotation around the Y-axis (degrees, -180 to 180°).
- **Z-Axis Rotation**: Manually set the rotation around the Z-axis (degrees, -180 to 180°).
- **Auto-Rotate**: Toggle automatic rotation of the tree around its axes.
- **Rotation Speed**: Speed of the automatic rotation (float, 0.1-3.0).

### Animation
- **Max Zoom**: The maximum zoom level achievable via scrolling or auto-zoom (float, 1.0-10.0).
- **Zoom Speed**: Speed of the zoom transitions (float, 0.01-0.5).
- **Growth Start**: Scroll percentage at which tree growth begins (percentage, 0-50%).
- **Growth End**: Scroll percentage at which tree growth completes (percentage, 50-100%).

### Colors
- **Base Color**: The primary color used for the tree, often the darker shade in gradients. (Color Picker & Hex Input)
- **Brand Color**: The secondary color, often used as an accent or the lighter shade in gradients. (Color Picker & Hex Input)
- **Fill Type**: Determines how the branches are rendered:
    - `gradient`: Fills branches with a gradient between the Base and Brand colors.
    - `solid`: Fills branches with the Base Color.
    - `outline`: Renders only the stroke (outline) of the branches using the Base Color.
    - `sidewalls`: (Primarily for 3D) Renders only the sides of the branches, creating a hollow effect.
- **Stroke Weight**: Thickness of the branch outlines (integer, 1-10).

### 3D Depth (Primarily for 3D Engines)
- **Pixel Depth**: Defines the thickness or extrusion of branches in 3D space (integer, 0-50).
- **Auto Depth Variation**: Toggle automatic, periodic changes to the pixel depth.
- **Depth by Level**: When enabled, branch depth/thickness decreases with each recursion level.

### Lighting (Primarily for 3D Engines)
- **Light Angle X**: Adjusts the horizontal angle of the light source (degrees, -180 to 180°).
- **Light Angle Y**: Adjusts the vertical angle of the light source (degrees, -180 to 180°).
- **Light Intensity**: Controls the brightness of the light source (percentage, 0-100%).
- **Enable Lighting**: Toggles the 3D lighting system.

### Export
- **Quality**: Set the resolution for SVG export (`Standard` or `High Resolution`).
- **Export as SVG**: Button to download the current tree rendering as an SVG file. (Note: SVG export functionality may need repair).

## Render Engines & Fill Types

The application offers flexibility in how the tree is rendered:

### Render Engines
- **p5.js (Default)**: This is the primary, stable 2D rendering engine. It offers good performance and a wide range of visual customization through the control panel.
- **Experimental 3D Engines (Three.js, React Three Fiber, Babylon.js)**: These engines provide an alternative 3D rendering of the tree. They enable features like 3D rotation, depth, and lighting. As these are experimental, some features might be incomplete or behave differently compared to the p5.js engine.
  - *Note: q5.js 3D rendering is explicitly not supported at this time.*

### Fill Types
The `Fill Type` setting in the "Colors" section of the control panel significantly impacts the tree's appearance:
- **Gradient**: This is often the default and most visually rich option, smoothly transitioning between the chosen `Base Color` and `Brand Color` along the branches or based on depth.
- **Solid**: Provides a flat, uniform color to all branches using the `Base Color`. This can be useful for a more minimalist or illustrative style.
- **Outline Only**: This mode discards the fill color entirely, rendering only the silhouette of the tree using the `Base Color` and the specified `Stroke Weight`. It's effective for schematic or wireframe aesthetics.
- **Side Walls Only**: This option is most relevant for 3D rendering engines. It aims to render only the "sides" of the branches if they are extruded into 3D, creating a hollow or tube-like appearance. Its effect in 2D (p5.js) might be minimal or appear similar to `Outline`.

## Project Structure

The project is organized into several key directories and files:

```
src/
├── assets/
│   └── styles/
│       └── main.css        # Core styling for UI elements
├── config/
│   └── config.js         # Central configuration management, default values
├── sketch/
│   ├── p5Sketch.js       # Core p5.js rendering and animation logic
│   └── q5Sketch.js       # q5.js rendering logic (currently not fully supported for 3D)
├── svg/
│   └── svgExport.js      # SVG export functionality
├── ui/
│   └── controlPanel.js   # Interactive UI controls and event handling
└── utils/
    └── helpers.js        # Utility functions (e.g., color conversion, math)

index.html                  # Main HTML file, loads scripts and contains control panel structure
README.md                   # This file
package.json                # Project dependencies and scripts
boxcurvetreebackground.html # (Potentially an example or older version)
logo-boxcurve.svg           # Logo image
```

## Usage

1.  Open `index.html` in a modern web browser that supports ES6 modules (e.g., Chrome, Firefox, Safari).
2.  The control panel will be hidden by default. Click the panel icon (often in a corner) to show it.
3.  Use the control panel sections to customize the tree's parameters in real-time.
4.  Experiment with different `Render Engine` and `Fill Type` combinations for varied visual outputs.
5.  Scroll the page to observe zoom and growth animations (if configured).
6.  Save your favorite configurations as presets using the preset buttons/system.
7.  Export your creation as an SVG (if the functionality is working).

## The Pythagoras Tree: From Geometry to Growth

The Boxcurve tree is based on a mathematical fractal known as the **Pythagoras Tree**. This structure isn't just visually captivating—it's a geometric tribute to the Pythagorean Theorem and a powerful educational model for recursive design.

### Origins and Historical Context

The Pythagorean Theorem, dating back to around 500 BCE, asserts that for any right-angled triangle, the square of the hypotenuse equals the sum of the squares on the other two sides. The Pythagoras Tree was first constructed by Albert E. Bosman in 1942 as a visual expression of this theorem. Each "branch" of the tree is formed from squares arranged to form a right-angled triangle, with the next level of branches repeating the process.

### Geometric Construction

- The tree starts with a square.
- Two smaller squares are placed on top, each forming the legs of a right-angled triangle.
- At each level of recursion, the new squares maintain this relationship.
- Angles and scale are key: the angle determines the spread of the branches; the scale defines how much smaller each new branch becomes.

This recursive structure illustrates **self-similarity**, a hallmark of fractals.

### Mathematical Principles

- **Pythagorean Geometry**: The tree embodies the a² + b² = c² relationship in every branch.
- **Recursion**: Each branch spawns two smaller branches, echoing the parent structure.
- **Transformation**: With each level, transformations include rotation, translation, and scaling.
- **Limits and Convergence**: As the recursion deepens, the branches converge toward a limiting boundary, forming a dense fractal canopy.

### Deeper Mathematical Insights

The Pythagoras Tree isn't just a visual curiosity—it connects with deeper mathematical ideas:
- **Fractal Dimension**: While it appears two-dimensional, its recursive layering gives it a non-integer fractal dimension.
- **Affine Transformations**: Each recursive step applies a linear transformation involving scaling and rotation.
- **Topology and Area**: Despite its infinite depth, the total area of the Pythagoras Tree remains finite—bounded by a geometric series.

### Educational and Aesthetic Value

This structure helps students understand:
- The real-world application of mathematical formulas.
- Recursive algorithm design in computer science.
- The crossover between math, art, and design.

The Boxcurve Tree turns this concept into an interactive tool—making abstract mathematics tangible, beautiful, and explorable.

## Upcoming Enhancements

The following enhancements are planned for future releases, expanding the mathematical variations and user experience of the Boxcurve Tree:

### Advanced Triangle Variations

Expanding beyond the classic Pythagoras Tree with new triangle configurations:

- **Classic Isosceles Tree**: The traditional implementation with 45°-45°-90° triangles.
- **Special 30°-30°-120° Configuration**: Creates a fascinating pattern where squares maintain constant size through iterations, eventually forming a rhombitrihexagonal tiling.
- **Custom Angle Control**: Set precise angles for the triangle's vertices, allowing exploration of countless variations.
- **Asymmetric Trees**: Allow different scaling factors for the two child squares, creating asymmetric growth patterns.

### Oblique Trees

Introducing skewness into the tree construction:

- **Oblique Angle (φ)**: Control the "skewness" of the tree, creating oblique variants with logarithmic spirals.
- **Custom Rotation and Scaling**: Child squares rotated by angles related to φ and 90° − φ, with scaling factors based on cosφ and sinφ.

### Randomization Features

Making trees more naturalistic through controlled randomness:

- **Angle Variation**: Add slight random variations to branch angles.
- **Scale Variation**: Randomly adjust the scaling factor within defined bounds.
- **Random Branch Flips**: Occasionally flip the orientation of branches for more natural-looking trees.

### Enhanced Oscillation Controls

Finer control over the auto-angle feature:

- **Min/Max Range**: Set the exact range for angle oscillation.
- **BoxCurve Logo Angle**: Default maximum angle set to 37° (the BoxCurve logo angle) with oscillation below this value.

### Settings Persistence

Comprehensive system for saving and restoring settings:

- **Auto-Save**: Automatically preserve current settings between sessions.
- **Named Presets**: Save multiple named configurations to local storage.
- **Preset Management**: Interface to load, rename, and delete saved presets.

### Settings Export/Import

Share and backup your tree configurations:

- **Export Options**: Export current settings or all saved presets as JSON files.
- **Import Functionality**: Import previously exported settings with validation.
- **Preset Sharing**: Easily share your favorite tree configurations with others.

These enhancements will provide deeper exploration of the mathematical properties of Pythagoras Trees while improving the overall user experience through better settings management.

## Known Issues and TODOs

Refer to the "Known Issues and TODOs" section in the original `README.md` (if available) or code comments for the latest updates. Key areas often include:
-   SVG export reliability.
-   Full feature parity and stability for experimental 3D render engines.

## Dependencies

-   p5.js (e.g., v1.4.0 or as specified in `index.html`)
-   Optionally, for 3D engines: Three.js, React Three Fiber, Babylon.js (loaded via CDN or included in the project)
-   Modern web browser with ES6 module support.

## Development

1.  Clone the repository.
2.  Ensure you have a local web server to serve the files (required for ES6 modules).
3.  Make changes to the relevant JavaScript modules in the `src/` directory or `index.html`.
4.  Test thoroughly in your browser.
5.  Submit pull requests for improvements.

## License

MIT License - Feel free to use and modify for your own projects.



**CHANGE PLAN


# BoxCurve Fractal Tree Enhancements - Implementation Plan

## Overview
This document outlines planned enhancements to the BoxCurve Fractal Tree visualization, focusing on expanded mathematical variations, user settings persistence, and improved customization options.

## Enhancements

### 1. Triangle Angle Variations
Add support for different triangle angle configurations in the Pythagoras tree:

- **Classic isosceles tree** (default 45°-45°-90°)
- **Special case** (30°-30°-120°) that creates constant-sized squares
- **Custom angle settings** for both symmetric and asymmetric trees
- **UI controls** to switch between and configure these variations

```html
<div class="control-group">
  <h4>Triangle Variations</h4>
  <div class="control-row">
    <span class="control-label">Triangle Type:</span>
    <select id="triangleType">
      <option value="classic">Classic (45°-45°-90°)</option>
      <option value="special">Special (30°-30°-120°)</option>
      <option value="custom">Custom Angles</option>
      <option value="asymmetric">Asymmetric</option>
    </select>
  </div>
  
  <div id="customAngles" style="display: none;">
    <div class="control-row">
      <span class="control-label">Left Angle:</span>
      <span class="control-value" id="leftAngleValue">45°</span>
      <input type="number" id="leftAngleNumber" min="5" max="85" value="45">
      <input type="range" id="leftAngle" min="5" max="85" value="45">
    </div>
    <div class="control-row">
      <span class="control-label">Right Angle:</span>
      <span class="control-value" id="rightAngleValue">45°</span>
      <input type="number" id="rightAngleNumber" min="5" max="85" value="45">
      <input type="range" id="rightAngle" min="5" max="85" value="45">
    </div>
  </div>
</div>
```

### 2. Oblique Trees
Implement oblique Pythagoras trees with configurable skewness:

- **Skewness parameter** (φ) that affects rotation and scaling factors
- **Logarithmic spiral** emergence through angle relationships
- **UI control** for adjusting the oblique angle

```html
<div class="control-row">
  <span class="control-label">Oblique Angle (φ):</span>
  <span class="control-value" id="obliqueAngleValue">0°</span>
  <input type="number" id="obliqueAngleNumber" min="0" max="45" value="0">
  <input type="range" id="obliqueAngle" min="0" max="45" value="0">
</div>
```

### 3. Randomization Features
Add randomization to create more naturalistic tree forms:

- **Angle variation** for more organic branching
- **Scale variation** for diverse branch sizes
- **Random branch flips** to create asymmetric patterns
- **UI controls** to enable and configure randomization

```html
<div class="control-row">
  <span class="control-label">Enable Randomization:</span>
  <input type="checkbox" id="enableRandomization">
</div>

<div id="randomizationControls" style="display: none;">
  <div class="control-row">
    <span class="control-label">Angle Variation:</span>
    <span class="control-value" id="angleVariationValue">5°</span>
    <input type="number" id="angleVariationNumber" min="0" max="30" value="5">
    <input type="range" id="angleVariation" min="0" max="30" value="5">
  </div>
  <div class="control-row">
    <span class="control-label">Scale Variation:</span>
    <span class="control-value" id="scaleVariationValue">0.1</span>
    <input type="number" id="scaleVariationNumber" min="0" max="0.5" step="0.05" value="0.1">
    <input type="range" id="scaleVariation" min="0" max="0.5" step="0.05" value="0.1">
  </div>
  <div class="control-row">
    <span class="control-label">Random Branch Flips:</span>
    <input type="checkbox" id="randomBranchFlips">
  </div>
</div>
```

### 4. Angle Oscillation Controls
Improve the auto-angle feature with configurable ranges:

- **Min/Max oscillation range** with the BoxCurve logo angle (37°) as maximum
- **Smooth oscillation** between the configured min and max values
- **UI controls** for setting the ranges

```html
<div class="control-row">
  <span class="control-label">Min Angle Range:</span>
  <span class="control-value" id="minAngleRangeValue">17°</span>
  <input type="number" id="minAngleRangeNumber" min="5" max="60" value="17">
  <input type="range" id="minAngleRange" min="5" max="60" value="17">
</div>
<div class="control-row">
  <span class="control-label">Max Angle Range:</span>
  <span class="control-value" id="maxAngleRangeValue">37°</span>
  <input type="number" id="maxAngleRangeNumber" min="30" max="85" value="37">
  <input type="range" id="maxAngleRange" min="30" max="85" value="37">
</div>
```

### 5. Local Settings Storage
Implement persistent user settings with localStorage:

- **Auto-save** current configuration
- **Named presets** that users can save/load/delete
- **Last-used settings** restored on page load
- **Settings management UI**

```html
<div class="control-group">
  <h4>Saved Settings</h4>
  <div class="control-row">
    <span class="control-label">Preset Name:</span>
    <input type="text" id="settingPresetName" placeholder="My Custom Setting">
    <button id="saveSettings" class="settings-button">Save</button>
  </div>
  <div class="control-row">
    <span class="control-label">Load Preset:</span>
    <select id="savedPresetsSelector">
      <option value="">-- Select a saved preset --</option>
      <!-- Dynamically populated options -->
    </select>
    <button id="loadSettings" class="settings-button">Load</button>
    <button id="deleteSettings" class="settings-button">Delete</button>
  </div>
</div>
```

### 6. Settings Export/Import
Add functionality to share settings across devices/users:

- **Export** current settings or all presets as JSON
- **Import** previously exported settings
- **Validation** of imported settings files
- **Export/Import UI** controls

```html
<div class="control-group">
  <h4>Export/Import Settings</h4>
  <div class="control-row">
    <span class="control-label">Export:</span>
    <select id="exportTypeSelector">
      <option value="current">Current Settings</option>
      <option value="all">All Saved Presets</option>
      <option value="selected">Selected Preset Only</option>
    </select>
    <button id="exportSettings" class="settings-button">Export</button>
  </div>
  <div class="control-row">
    <span class="control-label">Import:</span>
    <input type="file" id="importFileInput" accept=".json">
    <button id="importSettings" class="settings-button">Import</button>
  </div>
</div>
```

## Implementation Details

### Core Algorithm Changes

The `drawTriangle` function needs substantial updates to support these variations:

```javascript
function drawTriangle(p1, p2, depth, angle, mirror, scrollProgress) {
  let angle1, angle2;
  
  // Apply randomization if enabled
  let randomAngleOffset = 0;
  let randomScaleFactor = 1.0;
  
  if (window.config.enableRandomization) {
    randomAngleOffset = (Math.random() * 2 - 1) * window.config.angleVariation;
    randomScaleFactor = 1.0 + (Math.random() * 2 - 1) * window.config.scaleVariation;
    
    // Random branch flips
    if (window.config.randomBranchFlips && Math.random() > 0.5) {
      mirror = !mirror;
    }
  }
  
  // Handle different triangle types
  if (window.config.triangleType === 'classic') {
    // Use the existing branchAngle parameter (45-45-90 triangle)
    angle1 = p.PI * ((90 - angle) / 180);
    angle2 = p.PI * (angle / 180);
  } 
  else if (window.config.triangleType === 'special') {
    // 30-30-120 special case
    angle1 = p.PI * (30 / 180);
    angle2 = p.PI * (30 / 180);
  }
  else if (window.config.triangleType === 'custom' || window.config.triangleType === 'asymmetric') {
    // Use custom angles
    angle1 = p.PI * (window.config.leftAngle / 180);
    angle2 = p.PI * (window.config.rightAngle / 180);
  }
  
  // Apply the random angle variation
  angle1 += p.PI * (randomAngleOffset / 180);
  angle2 += p.PI * (randomAngleOffset / 180);
  
  // Apply mirroring if needed
  if (mirror && window.config.triangleType !== 'asymmetric') {
    [angle1, angle2] = [angle2, angle1];
  }
  
  // Apply oblique angle (skewness) if specified
  if (window.config.obliqueAngle > 0) {
    const phi = p.PI * (window.config.obliqueAngle / 180);
    
    // Modify angles based on oblique angle
    angle1 = angle1 + phi;
    angle2 = angle2 - phi;
    
    // Adjust scaling based on oblique angle
    randomScaleFactor *= Math.cos(phi);
  }
  
  // Continue with existing triangle calculation logic...
}
```

### Configuration Updates

Add these new parameters to the configuration object:

```javascript
window.config = {
  // Existing parameters...
  
  // Branch angle oscillation settings
  branchAngle: 37,    // BoxCurve logo angle
  minAngleRange: 17,  // Minimum oscillation angle
  maxAngleRange: 37,  // Maximum (BoxCurve angle)
  
  // Triangle variation settings
  triangleType: 'classic', // classic, special, custom, asymmetric
  leftAngle: 45,
  rightAngle: 45,
  obliqueAngle: 0,
  
  // Randomization settings
  enableRandomization: false,
  angleVariation: 5,
  scaleVariation: 0.1,
  randomBranchFlips: false,
  
  // Remaining parameters...
};
```

### Settings Storage Model

The localStorage structure for saved settings:

```javascript
{
  version: "1.0",               // For future compatibility
  lastUsed: "preset-123456",    // ID of last used preset
  currentSettings: { /*...*/ }, // Auto-saved current settings
  presets: {
    "preset-123456": {
      name: "My Custom Tree",
      timestamp: 1621234567890,
      settings: { /*...*/ }
    },
    // Additional saved presets
  }
}
```

## Implementation Steps

1. **Update Configuration**
   - Add new parameters to default config
   - Update preset definitions

2. **Extend the UI**
   - Add new control sections to the panel
   - Style new controls to match existing design

3. **Enhance Core Algorithm**
   - Update `drawTriangle` function to support variations
   - Modify auto-angle oscillation to use min/max range

4. **Implement Settings Storage**
   - Add functions for saving/loading settings
   - Create UI for managing saved presets
   - Setup auto-save functionality

5. **Add Export/Import**
   - Implement JSON export function
   - Add file import with validation
   - Create UI for export/import operations

6. **Test Different Combinations**
   - Verify all variations work as expected
   - Test settings persistence across page reloads
   - Ensure export/import functions correctly

## Notes

- All UI changes should maintain the existing visual style
- Settings persistence should be unobtrusive but reliable
- Error handling should be comprehensive, especially for import/export
- Oscillation should center around the BoxCurve logo angle (37°)
- The 30°-30°-120° case should be properly implemented to demonstrate the constant-square-size property
