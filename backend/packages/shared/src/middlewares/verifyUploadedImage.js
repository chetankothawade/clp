import fs from "fs/promises";

const isValidImageSignature = (buf) => {
  if (!buf || buf.length < 12) return false;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return true;
  if (
    buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47 &&
    buf[4] === 0x0d && buf[5] === 0x0a && buf[6] === 0x1a && buf[7] === 0x0a
  ) return true;
  if (
    buf[0] === 0x47 && buf[1] === 0x49 && buf[2] === 0x46 && buf[3] === 0x38 &&
    (buf[4] === 0x37 || buf[4] === 0x39) && buf[5] === 0x61
  ) return true;
  return false;
};

/**
 * Verifies the uploaded file's leading magic bytes match JPEG, PNG, or GIF signatures
 * rather than trusting client-supplied filename extensions or MIME headers, unlinking invalid files.
 *
 * @param {import("express").Request} req
 * @param {import("express").Response} res
 * @param {import("express").NextFunction} next
 */
export async function verifyUploadedImage(req, res, next) {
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
}
