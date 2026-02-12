'use client';

import { PageContainer, ProTable, ActionType, ProColumns, ModalForm, ProFormText, ProFormDatePicker } from '@ant-design/pro-components';
import { Button, message, Form, Modal } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons';
import { useRef, useState } from 'react';
import { useTranslations, useLocale } from 'next-intl';
import MultiLangInput, { MultiLangValue } from '@/components/admin/MultiLangInput';
import { getLocalizedContent } from '@/utils/locale';
import MarkdownEditor from '@/components/admin/MarkdownEditor';

type NewsItem = {
  id: number;
  title: MultiLangValue;
  date: string;
  author: string;
  summary: MultiLangValue;
  content: MultiLangValue;
  status: string;
};

export default function NewsManagement() {
  const t = useTranslations('Admin');
  const locale = useLocale();
  const actionRef = useRef<ActionType>(null);
  const [form] = Form.useForm();
  const [modalVisible, setModalVisible] = useState(false);
  const [currentRow, setCurrentRow] = useState<NewsItem | null>(null);

  const handleSave = async (values: NewsItem) => {
      const isUpdate = !!currentRow;
      const url = isUpdate ? `/api/news/${currentRow.id}` : '/api/news';
      const method = isUpdate ? 'PUT' : 'POST';

      try {
          const res = await fetch(url, {
              method,
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(values),
          });
          if (res.ok) {
              message.success(t('saveSuccess'));
              setModalVisible(false);
              actionRef.current?.reload();
          } else {
              message.error(t('saveFailed'));
          }
      } catch (error) {
          console.error(error);
          message.error(t('saveFailed'));
      }
  };

  const handleDelete = async (id: number) => {
      try {
          const res = await fetch(`/api/news/${id}`, { method: 'DELETE' });
          if (res.ok) {
              message.success(t('saveSuccess'));
              actionRef.current?.reload();
          } else {
              message.error(t('saveFailed'));
          }
      } catch (error) {
          console.error(error);
          message.error(t('saveFailed'));
      }
  };

  const confirmDelete = (record: NewsItem) => {
    Modal.confirm({
      title: '确认删除？',
      content: `将删除文章：${getLocalizedContent(record.title, locale)}`,
      okText: t('delete'),
      cancelText: t('cancel'),
      centered: true,
      onOk: () => handleDelete(record.id),
    });
  };

  const columns: ProColumns<NewsItem>[] = [
    {
      title: t('title'),
      dataIndex: 'title',
      render: (_, record) => getLocalizedContent(record.title, locale),
    },
    {
      title: t('date'),
      dataIndex: 'date',
      valueType: 'date',
      width: 120,
    },
    {
      title: '作者',
      dataIndex: 'author',
      width: 120,
    },
    {
      title: t('actions'),
      valueType: 'option',
      width: 180,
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
        <Button
          key="delete"
          type="link"
          danger
          icon={<DeleteOutlined />}
          onClick={() => confirmDelete(record)}
        >
          {t('delete')}
        </Button>
      ],
    },
  ];

  return (
    <PageContainer title={t('newsTitle')}>
      <ProTable<NewsItem>
        columns={columns}
        actionRef={actionRef}
        cardBordered
        request={async () => {
            const res = await fetch('/api/news');
            const data = await res.json();
            return {
                data: data.data,
                success: true,
                total: data.total,
            };
        }}
        rowKey="id"
        search={false}
        pagination={{
          pageSize: 10,
        }}
        dateFormatter="string"
        headerTitle={t('newsTitle')}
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
      />
      <ModalForm
        title={currentRow ? t('edit') : t('create')}
        open={modalVisible}
        onOpenChange={setModalVisible}
        form={form}
        initialValues={currentRow || {}}
        onFinish={handleSave}
        modalProps={{
          destroyOnHidden: true,
          width: 1000,
          centered: true,
          maskClosable: false,
        }}
      >
          <Form.Item name="title" label={t('title')} rules={[{ required: true }]}>
              <MultiLangInput />
          </Form.Item>
          
          <div className="grid grid-cols-2 gap-4">
            <ProFormDatePicker name="date" label={t('date')} rules={[{ required: true }]} />
            <ProFormText name="author" label="作者" initialValue="Admin" />
          </div>

          <Form.Item name="summary" label="摘要">
             <MultiLangInput />
          </Form.Item>

          <Form.Item name="content" label="内容">
             <MarkdownEditor />
          </Form.Item>
      </ModalForm>
    </PageContainer>
  );
}
