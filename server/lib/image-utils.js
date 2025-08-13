/**
 * Image Utilities for Production Deployment
 * Handles image optimization and responsive delivery
 */

/**
 * Generate responsive image URLs for different screen sizes
 * Works with both Cloudinary and local optimized images
 */
function generateResponsiveImageUrls(basePath, useCloudinary = false) {
  if (useCloudinary && process.env.CLOUDINARY_CLOUD_NAME) {
    // Cloudinary transformation URLs with named transformations to reduce derived assets
    const cloudinaryBaseUrl = `https://res.cloudinary.com/${process.env.CLOUDINARY_CLOUD_NAME}/image/upload`;
    const publicId = basePath.replace('/midjourney-images/', 'justbuynothing/').replace('.png', '');
    
    return {
      thumbnail: `${cloudinaryBaseUrl}/t_card_thumb/${publicId}`,
      medium: `${cloudinaryBaseUrl}/t_card_medium/${publicId}`,
      large: `${cloudinaryBaseUrl}/t_card_large/${publicId}`,
      original: `${cloudinaryBaseUrl}/q_auto,f_auto/${publicId}`
    };
  } else {
    // Local optimized images
    const optimizedPath = basePath.replace('/midjourney-images/', '/optimized-images/').replace('.png', '.webp');
    
    return {
      thumbnail: optimizedPath.replace('.webp', '-thumb.webp'),
      medium: optimizedPath.replace('.webp', '-medium.webp'),
      large: optimizedPath.replace('.webp', '-large.webp'),
      original: optimizedPath
    };
  }
}

/**
 * Get optimal image URL based on viewport/context
 */
function getOptimalImageUrl(imagePath, context = 'card') {
  const urls = generateResponsiveImageUrls(imagePath, process.env.NODE_ENV === 'production');
  
  switch (context) {
    case 'thumbnail':
    case 'cart':
      return urls.thumbnail;
    case 'card':
    case 'list':
      return urls.medium;
    case 'detail':
    case 'hero':
      return urls.large;
    default:
      return urls.original;
  }
}

/**
 * Generate picture element with multiple sources for optimal loading
 */
function generatePictureElement(imagePath, alt, className = '', context = 'card') {
  const urls = generateResponsiveImageUrls(imagePath, process.env.NODE_ENV === 'production');
  
  return `
    <picture>
      <source media="(max-width: 480px)" srcset="${urls.thumbnail}">
      <source media="(max-width: 768px)" srcset="${urls.medium}">
      <source media="(min-width: 769px)" srcset="${urls.large}">
      <img 
        src="${urls.medium}" 
        alt="${alt}" 
        class="${className}"
        loading="lazy"
        decoding="async"
      >
    </picture>
  `;
}

/**
 * Preload critical images for better performance
 */
function generateImagePreloads(criticalImages) {
  return criticalImages.map(imagePath => {
    const url = getOptimalImageUrl(imagePath, 'hero');
    return `<link rel="preload" as="image" href="${url}">`;
  }).join('\n');
}

module.exports = {
  generateResponsiveImageUrls,
  getOptimalImageUrl,
  generatePictureElement,
  generateImagePreloads
};