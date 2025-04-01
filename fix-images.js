const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');

// MongoDB connection URI
const MONGODB_URI = 'mongodb://localhost:27017/certcop';

// Define AppSetting schema
const AppSettingSchema = new mongoose.Schema({
  category: { type: String, required: true, unique: true },
  settings: { type: mongoose.Schema.Types.Mixed, required: true },
  updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });

// Main function
async function main() {
  try {
    // Connect to MongoDB
    await mongoose.connect(MONGODB_URI);
    console.log('Connected to MongoDB');
    
    // Create model
    const AppSetting = mongoose.model('AppSetting', AppSettingSchema);
    
    // Get landing page settings
    const landingPage = await AppSetting.findOne({ category: 'landingPage' });
    console.log('Current settings:', landingPage ? 'Found' : 'Not found');
    
    if (landingPage && landingPage.settings) {
      console.log('Current appearance settings:');
      console.log('Logo URL:', landingPage.settings.appearance?.logoUrl || 'Not set');
      console.log('Hero Image URL:', landingPage.settings.appearance?.heroImageUrl || 'Not set');
    }
    
    // Get list of files in the uploads directory
    const uploadsDir = path.join(process.cwd(), 'public/uploads');
    const files = fs.readdirSync(uploadsDir);
    
    console.log('\nFiles in uploads directory:');
    files.forEach(file => console.log(`- ${file}`));
    
    // Find latest images based on naming pattern and timestamp
    let logoFile = null;
    let heroFile = null;
    
    // Get all files with their stats
    const fileStats = files.map(file => {
      const fullPath = path.join(uploadsDir, file);
      const stats = fs.statSync(fullPath);
      return {
        name: file,
        path: `/uploads/${file}`,
        size: stats.size,
        mtime: stats.mtime,
        timestamp: parseInt(file.split('-')[0]) || 0
      };
    });
    
    // Sort by timestamp (newest first)
    fileStats.sort((a, b) => b.timestamp - a.timestamp);
    
    console.log('\nLatest files by timestamp:');
    fileStats.slice(0, 5).forEach(file => console.log(`- ${file.name} (${file.timestamp})`));
    
    // Find the most recent logo and hero images
    for (const file of fileStats) {
      if (file.name.includes('ssl-certificate') && !logoFile) {
        logoFile = file;
        console.log(`\nSelected logo file: ${file.name} (${file.timestamp})`);
      } else if (file.name.includes('Dashboards') && !heroFile) {
        heroFile = file;
        console.log(`\nSelected hero file: ${file.name} (${file.timestamp})`);
      }
      
      // Break once we've found both
      if (logoFile && heroFile) break;
    }
    
    console.log('\nSelected files:');
    console.log('Logo:', logoFile ? logoFile.path : 'None found');
    console.log('Hero:', heroFile ? heroFile.path : 'None found');
    
    // Update settings if images were found
    if (landingPage && (logoFile || heroFile)) {
      // Ensure appearance object exists
      if (!landingPage.settings.appearance) {
        landingPage.settings.appearance = {};
      }
      
      // Update image paths
      if (logoFile) {
        landingPage.settings.appearance.logoUrl = logoFile.path;
      }
      
      if (heroFile) {
        landingPage.settings.appearance.heroImageUrl = heroFile.path;
      }
      
      // Save changes
      await landingPage.save();
      console.log('\nUpdated landing page settings with correct image paths');
      
      console.log('New settings:');
      console.log('Logo URL:', landingPage.settings.appearance.logoUrl);
      console.log('Hero Image URL:', landingPage.settings.appearance.heroImageUrl);
    }
    
    // Create a test HTML file to verify the images
    const testHtmlPath = path.join(process.cwd(), 'public/image-test-updated.html');
    const logoUrl = landingPage?.settings?.appearance?.logoUrl || '';
    const heroUrl = landingPage?.settings?.appearance?.heroImageUrl || '';
    
    const testHtml = `
<!DOCTYPE html>
<html>
<head>
  <title>Updated Image Test</title>
  <style>
    body { font-family: Arial, sans-serif; max-width: 800px; margin: 0 auto; padding: 20px; }
    img { max-width: 100%; height: auto; border: 1px solid #ccc; margin: 10px 0; padding: 5px; }
    .image-box { margin-bottom: 20px; border: 1px solid #ddd; padding: 10px; }
  </style>
</head>
<body>
  <h1>Image Test Page</h1>
  <p>This page shows the current images in the database and whether they load correctly.</p>
  
  <div class="image-box">
    <h2>Logo Image</h2>
    <p>Path: ${logoUrl}</p>
    <img src="${logoUrl}" alt="Logo" style="max-height: 100px;">
  </div>
  
  <div class="image-box">
    <h2>Hero Image</h2>
    <p>Path: ${heroUrl}</p>
    <img src="${heroUrl}" alt="Hero Image">
  </div>
  
  <h2>All Uploaded Images</h2>
  ${files.map(file => `
    <div class="image-box">
      <h3>${file}</h3>
      <p>Path: /uploads/${file}</p>
      <img src="/uploads/${file}" alt="${file}" style="max-height: 200px;">
    </div>
  `).join('')}
</body>
</html>
`;
    
    fs.writeFileSync(testHtmlPath, testHtml);
    console.log(`\nCreated test HTML file at: ${testHtmlPath}`);
    console.log('Visit http://192.168.200.137:3000/image-test-updated.html to view the images');
    
  } catch (error) {
    console.error('Error:', error);
  } finally {
    // Close the connection
    await mongoose.disconnect();
    console.log('Disconnected from MongoDB');
  }
}

// Run the main function
main().catch(console.error);