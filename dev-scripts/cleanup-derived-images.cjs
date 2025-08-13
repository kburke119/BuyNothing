const { v2: cloudinary } = require('cloudinary');

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

async function cleanupDerivedImages() {
  console.log('🧹 Cleaning up unused derived images...');
  
  try {
    // Delete all derived resources for unused transformations
    // This helps free up storage space
    const unusedTransformations = [
      'w_200,h_200,c_fit',
      'w_400,h_400,c_fit', 
      'w_800,h_800,c_fit',
      'w_400,h_400,c_fill' // From old sync script
    ];

    for (const transformation of unusedTransformations) {
      try {
        await cloudinary.api.delete_derived_resources_by_transformation(transformation, {
          resource_type: 'image'
        });
        console.log(`✅ Cleaned up derived images for: ${transformation}`);
      } catch (error) {
        if (error.error?.message?.includes('No derived resources found')) {
          console.log(`⚠️ No derived resources found for: ${transformation}`);
        } else {
          console.error(`❌ Failed to cleanup ${transformation}:`, error.error?.message || error.message);
        }
      }
    }
    
    console.log('🎉 Cleanup complete!');
    
  } catch (error) {
    console.error('❌ Cleanup failed:', error);
    process.exit(1);
  }
}

if (require.main === module) {
  cleanupDerivedImages();
}

module.exports = { cleanupDerivedImages };