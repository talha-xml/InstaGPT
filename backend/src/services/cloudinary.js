
const cloudinary = require('cloudinary').v2;

const uploadToCloudinary = async (filePath) => {

    cloudinary.config({
        cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
        api_key: process.env.CLOUDINARY_API_KEY,
        api_secret: process.env.CLOUDINARY_API_SECRET
    });

    const result = await cloudinary.uploader.upload(filePath, {
        resource_type: 'auto',
        folder: 'instagpt/media'
    });

    if (!result?.secure_url) {
        throw new Error('Cloudinary did not return a secure media URL.');
    }

    return {
        mediaUrl: result.secure_url,
        publicId: result.public_id,
        mediaType: result.resource_type
    };
};

const deleteFromCloudinary = async (publicId, resourceType = 'image') => {
    if (!publicId) return null;

    cloudinary.config({
        cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
        api_key: process.env.CLOUDINARY_API_KEY,
        api_secret: process.env.CLOUDINARY_API_SECRET
    });

    return cloudinary.uploader.destroy(publicId, {
        resource_type: resourceType
    });
};

module.exports = uploadToCloudinary;
module.exports.deleteFromCloudinary = deleteFromCloudinary;
