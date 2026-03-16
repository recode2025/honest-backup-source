'use client';

import { PageContainer, ActionType, ProColumns, ModalForm, ProFormText, ProFormSelect, DragSortTable } from '@ant-design/pro-components';
import { Button, Image, message, Form } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined, DragOutlined } from '@ant-design/icons';
import { useRef, useState } from 'react';
import { useTranslations, useLocale } from 'next-intl';
import OssUpload from '@/components/OssUpload';
import MultiLangInput, { MultiLangValue } from '@/components/admin/MultiLangInput';
import MultiLangMarkdownEditor from '@/components/admin/MarkdownEditor';
import { getLocalizedContent } from '@/utils/locale';
import { getOptimizedOssUrl } from '@/utils/image';
import { useOssConfig } from '@/contexts/OssConfigContext';

type ProductItem = {
    id: number;
    name: MultiLangValue;
    categoryId?: number;
    categoryRel?: { name: MultiLangValue };
    status: string;
    image: string;
    updatedAt: number;
    description?: MultiLangValue;
    summary?: MultiLangValue;
    order?: number;
  };

export default function ProductManagement() {
  const t = useTranslations('Admin');
  const locale = useLocale();
  const ossConfig = useOssConfig();
  const actionRef = useRef<ActionType>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [currentRow, setCurrentRow] = useState<ProductItem | undefined>(undefined);
  const [form] = Form.useForm();
  
  const handleEdit = (record: ProductItem) => {
    setCurrentRow(record);
    setModalVisible(true);
    form.setFieldsValue({
        ...record,
        name: record.name,
        description: record.description,
        summary: record.summary,
        categoryId: record.categoryId
    });
  };

  const handleAdd = () => {
    setCurrentRow(undefined);
    setModalVisible(true);
    form.resetFields();
  };

  const handleSave = async (values: ProductItem) => {
    try {
      const method = currentRow ? 'PUT' : 'POST';
      const url = currentRow ? `/api/products/${currentRow.id}` : '/api/products';
      
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values),
      });

      if (res.ok) {
        message.success(t('saveSuccess'));
        setModalVisible(false);
        actionRef.current?.reload();
        return true;
      } else {
        message.error(t('saveFailed'));
        return false;
      }
    } catch (error) {
      console.error(error);
      message.error(t('saveFailed'));
      return false;
    }
  };

  const handleDragSortEnd = async (
    beforeIndex: number,
    afterIndex: number,
    newDataSource: ProductItem[],
  ) => {
    try {
      const updates = newDataSource.map((item, index) => ({
        id: item.id,
        order: index,
      }));

      const res = await fetch('/api/products/reorder', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ updates }),
      });

      if (res.ok) {
        message.success('Sort updated');
        actionRef.current?.reload();
      } else {
        message.error('Failed to update sort');
      }
    } catch (error) {
      console.error(error);
      message.error('Failed to update sort');
    }
  };

  const columns: ProColumns<ProductItem>[] = [
    {
      title: 'Sort',
      dataIndex: 'sort',
      width: 48,
      className: 'drag-visible',
      render: () => <DragOutlined className="cursor-grab text-gray-400" />,
    },
    {
      title: t('productName'),
      dataIndex: 'name',
      render: (_, record) => {
        const val = getLocalizedContent(record.name, locale);
        return <span className="font-medium">{val}</span>;
      },
      formItemProps: {
        rules: [{ required: true, message: 'Please enter product name' }],
      },
    },
    {
      title: 'Image',
      dataIndex: 'image',
      hideInSearch: true,
      render: (_, record) => (
        <div className="border rounded-md overflow-hidden bg-gray-50 inline-block">
          <Image
            src={
              record.image
                ? getOptimizedOssUrl(
                    record.image,
                    { width: 64, height: 64, format: 'webp', quality: 80 },
                    ossConfig.accessMode === 'direct',
                    ossConfig.customDomain
                  )
                : "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='64' height='64' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' fill='%23f0f0f0'/%3E%3Ctext x='50%25' y='50%25' font-family='Arial' font-size='10' fill='%23999' dominant-baseline='middle' text-anchor='middle'%3ENo Img%3C/text%3E%3C/svg%3E"
            }
            width={64}
            height={64}
            className="object-cover"
            fallback="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='64' height='64' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' fill='%23f0f0f0'/%3E%3Ctext x='50%25' y='50%25' font-family='Arial' font-size='10' fill='%23999' dominant-baseline='middle' text-anchor='middle'%3ENo Img%3C/text%3E%3C/svg%3E"
            alt={getLocalizedContent(record.name, locale) || 'product image'}
          />
        </div>
      ),
    },
    {
      title: '分类',
      dataIndex: 'categoryId',
      valueType: 'select',
      request: async () => {
        const res = await fetch('/api/categories');
        const json = await res.json();
        if (json.success && Array.isArray(json.data)) {
            const categories = json.data;
            const catMap = new Map();
            categories.forEach((c: any) => catMap.set(c.id, c));
            
            return categories.map((cat: any) => {
                let label = getLocalizedContent(cat.name, locale);
                if (cat.parentId && catMap.has(cat.parentId)) {
                    const parentName = getLocalizedContent(catMap.get(cat.parentId).name, locale);
                    label = `${parentName} > ${label}`;
                }
                return {
                    label,
                    value: cat.id
                };
            });
        }
        return [];
      },
      render: (_, record) => record.categoryRel ? getLocalizedContent(record.categoryRel.name, locale) : '-',
    },
    {
      title: t('status'),
      dataIndex: 'status',
      valueEnum: {
        active: { text: 'Active', status: 'Success' },
        draft: { text: 'Draft', status: 'Default' },
      },
    },
    {
      title: t('actions'),
      valueType: 'option',
      render: (_, record) => [
        <Button
          key="edit"
          type="text"
          icon={<EditOutlined />}
          onClick={() => handleEdit(record)}
        >
          {t('edit')}
        </Button>,
        <Button
          key="delete"
          type="text"
          danger
          icon={<DeleteOutlined />}
          onClick={async () => {
             try {
               await fetch(`/api/products/${record.id}`, { method: 'DELETE' });
               message.success(t('saveSuccess'));
               actionRef.current?.reload();
             } catch {
               message.error(t('saveFailed'));
             }
          }}
        >
          {t('delete')}
        </Button>,
      ],
    },
  ];

  return (
    <PageContainer 
      title={t('productsTitle')}
      header={{
        style: { paddingBottom: 16 }
      }}
    >
      <DragSortTable<ProductItem>
        headerTitle={t('productsTitle')}
        columns={columns}
        actionRef={actionRef}
        cardBordered
        dragSortKey="sort"
        onDragSortEnd={handleDragSortEnd}
        request={async () => {
            const res = await fetch('/api/products');
            const result = await res.json();
            
            // Helper to parse potential stringified JSON
            const safeParse = (val: unknown) => {
                if (typeof val === 'string') {
                    try { return JSON.parse(val); } catch { return val; }
                }
                return val;
            };

            const data = Array.isArray(result.data) ? result.data.map((item: any) => ({
                ...item,
                name: safeParse(item.name),
                description: safeParse(item.description),
                summary: safeParse(item.summary),
                categoryRel: item.categoryRel ? {
                    ...item.categoryRel,
                    name: safeParse(item.categoryRel.name)
                } : undefined
            })) : [];

            return {
                data,
                success: result.success,
            };
        }}
        rowKey="id"
        search={false}
        toolBarRender={() => [
          <Button
            key="button"
            icon={<PlusOutlined />}
            onClick={handleAdd}
            type="primary"
          >
            {t('addProduct')}
          </Button>,
        ]}
      />
      <ModalForm
        title={currentRow ? t('editProduct') : t('addProduct')}
        open={modalVisible}
        onOpenChange={setModalVisible}
        form={form}
        onFinish={handleSave}
        modalProps={{ destroyOnClose: true }}
      >
        <Form.Item name="name" label={t('productName')} rules={[{ required: true }]}>
          <MultiLangInput placeholder={t('productName')} />
        </Form.Item>

        <ProFormSelect
            name="categoryId"
            label="分类"
            request={async () => {
                const res = await fetch('/api/categories');
                const json = await res.json();
                if (json.success && Array.isArray(json.data)) {
                    return json.data.map((cat: any) => ({
                        label: getLocalizedContent(cat.name, locale),
                        value: cat.id
                    }));
                }
                return [];
            }}
        />

        <Form.Item name="summary" label={t('summary')}>
          <MultiLangInput isTextArea placeholder={t('summary')} />
        </Form.Item>

        <Form.Item name="description" label={t('description')}>
          <MultiLangInput isTextArea placeholder={t('description')} />
        </Form.Item>
        
        <Form.Item name="image" label={t('image')}>
            <OssUpload />
        </Form.Item>

        <ProFormSelect
          name="status"
          label={t('status')}
          valueEnum={{
            active: 'Active',
            draft: 'Draft',
          }}
          initialValue="active"
        />
      </ModalForm>
    </PageContainer>
  );
}
