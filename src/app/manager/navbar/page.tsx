
'use client';

import { PageContainer, ProTable, ProColumns, ModalForm, ProFormText, ProFormDigit } from '@ant-design/pro-components';
import { Button, message, Form, Popconfirm } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons';
import { useTranslations, useLocale } from 'next-intl';
import { useState, useRef, useCallback, useEffect } from 'react';
import MultiLangInput, { MultiLangValue } from '@/components/admin/MultiLangInput';
import { getLocalizedContent } from '@/utils/locale';
import type { ActionType } from '@ant-design/pro-components';

type MenuItem = {
  id: string;
  label: MultiLangValue;
  href: string;
  icon?: string;
  order: number;
};

export default function NavbarSettings() {
  const t = useTranslations('Admin');
  const locale = useLocale();
  const [modalVisible, setModalVisible] = useState(false);
  const [currentRow, setCurrentRow] = useState<MenuItem | null>(null);
  const [form] = Form.useForm();
  const actionRef = useRef<ActionType>(null);
  const dataRef = useRef<MenuItem[]>([]);

  const fetchNavbar = useCallback(async () => {
    try {
      const res = await fetch('/api/navbar');
      const data = await res.json();
      const parsedData = data.map((item: Record<string, unknown>) => {
        let label = item.label;
        if (typeof label === 'string') {
            try {
                let parsed = JSON.parse(label);
                if (typeof parsed === 'string') parsed = JSON.parse(parsed);
                if (typeof parsed === 'object') label = parsed;
            } catch {}
        }
        return { ...item, label };
      });
      dataRef.current = parsedData as MenuItem[];
      return {
          data: parsedData,
          success: true,
      };
    } catch (error) {
      console.error(error);
      message.error(t('saveFailed'));
      return { data: [], success: false };
    }
  }, [t]);

  const handleSave = async (values: MenuItem) => {
      const newItem = {
          ...values,
          id: currentRow ? currentRow.id : Date.now().toString(),
          label: values.label
      };

      let newData;
      if (currentRow) {
          newData = dataRef.current.map(item => item.id === currentRow.id ? newItem : item);
      } else {
          newData = [...dataRef.current, newItem];
      }
      
      try {
        const res = await fetch('/api/navbar', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(newData),
        });
        if (res.ok) {
            message.success(t('saveSuccess'));
            setModalVisible(false);
            setCurrentRow(null);
            dataRef.current = newData as MenuItem[];
            actionRef.current?.reload();
        } else {
             message.error(t('saveFailed'));
        }
      } catch (error) {
          console.error(error);
          message.error(t('saveFailed'));
      }
  };
  
  const handleDelete = async (id: string) => {
      const newData = dataRef.current.filter(item => item.id !== id);
       try {
        const res = await fetch('/api/navbar', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(newData),
        });
        if (res.ok) {
            message.success(t('saveSuccess'));
            dataRef.current = newData as MenuItem[];
            actionRef.current?.reload();
        }
      } catch (error) {
        console.error(error);
        message.error(t('saveFailed'));
      }
  }

  const columns: ProColumns<MenuItem>[] = [
    {
      title: t('navLabel'),
      dataIndex: 'label',
      render: (_, record) => getLocalizedContent(record.label, locale),
    },
    {
      title: t('navPath'),
      dataIndex: 'href',
    },
    {
      title: '图标',
      dataIndex: 'icon',
      render: (_, record) => record.icon || '-',
    },
    {
      title: t('navOrder'),
      dataIndex: 'order',
    },
    {
      title: t('actions'),
      valueType: 'option',
      render: (_, record) => [
        <Button 
            key="edit" 
            type="link" 
            icon={<EditOutlined />} 
            onClick={() => {
                setCurrentRow(record);
                setModalVisible(true);
            }}
        >
            {t('edit')}
        </Button>,
        <Popconfirm key="delete" title="确认删除？" onConfirm={() => handleDelete(record.id)}>
             <Button type="link" danger icon={<DeleteOutlined />}>
                {t('delete')}
            </Button>
        </Popconfirm>
      ],
    },
  ];

  useEffect(() => {
    if (!modalVisible) return;
    if (currentRow) {
      form.setFieldsValue(currentRow);
      return;
    }
    form.resetFields();
    form.setFieldsValue({
      label: { zh: '', en: '', ja: '' },
      href: '',
      icon: '',
      order: undefined,
    });
  }, [currentRow, modalVisible, form]);

  return (
    <PageContainer title={t('navbarTitle')}>
      <ProTable<MenuItem>
        headerTitle={t('navbarTitle')}
        actionRef={actionRef}
        rowKey="id"
        search={false}
        request={fetchNavbar}
        toolBarRender={() => [
          <Button
            key="button"
            icon={<PlusOutlined />}
            type="primary"
            onClick={() => {
              setCurrentRow(null);
              setModalVisible(true);
            }}
          >
            {t('create')}
          </Button>,
        ]}
        columns={columns}
        pagination={false}
      />
      <ModalForm
        title={currentRow ? t('edit') : t('create')}
        open={modalVisible}
        onOpenChange={(open) => {
          setModalVisible(open);
          if (!open) {
            form.resetFields();
            setCurrentRow(null);
          }
        }}
        form={form}
        onFinish={handleSave}
        modalProps={{ destroyOnHidden: true, maskClosable: false }}
      >
        <Form.Item name="label" label={t('navLabel')} rules={[{ required: true }]}>
            <MultiLangInput />
        </Form.Item>
        <ProFormText name="href" label={t('navPath')} rules={[{ required: true }]} />
        <ProFormText 
            name="icon" 
            label="图标（Ant Design）" 
            placeholder="例如：HomeOutlined、AppstoreOutlined" 
            tooltip="填写 Ant Design 图标名称"
        />
        <ProFormDigit name="order" label={t('navOrder')} rules={[{ required: true }]} />
      </ModalForm>
    </PageContainer>
  );
}
