'use client';

import { Upload, Button, message, Select } from 'antd';
import { UploadOutlined, SettingOutlined } from '@ant-design/icons';
import type { UploadFile, UploadProps } from 'antd';
import { useState, useEffect } from 'react';

import { useTranslations } from 'next-intl';

interface OssUploadProps {
  value?: string | string[];
  onChange?: (url: string | string[]) => void;
  maxCount?: number;
  accept?: string;
  allowedExtensions?: string[];
  allowedMimePrefixes?: string[];
  listType?: UploadProps['listType'];
  onFileMetaChange?: (meta: { url: string; name: string; type: string }) => void;
  onFilesChange?: (files: { url: string; name: string; type: string }[]) => void;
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
  onFilesChange,
  scope = 'private',
  showStyleConfig = false,
}: OssUploadProps) {
  const t = useTranslations('Components.OssUpload');
  const [loading, setLoading] = useState(false);
  const [style, setStyle] = useState<string>('');
  const [internalFileList, setInternalFileList] = useState<NonNullable<UploadProps['fileList']>>([]);

  const isControlled = value !== undefined;
  
  // Sync internalFileList with value
  useEffect(() => {
    if (!isControlled) return;

    // Convert value to array of URLs
    const valueUrls = value ? (Array.isArray(value) ? value : [value]) : [];
    
    // Get current done URLs from internal list
    const currentUrls = internalFileList
        .filter(f => f.status === 'done' && f.url)
        .map(f => f.url);

    // Check equality
    const isSame = valueUrls.length === currentUrls.length && 
                   valueUrls.every((u, i) => u === currentUrls[i]);

    if (!isSame) {
        // Rebuild fileList, trying to preserve existing file objects for metadata
        const newFileList = valueUrls.map((url, index) => {
            const existingFile = internalFileList.find(f => f.url === url);
            if (existingFile) {
                return existingFile;
            }
            return {
                uid: `-${index}-${Date.now()}`,
                name: getFileName(url),
                status: 'done',
                url: url,
            } as UploadFile;
        });
        setInternalFileList(newFileList);
    }
  }, [value, isControlled]); // We purposefully exclude internalFileList to avoid loops, as we only care about responding to value changes

  // Sync style from value on mount or update (Only for single file mode)
  useEffect(() => {
    if (!showStyleConfig || maxCount > 1) return;

    if (typeof value === 'string' && value) {
        // Try to parse style from URL: filename.ext-style
        const lastDotIndex = value.lastIndexOf('.');
        if (lastDotIndex > 0) {
            const afterDot = value.substring(lastDotIndex);
            const dashIndex = afterDot.indexOf('-');
            if (dashIndex !== -1) {
                const extractedStyle = afterDot.substring(dashIndex + 1);
                setStyle(extractedStyle);
                return;
            }
        }
    }
    setStyle('');
  }, [value, showStyleConfig, maxCount]);
  
  const handleStyleChange = (newStyle: string) => {
      setStyle(newStyle);
      if (typeof value === 'string' && value && onChange) {
          let baseUrl = value;
          const lastDotIndex = baseUrl.lastIndexOf('.');
          if (lastDotIndex > 0) {
              const afterDot = baseUrl.substring(lastDotIndex);
              if (afterDot.includes('-')) {
                  baseUrl = baseUrl.substring(0, lastDotIndex + afterDot.indexOf('-'));
              }
          }
          const newValue = newStyle ? `${baseUrl}-${newStyle}` : baseUrl;
          onChange(newValue);
      }
  };

  const customRequest: UploadProps['customRequest'] = async ({ file, onSuccess, onError }) => {
    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('file', file as File);
      formData.append('scope', scope);

      const res = await fetch('/api/oss/upload', {
        method: 'POST',
        body: formData,
      });

      const rawText = await res.text();
      let data: { url?: string; error?: string } = {};
      try {
        data = rawText ? JSON.parse(rawText) : {};
      } catch {
        data = { error: rawText || 'Upload failed' };
      }

      if (!res.ok) {
        throw new Error(data.error || `Upload failed (${res.status})`);
      }

      // Always use the original URL returned by the upload API
      // Style transformations will be handled by getOptimizedOssUrl when displaying images
      const finalUrl = typeof data?.url === 'string' ? data.url : '';
      if (!finalUrl) {
        throw new Error('Upload response missing url');
      }

      if (onSuccess) {
        onSuccess({ url: finalUrl });
      }
      
      message.success(t('uploadSuccess'));
      
      // Update parent via onChange
      // We rely on the `onChange` of Upload component to gather all files, 
      // but `customRequest` is for *single* file upload.
      // We can't call `onChange` here with the *full* list because we don't know the other files state easily here 
      // (unless we use fileList from props, but that might be stale).
      // BETTER: Let the `onChange` handler of `Upload` component handle the propagation.
      // However, `customRequest` needs to communicate the URL back.
      // Trigger meta change for this file
      if (onFileMetaChange) {
        onFileMetaChange({ url: finalUrl, name: (file as File).name, type: (file as File).type || '' });
      }

    } catch (error) {
      if (onError) {
        onError(error as Error);
      }
      message.error(t('uploadFailed'));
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
          const cleanUrl = url.split('?')[0];
          const filename = cleanUrl.split('/').pop() || 'file';
          return filename;
      } catch {
          return 'file';
      }
  };

  const resolveFileUrl = (uploadFile: UploadFile): string => {
    if (!uploadFile) return '';
    if (typeof uploadFile.url === 'string' && uploadFile.url) return uploadFile.url;
    if (typeof uploadFile.response === 'string' && uploadFile.response) return uploadFile.response;
    if (
      uploadFile.response &&
      typeof uploadFile.response === 'object' &&
      typeof uploadFile.response.url === 'string' &&
      uploadFile.response.url
    ) {
      return uploadFile.response.url;
    }
    return '';
  };

  const handleUploadChange: UploadProps['onChange'] = (info) => {
    const { file, fileList } = info;

    const normalizedFileList = fileList.map((f) => {
      const resolvedUrl = resolveFileUrl(f);
      if (resolvedUrl && f.url !== resolvedUrl) {
        return { ...f, url: resolvedUrl, thumbUrl: resolvedUrl };
      }
      return f;
    });

    setInternalFileList(normalizedFileList);

    // Check if status is done or removed
    if (file.status === 'done' || file.status === 'removed') {
        if (onChange) {
            const urls = normalizedFileList
                .filter(f => f.status === 'done')
                .map(f => resolveFileUrl(f))
                .filter(Boolean);
            
            if (maxCount === 1) {
                onChange(urls[0] || '');
            } else {
                onChange(urls);
            }
        }
        
        if (onFilesChange) {
            const files = normalizedFileList
                .filter(f => f.status === 'done')
                .map(f => ({
                    url: resolveFileUrl(f),
                    name: f.name,
                    type: f.type || '',
                }))
                .filter(f => Boolean(f.url));
            onFilesChange(files);
        }
    }
  };

  const props: UploadProps = {
    name: 'file',
    customRequest,
    maxCount,
    multiple: maxCount > 1,
    listType,
    accept,
    fileList: internalFileList,
    onChange: handleUploadChange,
    beforeUpload: (file) => {
      const extension = file.name.split('.').pop()?.toLowerCase() || '';
      const isMimeAllowed = mimePrefixes.some(prefix => file.type.startsWith(prefix));
      const isExtAllowed = normalizedExtensions.length > 0 ? normalizedExtensions.includes(extension) : false;
      const isAllowed = isMimeAllowed || isExtAllowed;
      if (!isAllowed) {
        message.error(t('fileTypeNotAllowed'));
      }
      return isAllowed || Upload.LIST_IGNORE;
    },
  };

  return (
    <div className="flex flex-col gap-2">
      <Upload {...props}>
        {(internalFileList.length < maxCount) && (
          <Button icon={<UploadOutlined />} loading={loading}>
            {t('clickToUpload')}
          </Button>
        )}
      </Upload>
      
      {showStyleConfig && typeof value === 'string' && value && (
          <div className="flex items-center gap-2 bg-gray-50 p-2 rounded border border-gray-200">
              <SettingOutlined className="text-gray-400" />
              <span className="text-xs text-gray-500 whitespace-nowrap">{t('style')}:</span>
              <Select 
                size="small" 
                className="w-32" 
                placeholder={t('original')}
                allowClear
                value={style}
                onChange={handleStyleChange}
                options={[
                    { label: t('original'), value: '' },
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
