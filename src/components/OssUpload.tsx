'use client';

import { Upload, Button, message, Select, Input, Space } from 'antd';
import { UploadOutlined, SettingOutlined } from '@ant-design/icons';
import type { UploadProps } from 'antd';
import { useState, useEffect } from 'react';

interface OssUploadProps {
  value?: string;
  onChange?: (url: string) => void;
  maxCount?: number;
  accept?: string;
  allowedExtensions?: string[];
  allowedMimePrefixes?: string[];
  listType?: UploadProps['listType'];
  onFileMetaChange?: (meta: { url: string; name: string; type: string }) => void;
  scope?: 'public' | 'private';
  showStyleConfig?: boolean;
}

export default function OssUpload({
  value,
  onChange,
  maxCount = 1,
  accept,
  allowedExtensions,
  allowedMimePrefixes,
  listType = 'picture',
  onFileMetaChange,
  scope = 'private',
  showStyleConfig = false,
}: OssUploadProps) {
  const [loading, setLoading] = useState(false);
  const [style, setStyle] = useState<string>('');
  
  // Sync style from value on mount or update
  useEffect(() => {
    if (!showStyleConfig) return;

    if (value) {
        // Try to parse style from URL: filename.ext-style
        const lastDotIndex = value.lastIndexOf('.');
        if (lastDotIndex > 0) {
            const afterDot = value.substring(lastDotIndex);
            const dashIndex = afterDot.indexOf('-');
            if (dashIndex !== -1) {
                const extractedStyle = afterDot.substring(dashIndex + 1);
                // Only set if it matches one of our expected styles or looks like a style
                // For now, we trust the suffix
                setStyle(extractedStyle);
                return;
            }
        }
    }
    // If no style found or no value, reset style (unless we want to persist user selection? No, value is source of truth)
    setStyle('');
  }, [value, showStyleConfig]);

  // Extract base URL and style from value if exists
  // e.g. "url-style" or "url?x-oss-process=style/xxx"
  // For simplicity, we just append -style to the URL when saving
  
  const handleStyleChange = (newStyle: string) => {
      setStyle(newStyle);
      if (value && onChange) {
          // If value already has a style (ends with -something), remove it first
          // This is a simplistic approach assuming styles are appended with '-'
          // We need to be careful not to corrupt the base URL
          
          // Heuristic: If we just uploaded, value is the base URL.
          // If we are editing, value might already have style.
          
          let baseUrl = value;
          // Check if value matches our known pattern (uuid_filename.ext)
          // And if it has a hyphen after the extension
          // Actually, let's just assume the user wants to append the style to the current base
          
          // But wait, if we keep appending, it breaks.
          // We should ideally store the base URL and style separately, but the form usually expects a single string.
          // Let's try to strip existing style if possible.
          
          // If the URL contains a style separator we just added
          if (baseUrl.includes('-') && !baseUrl.includes('/')) {
              // This logic is flawed for full URLs.
          }
          
          // Better approach: When style changes, we don't update the value immediately unless we are sure.
          // Instead, let's just provide the style to the parent or update the value by appending/replacing.
          
          // Let's assume the value passed in `value` is the FINAL url.
          // We need to find where the style part starts.
          // Since we use '-' as separator, it's tricky if filename has '-'.
          // But our filenames are timestamp_random.ext. 
          // So usually they don't have extra '-' unless we added them.
          
          // Let's rely on the user to re-upload if they want to change base image,
          // OR we just append style to the *base* image.
          
          // We can't easily know the base image from just `value` if it already has style.
          // So let's just append the style to the *newly uploaded* image URL in customRequest.
          // For existing images, we might not support changing style easily without re-upload or complex parsing.
          
          // However, the user asked to "use styles in backend".
          // Let's just allow appending a suffix to the uploaded URL.
          
          if (baseUrl) {
               // Try to remove previous style suffix if we can identify it?
               // Maybe too complex.
               // Let's just append the new style to the *current* value, 
               // assuming the user knows what they are doing or it's a fresh upload.
               
               // Actually, if we just uploaded, `value` is fresh.
               // If we select style, we want to update `value` to `value-style`.
               
               // Let's strip any existing style suffix first?
               // Assuming standard styles don't have dots, and extensions do.
               // image.jpg-small
               const lastDotIndex = baseUrl.lastIndexOf('.');
               if (lastDotIndex > 0) {
                   const afterDot = baseUrl.substring(lastDotIndex);
                   // .jpg-small
                   if (afterDot.includes('-')) {
                       baseUrl = baseUrl.substring(0, lastDotIndex + afterDot.indexOf('-'));
                   }
               }
               
               const newValue = newStyle ? `${baseUrl}-${newStyle}` : baseUrl;
               onChange(newValue);
          }
      }
  };

  const customRequest: UploadProps['customRequest'] = async ({ file, onSuccess, onError }) => {
    setLoading(true);
    try {
      // Use Proxy Upload Route
      const formData = new FormData();
      formData.append('file', file as File);
      formData.append('scope', scope);

      const res = await fetch('/api/oss/upload', {
        method: 'POST',
        body: formData,
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Upload failed');
      }

      let finalUrl = data.url;
      if (style) {
          finalUrl = `${finalUrl}-${style}`;
      }

      if (onSuccess) {
        onSuccess(finalUrl);
      }
      if (onChange) {
        onChange(finalUrl);
      }
      if (onFileMetaChange) {
        onFileMetaChange({ url: finalUrl, name: (file as File).name, type: (file as File).type || '' });
      }
      message.success(`${(file as File).name} uploaded successfully`);
    } catch (error) {
      if (onError) {
        onError(error as Error);
      }
      message.error(`${(file as File).name} upload failed.`);
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const normalizedExtensions = (allowedExtensions || []).map(ext => ext.replace('.', '').toLowerCase());
  const mimePrefixes = allowedMimePrefixes ?? ['image/'];

  const getFileName = (url?: string) => {
      if (!url) return 'file';
      try {
          // Remove query params if any
          const cleanUrl = url.split('?')[0];
          // Get last part of path
          const filename = cleanUrl.split('/').pop() || 'file';
          return filename;
      } catch {
          return 'file';
      }
  };

  const props: UploadProps = {
    name: 'file',
    customRequest,
    maxCount,
    listType,
    accept,
    defaultFileList: value ? [{ uid: '-1', name: getFileName(value), status: 'done', url: value }] : [],
    // Update file list when value changes (e.g. initial load)
    fileList: value ? [{ uid: '-1', name: getFileName(value), status: 'done', url: value }] : [],
    onChange: (info) => {
        // Handle file list changes if needed, but customRequest handles the main logic
        if (info.file.status === 'removed' && onChange) {
            onChange('');
        }
    },
    beforeUpload: (file) => {
      const extension = file.name.split('.').pop()?.toLowerCase() || '';
      const isMimeAllowed = mimePrefixes.some(prefix => file.type.startsWith(prefix));
      const isExtAllowed = normalizedExtensions.length > 0 ? normalizedExtensions.includes(extension) : false;
      const isAllowed = isMimeAllowed || isExtAllowed;
      if (!isAllowed) {
        message.error(`${file.name} is not an allowed file type`);
      }
      return isAllowed || Upload.LIST_IGNORE;
    },
  };

  return (
    <div className="flex flex-col gap-2">
      <Upload {...props}>
        {(!value || maxCount > 1) && (
          <Button icon={<UploadOutlined />} loading={loading}>
            Click to Upload
          </Button>
        )}
      </Upload>
      
      {showStyleConfig && value && (
          <div className="flex items-center gap-2 bg-gray-50 p-2 rounded border border-gray-200">
              <SettingOutlined className="text-gray-400" />
              <span className="text-xs text-gray-500 whitespace-nowrap">图片样式:</span>
              <Select 
                size="small" 
                className="w-32" 
                placeholder="原图"
                allowClear
                value={style}
                onChange={handleStyleChange}
                options={[
                    { label: '原图', value: '' },
                    { label: '小图 (small)', value: 'small' },
                    { label: '中图 (medium)', value: 'medium' },
                    { label: '大图 (large)', value: 'large' },
                    { label: '缩略图 (thumb)', value: 'thumb' },
                    { label: 'webp', value: 'webp' },
                ]}
              />
              <span className="text-xs text-gray-400">
                  (后缀: -{style || 'none'})
              </span>
          </div>
      )}
    </div>
  );
}
