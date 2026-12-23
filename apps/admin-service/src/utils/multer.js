import multer from 'multer';
import path from 'path';
import fs from 'fs';

const uploadDirectories = ['uploads/images', 'uploads/docs', 'uploads/editor', 'uploads/chat'];

// Ensure upload directories exist
uploadDirectories.forEach((dir) => {
    const targetDir = path.resolve(process.cwd(), dir);
    // eslint-disable-next-line security/detect-non-literal-fs-filename
    if (!fs.existsSync(targetDir)) fs.mkdirSync(targetDir, { recursive: true });
});

// Common storage function
const storage = (folder) => multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, folder);
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
        cb(null, uniqueSuffix + path.extname(file.originalname));
    }
});

// Image file filter
const imageFilter = (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif/;
    const extName = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimeType = file.mimetype.startsWith('image/');
    if (extName && mimeType) {
        cb(null, true);
    } else {
        cb(new Error('Only image files are allowed'));
    }
};

// Document file filter
const docFilter = (req, file, cb) => {
    const allowedTypes = /pdf|doc|docx/;
    const extName = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimeType = [
        'application/pdf',
        'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    ].includes(file.mimetype);
    if (extName && mimeType) {
        cb(null, true);
    } else {
        cb(new Error('Only PDF or DOC files are allowed'));
    }
};

// Mixed file filter (images + docs)
const mixedFilter = (req, file, cb) => {
    const imageTypes = /jpeg|jpg|png|gif/;
    const docTypes = /pdf|doc|docx/;
    const extName = path.extname(file.originalname).toLowerCase().substring(1); // remove dot
    const allowedDocMimes = [
        'application/pdf',
        'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    ];
    const isAllowedImage = imageTypes.test(extName) && file.mimetype.startsWith('image/');
    const isAllowedDoc = docTypes.test(extName) && allowedDocMimes.includes(file.mimetype);
    if (isAllowedImage || isAllowedDoc) {
        cb(null, true);
    } else {
        cb(new Error('Only image or document files are allowed'));
    }
};

// Editor file filter
const editorFilter = (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif/;
    const extName = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimeType = file.mimetype.startsWith('image/');
    if (extName && mimeType) {
        cb(null, true);
    } else {
        cb(new Error('Only image files are allowed'));
    }
};

// Chat file filter (images and documents only)
const chatFilter = (req, file, cb) => {
    mixedFilter(req, file, cb);
};

// Uploaders
export const uploadImage = multer({
    storage: storage('uploads/images'),
    fileFilter: imageFilter,
    limits: { fileSize: 5 * 1024 * 1024 }
});

export const uploadDoc = multer({
    storage: storage('uploads/docs'),
    fileFilter: docFilter,
    limits: { fileSize: 10 * 1024 * 1024 }
});

export const uploadMixed = multer({
    storage: storage('uploads'),
    fileFilter: mixedFilter,
    limits: { fileSize: 10 * 1024 * 1024 }
});

export const uploadEditor = multer({
    storage: storage('uploads/editor'),
    fileFilter: editorFilter,
    limits: { fileSize: 10 * 1024 * 1024 }
});

export const uploadChat = multer({
    storage: storage('uploads/chat'),
    fileFilter: chatFilter,
    limits: { fileSize: 20 * 1024 * 1024 }
});

export default { uploadImage, uploadDoc, uploadMixed, uploadEditor, uploadChat };
