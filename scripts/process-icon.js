const sharp = require('sharp');
const path = require('path');
const fs = require('fs');

async function processIcon() {
  const inputPath = path.join(__dirname, '../public/logo/logo.png');
  const outputPath = path.join(__dirname, '../public/logo/logo-processed.png');

  try {
    // Get image metadata
    const metadata = await sharp(inputPath).metadata();
    console.log('Original size:', metadata.width, 'x', metadata.height);

    // Trim whitespace, then resize to fill a 512x512 canvas with padding
    await sharp(inputPath)
      .trim() // Remove whitespace around the image
      .resize(460, 460, { // Make the icon larger (90% of 512)
        fit: 'contain',
        background: { r: 0, g: 0, b: 0, alpha: 0 }
      })
      .extend({
        top: 26,
        bottom: 26,
        left: 26,
        right: 26,
        background: { r: 0, g: 0, b: 0, alpha: 0 }
      })
      .png()
      .toFile(outputPath);

    console.log('Processed icon saved to:', outputPath);

    // Verify the output
    const outputMeta = await sharp(outputPath).metadata();
    console.log('Output size:', outputMeta.width, 'x', outputMeta.height);

  } catch (err) {
    console.error('Error processing icon:', err);
    process.exit(1);
  }
}

processIcon();
