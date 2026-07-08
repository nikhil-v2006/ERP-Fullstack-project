const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const cloudinary = require('cloudinary').v2;

/**
 * Cloud Storage Controller
 * Supports both Mock Storage (for offline demo) and 
 * Real Cloudinary Storage (for production/online demo).
 */

// Configure Cloudinary if credentials exist in .env
if (process.env.CLOUDINARY_CLOUD_NAME) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET
  });
  console.log("Cloudinary Storage Integration Active");
}

const mockCloudUpload = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No file uploaded' });
    }

    // Using REAL Cloudinary if credentials are provided
    if (process.env.CLOUDINARY_CLOUD_NAME) {
      try {
        const result = await cloudinary.uploader.upload(req.file.path, {
          folder: 'erp_system_uploads',
          resource_type: 'auto'
        });
        
        return res.json({
          success: true,
          message: 'File uploaded to Real Cloud Storage (Cloudinary)',
          data: {
            id: result.public_id,
            url: result.secure_url,
            filename: req.file.originalname,
            format: result.format,
            size: req.file.size,
            provider: 'Cloudinary',
            uploaded_at: new Date().toISOString()
          }
        });
      } catch (cloudErr) {
        console.error('Cloudinary upload error:', cloudErr);
        // Fall back to mock on failure
      }
    }

    // Identify the file (Mock mode)
    const fileId = uuidv4();
    const extension = path.extname(req.file.originalname);
    const fileName = `${fileId}${extension}`;
    const mockCloudUrl = `https://mock-storage.erp-system.demo/uploads/${fileName}`;
    
    return res.json({
      success: true,
      message: 'File uploaded to Mock Cloud Storage (Local Simulation)',
      data: {
        id: fileId,
        url: mockCloudUrl,
        filename: req.file.originalname,
        mimetype: req.file.mimetype,
        size: req.file.size,
        provider: 'MockCloud',
        uploaded_at: new Date().toISOString()
      }
    });
  } catch (error) {
    console.error('Cloud Storage Upload Error:', error);
    return res.status(500).json({ message: 'Cloud storage upload failed' });
  }
};

const getMockCloudFiles = async (req, res) => {
  // Return some dummy cloud files
  const mockFiles = [
    {
      id: 'mock-1',
      name: 'System_Architecture_v1.pdf',
      url: 'https://cloud-storage.erp-system.demo/uploads/arch.pdf',
      category: 'System',
      size: '2.4 MB'
    },
    {
      id: 'mock-2',
      name: 'User_Manual_2024.docx',
      url: 'https://cloud-storage.erp-system.demo/uploads/manual.docx',
      category: 'Documentation',
      size: '1.1 MB'
    }
  ];
  return res.json(mockFiles);
};

module.exports = {
  mockCloudUpload,
  getMockCloudFiles
};
