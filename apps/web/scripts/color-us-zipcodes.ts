import fs from 'fs';
import path from 'path';

// Define the 10-color palette
const colors = [
  '#74b9ff', '#55efc4', '#ffeaa7', '#fab1a0', '#a29bfe',
  '#fd79a8', '#fdcb6e', '#6c5ce7', '#00b894', '#ff7675'
];

// Simple hash function for consistent color assignment
function hashString(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // Convert to 32-bit integer
  }
  return Math.abs(hash);
}

// Read the GeoJSON file
const inputPath = path.join(process.cwd(), 'public', 'tl_2025_us_zcta520.json');
const outputPath = path.join(process.cwd(), 'public', 'us_zctas_colored.json');

console.log('Reading US ZIP codes GeoJSON file...');
console.log(`Input: ${inputPath}`);

const data = JSON.parse(fs.readFileSync(inputPath, 'utf-8'));
const features = data.features;

console.log(`Processing ${features.length} ZIP code features...`);

// Apply hash-based coloring - instant operation
console.log('Applying hash-based coloring...');

const colorCounts = new Array(colors.length).fill(0);

for (const feature of features) {
  // Get the ZIP code (ZCTA) from properties
  const zcta = feature.properties.ZCTA5CE20 || feature.properties.ZCTA5CE || feature.properties.GEOID20 || feature.properties.GEOID;
  
  if (!zcta) {
    console.warn('Warning: Feature missing ZCTA identifier', feature.properties);
    feature.properties.color = colors[0];
    colorCounts[0]++;
    continue;
  }
  
  // Hash the ZCTA code to get a consistent color
  const hash = hashString(String(zcta));
  const colorIndex = hash % colors.length;
  
  feature.properties.color = colors[colorIndex];
  colorCounts[colorIndex]++;
}

// Write the colored GeoJSON
console.log('Writing colored GeoJSON file...');
console.log(`Output: ${outputPath}`);

const outputData = {
  type: 'FeatureCollection',
  features: features
};

fs.writeFileSync(outputPath, JSON.stringify(outputData));

console.log('✅ Successfully created us_zctas_colored.json');

// Print statistics
console.log('\nColor distribution:');
colors.forEach((color, idx) => {
  const percentage = ((colorCounts[idx] / features.length) * 100).toFixed(1);
  console.log(`  ${color}: ${colorCounts[idx]} ZIP codes (${percentage}%)`);
});

console.log(`\nTotal features: ${features.length}`);
console.log('\n📝 Next step: Run tippecanoe to convert to PMTiles:');
console.log('  npm run generate-tiles');

