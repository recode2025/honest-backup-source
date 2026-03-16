/**
 * Security utility functions
 */

/**
 * Escapes HTML special characters to prevent XSS attacks
 * @param str - String to escape
 * @returns Escaped string safe for HTML output
 */
export function escapeHtml(str: string | null | undefined): string {
  if (!str) return '';
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

/**
 * Validates if a URL is safe for webhooks (not internal network)
 * @param url - URL to validate
 * @returns true if URL is safe
 */
export function isValidWebhookUrl(url: string): boolean {
  try {
    const parsed = new URL(url);

    // Only allow http/https protocols
    if (!['http:', 'https:'].includes(parsed.protocol)) {
      return false;
    }

    // Block localhost and private IP ranges
    const hostname = parsed.hostname.toLowerCase();

    // Block localhost
    if (hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '::1') {
      return false;
    }

    // Block private IP ranges (simplified check)
    if (
      hostname.startsWith('10.') ||
      hostname.startsWith('192.168.') ||
      hostname.match(/^172\.(1[6-9]|2[0-9]|3[0-1])\./)
    ) {
      return false;
    }

    // Block metadata service IPs
    if (hostname === '169.254.169.254') {
      return false;
    }

    return true;
  } catch {
    return false;
  }
}

/**
 * Allowed file extensions for uploads
 */
export const ALLOWED_FILE_EXTENSIONS = [
  // Images
  'jpg', 'jpeg', 'png', 'gif', 'webp', 'svg', 'bmp',
  // Documents
  'pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx',
  // CAD/Engineering
  'dwg', 'dxf', 'step', 'stp', 'iges', 'igs',
  // Archives
  'zip', 'rar', '7z',
  // Text
  'txt', 'csv'
];

/**
 * Maximum file size (50MB)
 */
export const MAX_FILE_SIZE = 50 * 1024 * 1024;

/**
 * Validates file upload
 * @param file - File to validate
 * @param maxSize - Maximum size in bytes (default 50MB)
 * @returns Error message if invalid, null if valid
 */
export function validateFileUpload(
  file: File,
  maxSize: number = MAX_FILE_SIZE
): string | null {
  // Check file size
  if (file.size > maxSize) {
    return `文件大小不能超过 ${Math.round(maxSize / 1024 / 1024)}MB`;
  }

  if (file.size === 0) {
    return '文件不能为空';
  }

  // Check file extension
  const ext = file.name.split('.').pop()?.toLowerCase();
  if (!ext || !ALLOWED_FILE_EXTENSIONS.includes(ext)) {
    return `不支持的文件类型。允许的类型: ${ALLOWED_FILE_EXTENSIONS.join(', ')}`;
  }

  return null;
}
