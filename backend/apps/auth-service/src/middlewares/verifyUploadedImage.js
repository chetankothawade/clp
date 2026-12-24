import fs from "fs/promises";

const isValidImageSignature = (buf) => {
  if (!buf || buf.length < 12) return false;
  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return true;
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return true;
  }
  // GIF87a / GIF89a: 47 49 46 38 37|39 61
  if (
    buf[0] === 0x47 &&
    buf[1] === 0x49 &&
    buf[2] === 0x46 &&
    buf[3] === 0x38 &&
    (buf[4] === 0x37 || buf[4] === 0x39) &&
    buf[5] === 0x61
  ) {
    return true;
  }
  return false;
};

export const verifyUploadedImage = async (req, res, next) => {
  if (!req.file?.path) return next();

  let handle;
  try {
    // eslint-disable-next-line security/detect-non-literal-fs-filename
    handle = await fs.open(req.file.path, "r");
    const buffer = Buffer.alloc(12);
    const { bytesRead } = await handle.read(buffer, 0, 12, 0);
    await handle.close();
    handle = null;

    if (!isValidImageSignature(buffer.subarray(0, bytesRead))) {
      // eslint-disable-next-line security/detect-non-literal-fs-filename
      await fs.unlink(req.file.path).catch(() => {});
      return res.status(422).json({
        success: false,
        message: "Only valid JPEG, PNG, or GIF image files are allowed",
        ...(req.id ? { requestId: req.id } : {}),
      });
    }
    return next();
  } catch (error) {
    if (handle) await handle.close().catch(() => {});
    // eslint-disable-next-line security/detect-non-literal-fs-filename
    await fs.unlink(req.file.path).catch(() => {});
    return next(error);
  }
};

export default verifyUploadedImage;
