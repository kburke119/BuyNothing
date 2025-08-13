const { v2: cloudinary } = require('cloudinary');

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

async function setupNamedTransformations() {
  console.log('🔧 Setting up Cloudinary named transformations...');
  
  try {
    // Create named transformations to standardize image sizes and reduce derived assets
    const transformations = [
      {
        name: 'card_thumb',
        transformation: [
          { width: 200, height: 200, crop: 'fit', quality: 'auto:good', fetch_format: 'auto' }
        ]
      },
      {
        name: 'card_medium', 
        transformation: [
          { width: 400, height: 400, crop: 'fit', quality: 'auto:good', fetch_format: 'auto' }
        ]
      },
      {
        name: 'card_large',
        transformation: [
          { width: 800, height: 800, crop: 'fit', quality: 'auto:good', fetch_format: 'auto' }
        ]
      }
    ];

    for (const trans of transformations) {
      try {
        await cloudinary.api.create_transformation(trans.name, {
          transformation: trans.transformation
        });
        console.log(`✅ Created transformation: ${trans.name}`);
      } catch (error) {
        if (error.error && error.error.message === 'already exists') {
          console.log(`⚠️ Transformation ${trans.name} already exists - skipping`);
        } else {
          console.error(`❌ Failed to create ${trans.name}:`, error.error?.message || error.message);
        }
      }
    }
    
    console.log('🎉 Named transformations setup complete!');
    
  } catch (error) {
    console.error('❌ Setup failed:', error);
    process.exit(1);
  }
}

if (require.main === module) {
  setupNamedTransformations();
}

module.exports = { setupNamedTransformations };