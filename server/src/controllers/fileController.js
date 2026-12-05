import {
  createSignedDownloadUrl,
  deleteUserFile,
  getUserStorageStats,
  listUserFiles,
  uploadFileToCloud,
} from '../services/storageService.js';

export const uploadFile = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No file provided. Please attach a file using the "file" field.',
      });
    }

    const savedFile = await uploadFileToCloud(req.user.id, req.file);

    return res.status(201).json({
      success: true,
      message: 'File uploaded securely to cloud storage.',
      file: savedFile,
    });
  } catch (error) {
    next(error);
  }
};

export const getFiles = async (req, res, next) => {
  try {
    const { search = '', category = 'all', sort = 'newest' } = req.query;
    const files = await listUserFiles(req.user.id, { search, category, sort });

    return res.status(200).json({
      success: true,
      count: files.length,
      files,
    });
  } catch (error) {
    next(error);
  }
};

export const downloadFile = async (req, res, next) => {
  try {
    const { id } = req.params;
    const result = await createSignedDownloadUrl(req.user.id, id);

    return res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    next(error);
  }
};

export const removeFile = async (req, res, next) => {
  try {
    const { id } = req.params;
    const deleted = await deleteUserFile(req.user.id, id);

    return res.status(200).json({
      success: true,
      message: `"${deleted.fileName}" deleted permanently.`,
      deleted,
    });
  } catch (error) {
    next(error);
  }
};

export const getStats = async (req, res, next) => {
  try {
    const stats = await getUserStorageStats(req.user.id);

    return res.status(200).json({
      success: true,
      stats,
    });
  } catch (error) {
    next(error);
  }
};
