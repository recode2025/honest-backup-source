'use client';

import React, { useState } from 'react';
import { MdEditor } from 'md-editor-rt';
import 'md-editor-rt/lib/style.css';
import { message, Tabs } from 'antd';
import { MultiLangValue } from './MultiLangInput';

interface MultiLangMarkdownEditorProps {
  value?: MultiLangValue;
  onChange?: (value: MultiLangValue) => void;
}

const MultiLangMarkdownEditor: React.FC<MultiLangMarkdownEditorProps> = ({
  value: propValue,
  onChange,
}) => {
  const value = propValue || { en: '', zh: '', ja: '' };
  const [activeTab, setActiveTab] = useState<keyof MultiLangValue>('zh');

  const handleChange = (text: string) => {
    if (onChange) {
      onChange({ ...value, [activeTab]: text });
    }
  };

  const handleUploadImg = async (files: File[], callback: (urls: string[]) => void) => {
    try {
      const tasks = files.map(async (file) => {
        const formData = new FormData();
        formData.append('file', file);
        // Markdown images are private by default (admin only) or public?
        // Usually they are embedded in content which might be public (e.g. news).
        // If news is public, images must be accessible.
        // Our /api/oss/proxy/[...path] route is accessible if the user has permission?
        // Wait, /api/oss/proxy currently does NOT check permission! It just proxies.
        // So it is effectively public read if you know the URL.
        // That matches the requirement for website images.
        formData.append('scope', 'private'); // 'private' just means it goes to 'uploads/' dir, 'public' goes to 'public/inquiries/'

        const res = await fetch('/api/oss/upload', {
          method: 'POST',
          body: formData,
        });

        const data = await res.json();
        
        if (!res.ok) {
            throw new Error(data.error || 'Upload failed');
        }

        return data.url;
      });

      const urls = await Promise.all(tasks);
      callback(urls);
    } catch (error) {
      console.error('Upload failed:', error);
      message.error('Image upload failed');
    }
  };

  const items = [
    { key: 'zh', label: '中文' },
    { key: 'en', label: 'English' },
    { key: 'ja', label: '日本語' },
  ];

  return (
    <div className="border border-gray-200 rounded-lg shadow-sm bg-white overflow-hidden">
      <div className="bg-gray-50 px-4 pt-3 border-b border-gray-200">
        <Tabs
          activeKey={activeTab as string}
          onChange={(key) => setActiveTab(key as keyof MultiLangValue)}
          items={items.map(item => ({
            key: item.key,
            label: (
              <span className="px-2">
                {item.label}
              </span>
            ),
            children: null
          }))}
          type="card"
          size="small"
          tabBarStyle={{ marginBottom: 0, borderBottom: 'none' }}
        />
      </div>
      <div style={{ height: '500px' }} className="p-0">
        <MdEditor
          modelValue={value[activeTab] || ''}
          onChange={handleChange}
          onUploadImg={handleUploadImg}
          language="en-US"
          theme="light"
          className="border-none"
        />
      </div>
    </div>
  );
};

export default MultiLangMarkdownEditor;
