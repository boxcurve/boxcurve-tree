// Initialize when the document is ready
document.addEventListener('DOMContentLoaded', function() {
  // Make sure body has white background and scrollable height
  document.body.style.background = '#ffffff';
  document.body.style.margin = '0';
  document.body.style.padding = '0';
  document.body.style.minHeight = '500vh';
  
  // Initialize the Q5 Boxcurve Tree
  initializeBoxcurveTree();
});
