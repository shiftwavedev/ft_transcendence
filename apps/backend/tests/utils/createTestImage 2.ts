/**
 * @brief Create a minimal valid JPEG test image for avatar upload tests
 * @since 2026-01-28
 *
 * This creates a tiny 1x1 pixel JPEG image that is valid enough for testing.
 * The image data is a minimal JPEG structure that will pass MIME validation.
 */
export function createTestJpegBuffer(): Buffer {
  // Minimal valid JPEG: 1x1 pixel red image
  // JPEG structure: SOI (Start of Image), APP0, SOF0 (Start of Frame), SOS (Start of Scan), EOI (End of Image)
  const jpegData = Buffer.from([
    0xff,
    0xd8, // SOI (Start of Image)
    0xff,
    0xe0, // APP0 marker
    0x00,
    0x10, // APP0 length (16 bytes)
    0x4a,
    0x46,
    0x49,
    0x46,
    0x00, // JFIF identifier
    0x01,
    0x01, // JFIF version 1.1
    0x00, // Density units (0 = no units)
    0x00,
    0x01, // X density = 1
    0x00,
    0x01, // Y density = 1
    0x00,
    0x00, // Thumbnail width and height (no thumbnail)
    0xff,
    0xdb, // DQT (Define Quantization Table)
    0x00,
    0x43, // DQT length
    0x00, // Table ID
    // Quantization table (64 bytes, simplified)
    ...Array(64).fill(0x10),
    0xff,
    0xc0, // SOF0 (Start of Frame - Baseline DCT)
    0x00,
    0x0b, // SOF0 length
    0x08, // Data precision (8 bits)
    0x00,
    0x01, // Image height = 1
    0x00,
    0x01, // Image width = 1
    0x01, // Number of components (1 = grayscale)
    0x01,
    0x11,
    0x00, // Component 1: ID=1, sampling=1x1, quantization table=0
    0xff,
    0xc4, // DHT (Define Huffman Table)
    0x00,
    0x1f, // DHT length
    0x00, // Table class and ID
    ...Array(16).fill(0x00), // Number of codes of each length (simplified)
    ...Array(12).fill(0x00), // Huffman values
    0xff,
    0xda, // SOS (Start of Scan)
    0x00,
    0x08, // SOS length
    0x01, // Number of components
    0x01,
    0x00, // Component 1: ID=1, Huffman tables=0
    0x00,
    0x3f,
    0x00, // Spectral selection and successive approximation
    0x00, // Minimal compressed data
    0xff,
    0xd9, // EOI (End of Image)
  ]);

  return jpegData;
}

/**
 * @brief Create a minimal valid PNG test image for avatar upload tests
 * @since 2026-01-28
 */
export function createTestPngBuffer(): Buffer {
  // Minimal valid PNG: 1x1 pixel transparent image
  const pngData = Buffer.from([
    0x89,
    0x50,
    0x4e,
    0x47,
    0x0d,
    0x0a,
    0x1a,
    0x0a, // PNG signature
    0x00,
    0x00,
    0x00,
    0x0d, // IHDR chunk length
    0x49,
    0x48,
    0x44,
    0x52, // IHDR chunk type
    0x00,
    0x00,
    0x00,
    0x01, // Width = 1
    0x00,
    0x00,
    0x00,
    0x01, // Height = 1
    0x08,
    0x06,
    0x00,
    0x00,
    0x00, // Bit depth=8, color type=6 (RGBA), compression=0, filter=0, interlace=0
    0x1f,
    0x15,
    0xc4,
    0x89, // IHDR CRC
    0x00,
    0x00,
    0x00,
    0x0a, // IDAT chunk length
    0x49,
    0x44,
    0x41,
    0x54, // IDAT chunk type
    0x78,
    0x9c,
    0x62,
    0x00,
    0x01,
    0x00,
    0x00,
    0x05,
    0x00,
    0x01, // Compressed data (1 transparent pixel)
    0x0d,
    0x0a,
    0x2d,
    0xb4, // IDAT CRC
    0x00,
    0x00,
    0x00,
    0x00, // IEND chunk length
    0x49,
    0x45,
    0x4e,
    0x44, // IEND chunk type
    0xae,
    0x42,
    0x60,
    0x82, // IEND CRC
  ]);

  return pngData;
}
