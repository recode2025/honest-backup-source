import React from 'react';
import { Tabs, Input } from 'antd';

export interface MultiLangValue {
  en: string;
  zh: string;
  ja: string;
  [key: string]: string;
}

interface MultiLangInputProps {
  value?: MultiLangValue;
  onChange?: (value: MultiLangValue) => void;
  placeholder?: string;
  isTextArea?: boolean;
}

const MultiLangInput: React.FC<MultiLangInputProps> = ({ 
  value: propValue, 
  onChange, 
  placeholder,
  isTextArea = false
}) => {
  const value = propValue || { en: '', zh: '', ja: '' };

  const handleChange = (lang: keyof MultiLangValue, text: string) => {
    if (onChange) {
      onChange({ ...value, [lang]: text });
    }
  };

  const InputComponent = isTextArea ? Input.TextArea : Input;

  const items = [
    {
      key: 'zh',
      label: '中文',
      children: (
        <InputComponent
          value={value.zh}
          onChange={(e) => handleChange('zh', e.target.value)}
          placeholder={`${placeholder || ''} (中文)`}
        />
      ),
    },
    {
      key: 'en',
      label: 'English',
      children: (
        <InputComponent
          value={value.en}
          onChange={(e) => handleChange('en', e.target.value)}
          placeholder={`${placeholder || ''} (English)`}
        />
      ),
    },
    {
      key: 'ja',
      label: '日本語',
      children: (
        <InputComponent
          value={value.ja}
          onChange={(e) => handleChange('ja', e.target.value)}
          placeholder={`${placeholder || ''} (日本語)`}
        />
      ),
    },
  ];

  return <Tabs defaultActiveKey="zh" items={items} type="card" size="small" />;
};

export default MultiLangInput;
