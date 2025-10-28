import * as turf from '@turf/turf';
import fs from 'fs';
import path from 'path';

// Define the color palette
const colors = ['#74b9ff', '#55efc4', '#ffeaa7', '#fab1a0', '#a29bfe'];

// Read the GeoJSON file
const inputPath = path.join(process.cwd(), 'public', 'ok_zctas.json');
const outputPath = path.join(process.cwd(), 'public', 'ok_zctas_colored.json');

console.log('Reading GeoJSON file...');
const data = JSON.parse(fs.readFileSync(inputPath, 'utf-8'));
const features = data.features;

console.log(`Processing ${features.length} ZIP code features...`);

// Build adjacency graph with optimization
console.log('Building adjacency graph...');
const neighbors: Set<number>[] = features.map(() => new Set<number>());

// Pre-compute bounding boxes for faster filtering
console.log('Computing bounding boxes...');
const bboxes = features.map(f => turf.bbox(f));

for (let i = 0; i < features.length; i++) {
  if (i % 10 === 0) {
    console.log(`  Checking adjacency for feature ${i + 1}/${features.length}`);
  }
  
  for (let j = i + 1; j < features.length; j++) {
    try {
      // First, quick bounding box overlap check
      const bbox1 = bboxes[i];
      const bbox2 = bboxes[j];
      
      // Check if bounding boxes overlap or touch
      const overlaps = !(
        bbox1[2] < bbox2[0] || // bbox1 is left of bbox2
        bbox1[0] > bbox2[2] || // bbox1 is right of bbox2
        bbox1[3] < bbox2[1] || // bbox1 is below bbox2
        bbox1[1] > bbox2[3]    // bbox1 is above bbox2
      );
      
      if (!overlaps) {
        continue; // Skip expensive geometry check
      }
      
      // Only do expensive geometry check if bboxes overlap
      if (turf.booleanTouches(features[i], features[j])) {
        neighbors[i].add(j);
        neighbors[j].add(i);
      }
    } catch (error) {
      // Some polygons might have issues, skip them
      // Don't warn for every error as it clutters output
    }
  }
}

console.log('Applying greedy coloring algorithm...');

// Greedy coloring algorithm
const colorIndex = new Array(features.length).fill(-1);

for (let i = 0; i < features.length; i++) {
  // Get colors used by neighbors
  const usedColors = new Set<number>();
  for (const neighbor of neighbors[i]) {
    if (colorIndex[neighbor] !== -1) {
      usedColors.add(colorIndex[neighbor]);
    }
  }
  
  // Find the first available color
  let selectedColor = 0;
  while (usedColors.has(selectedColor) && selectedColor < colors.length) {
    selectedColor++;
  }
  
  // If all colors are used, just use the first one (shouldn't happen with 5 colors)
  if (selectedColor >= colors.length) {
    console.warn(`Warning: All ${colors.length} colors used for feature ${i}, using color 0`);
    selectedColor = 0;
  }
  
  colorIndex[i] = selectedColor;
  features[i].properties.color = colors[selectedColor];
}

// Write the colored GeoJSON
console.log('Writing colored GeoJSON file...');
const outputData = {
  type: 'FeatureCollection',
  features: features
};

fs.writeFileSync(outputPath, JSON.stringify(outputData, null, 2));

console.log('✅ Successfully created ok_zctas_colored.json');

// Print statistics
const colorCounts = new Array(colors.length).fill(0);
colorIndex.forEach(c => colorCounts[c]++);
console.log('\nColor distribution:');
colors.forEach((color, idx) => {
  console.log(`  ${color}: ${colorCounts[idx]} ZIP codes`);
});

