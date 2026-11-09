/**
 * Shrinks an image in the browser before upload.
 *
 * Avatars are displayed at well under 100px, so sending a multi-megabyte camera photo
 * wastes the user's bandwidth and the database's space. Re-encoding also normalises the
 * format to one the API accepts and drops EXIF metadata along the way — which is worth
 * having, since phone photos carry GPS coordinates.
 *
 * Returns the original file untouched if the browser cannot decode it; the server
 * validates independently, so a passthrough is safe rather than silently broken.
 */
export async function downscaleImage(file: File, maxEdge = 256): Promise<File> {
  // PNG is kept for PNG sources so transparency survives; JPEG would flatten it onto
  // black. Everything else becomes JPEG, which is far smaller for photographs.
  const outputType = file.type === "image/png" ? "image/png" : "image/jpeg";

  try {
    const bitmap = await createImageBitmap(file);

    const scale = Math.min(1, maxEdge / Math.max(bitmap.width, bitmap.height));
    const width  = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));

    const canvas = document.createElement("canvas");
    canvas.width  = width;
    canvas.height = height;

    const context = canvas.getContext("2d");
    if (!context) return file;

    context.drawImage(bitmap, 0, 0, width, height);
    bitmap.close();

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, outputType, 0.85),
    );
    if (!blob) return file;

    const extension = outputType === "image/png" ? "png" : "jpg";
    return new File([blob], `avatar.${extension}`, { type: outputType });
  } catch {
    return file;
  }
}
