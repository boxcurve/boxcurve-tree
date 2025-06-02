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

# BoxCurve Background

A standalone JavaScript library for creating animated Pythagoras tree fractal backgrounds using Three.js. This self-contained script can be easily dropped into any website to add a beautiful, scroll-responsive fractal background.

## Features

- **Scroll-responsive animation**: Tree grows and zooms as users scroll
- **Auto-rotation**: Optional smooth rotation animation
- **Customizable colors**: Support for solid, outline, and gradient fill types
- **Performance optimized**: Efficient rendering and memory management
- **Responsive design**: Automatically adapts to window resizing
- **Easy integration**: Single JavaScript file with minimal setup

## Quick Start

### 1. Basic Usage

Include Three.js and the BoxCurve background script in your HTML:

```html
<!DOCTYPE html>
<html>
<head>
    <title>My Website</title>
</head>
<body>
    <!-- Your content here -->
    
    <!-- Three.js CDN -->
    <script src="https://cdn.jsdelivr.net/npm/three@0.158.0/build/three.min.js"></script>
    
    <!-- Three.js Addons for proper line rendering (optional but recommended) -->
    <script src="https://cdn.jsdelivr.net/npm/three@0.158.0/examples/js/lines/LineSegments2.js"></script>
    <script src="https://cdn.jsdelivr.net/npm/three@0.158.0/examples/js/lines/LineMaterial.js"></script>
    <script src="https://cdn.jsdelivr.net/npm/three@0.158.0/examples/js/lines/LineSegmentsGeometry.js"></script>
    
    <!-- BoxCurve Background -->
    <script src="boxcurvebackground.js"></script>
</body>
</html>
```

The background will automatically initialize when the page loads with the classic preset (brown trunk, green branches, auto-rotation enabled).

### 2. Custom Configuration

For custom settings, create your own instance:

```javascript
// Wait for DOM to load
document.addEventListener('DOMContentLoaded', () => {
    const background = new BoxCurveBackground({
        // Tree structure
        maxDepth: 15,
        branchAngle: 60,
        startingSize: 120,
        
        // Colors
        baseColor: [139, 0, 0],      // Dark red trunk
        brandColor: [255, 215, 0],   // Gold branches
        fillType: 'gradient',        // 'solid', 'outline', or 'gradient'
        
        // Animation
        autoRotate: false,
        autoAngle: true,             // Animate branch angle
        rotationSpeed: 0.3,
        
        // Zoom and growth
        maxZoom: 4.0,
        growthStart: 10,             // Start growing at 10% scroll
        growthEnd: 90                // Finish growing at 90% scroll
    });
    
    background.init();
});
```

### 3. Container-specific Usage

To render the background in a specific container instead of full-screen:

```javascript
const background = new BoxCurveBackground();
background.init('my-container-id');
```

## Configuration Options

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `maxDepth` | number | 12 | Maximum recursion depth of the fractal |
| `startDepth` | number | 1 | Starting depth when scroll is at 0% |
| `branchAngle` | number | 45 | Angle between branches in degrees |
| `startingSize` | number | 100 | Size of the initial square |
| `scaleFactor` | number | 0.8 | Scale reduction per depth level |
| `baseColor` | array | [139, 69, 19] | RGB color for trunk/base |
| `brandColor` | array | [34, 139, 34] | RGB color for branches |
| `fillType` | string | 'solid' | 'solid', 'outline', or 'gradient' |
| `autoRotate` | boolean | true | Enable automatic rotation |
| `rotationSpeed` | number | 0.5 | Speed of auto-rotation |
| `autoAngle` | boolean | false | Animate branch angle |
| `autoMove` | boolean | false | Animate position |
| `maxZoom` | number | 3.0 | Maximum zoom level at full scroll |
| `growthStart` | number | 20 | Scroll % where growth begins |
| `growthEnd` | number | 80 | Scroll % where growth completes |
| `enableLighting` | boolean | true | Enable 3D lighting effects |
| `lightIntensity` | number | 80 | Light intensity (0-100) |
| `pixelDepth` | number | 20 | 3D depth of each cube |

## API Methods

### `updateConfig(newConfig)`
Update configuration options at runtime:

```javascript
background.updateConfig({
    baseColor: [255, 0, 0],
    autoRotate: false,
    branchAngle: 30
});
```

### `destroy()`
Clean up resources and remove the background:

```javascript
background.destroy();
```

## Examples

### Classic Forest Theme
```javascript
new BoxCurveBackground({
    baseColor: [101, 67, 33],    // Brown trunk
    brandColor: [34, 139, 34],   // Forest green
    autoRotate: true,
    fillType: 'solid'
});
```

### Ocean Theme
```javascript
new BoxCurveBackground({
    baseColor: [25, 25, 112],    // Navy blue
    brandColor: [0, 206, 209],   // Turquoise
    fillType: 'gradient',
    autoAngle: true,
    branchAngle: 35
});
```

### Autumn Theme
```javascript
new BoxCurveBackground({
    baseColor: [139, 69, 19],    // Brown
    brandColor: [255, 140, 0],   // Orange
    fillType: 'gradient',
    maxDepth: 10,
    autoRotate: true,
    rotationSpeed: 0.3
});
```

## Browser Support

- Chrome 57+
- Firefox 51+
- Safari 11+
- Edge 16+

Requires WebGL support for Three.js rendering.

## Dependencies

- Three.js (r158 or later)
- Three.js Line Addons (optional but recommended for better outline rendering):
  - LineSegments2
  - LineMaterial
  - LineSegmentsGeometry

## Performance Notes

- The fractal complexity increases exponentially with `maxDepth`
- For mobile devices, consider using `maxDepth: 10` or lower
- The background automatically disposes of geometry and materials to prevent memory leaks
- Rendering performance scales with screen resolution

## License

This project is open source and available under the MIT License.

## Contributing

Feel free to submit issues, feature requests, or pull requests to improve the BoxCurve background library.
