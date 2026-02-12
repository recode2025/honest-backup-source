'use client';

import { PageContainer, ProTable, ActionType, ProColumns } from '@ant-design/pro-components';
import { Button, message, Popconfirm, Modal } from 'antd';
import { DeleteOutlined, EyeOutlined } from '@ant-design/icons';
import { useRef, useState } from 'react';
import { useTranslations } from 'next-intl';

type InquiryItem = {
  id: number;
  name: string;
  email: string;
  message: string;
  createdAt: string;
  status: string;
  company?: string;
  wechat?: string;
  drawingUrl?: string;
  drawingName?: string;
  drawingType?: string;
};

export default function InquiriesManagement() {
  const t = useTranslations('Admin');
  const actionRef = useRef<ActionType>(null);
  const [viewModalVisible, setViewModalVisible] = useState(false);
  const [currentInquiry, setCurrentInquiry] = useState<InquiryItem | null>(null);

  const handleDelete = async (id: number) => {
      try {
          const res = await fetch(`/api/inquiries/${id}`, { method: 'DELETE' });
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

  const handleView = async (record: InquiryItem) => {
      setCurrentInquiry(record);
      setViewModalVisible(true);
      // Mark as read if unread
      if (record.status === 'unread') {
           try {
              await fetch(`/api/inquiries/${record.id}`, {
                  method: 'PUT',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ status: 'read' }),
              });
              actionRef.current?.reload();
          } catch (error) {
              console.error(error);
          }
      }
  };

  const columns: ProColumns<InquiryItem>[] = [
    {
      title: t('sender'),
      dataIndex: 'name',
    },
    {
      title: t('company'),
      dataIndex: 'company',
      hideInTable: true,
    },
    {
      title: t('email'),
      dataIndex: 'email',
    },
    {
      title: t('wechat'),
      dataIndex: 'wechat',
    },
    {
      title: t('status'),
      dataIndex: 'status',
      valueEnum: {
          unread: { text: 'Unread', status: 'Error' },
          read: { text: 'Read', status: 'Success' },
          replied: { text: 'Replied', status: 'Processing' },
      },
    },
    {
      title: t('message'),
      dataIndex: 'message',
      ellipsis: true,
    },
    {
      title: t('drawing'),
      dataIndex: 'drawingUrl',
      render: (_, record) =>
        record.drawingUrl ? (
          <a href={record.drawingUrl} target="_blank" rel="noreferrer">
            {record.drawingName || t('view')}
          </a>
        ) : (
          '-'
        ),
    },
    {
      title: t('date'),
      dataIndex: 'createdAt',
      valueType: 'dateTime',
      width: 180,
    },
    {
      title: t('actions'),
      valueType: 'option',
      width: 150,
      render: (_, record) => [
        <Button 
            key="view" 
            type="link" 
            icon={<EyeOutlined />} 
            onClick={() => handleView(record)}
        >
            {t('edit')}
        </Button>, 
        <Popconfirm key="delete" title="Are you sure?" onConfirm={() => handleDelete(record.id)}>
             <Button type="link" danger icon={<DeleteOutlined />}>
                {t('delete')}
            </Button>
        </Popconfirm>
      ],
    },
  ];

  return (
    <PageContainer 
      title={t('inquiriesTitle')}
      header={{
        title: <span suppressHydrationWarning>{t('inquiriesTitle')}</span>
      }}
    >
      <ProTable<InquiryItem>
        columns={columns}
        actionRef={actionRef}
        cardBordered
        scroll={{ x: 'max-content' }}
        request={async () => {
            const res = await fetch('/api/inquiries');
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
        headerTitle={t('inquiriesTitle')}
      />
      
      <Modal
        title={t('inquiryDetails')}
        open={viewModalVisible}
        onCancel={() => setViewModalVisible(false)}
        footer={[
            <Button key="close" onClick={() => setViewModalVisible(false)}>{t('close')}</Button>,
            <Button key="reply" type="primary" onClick={() => window.location.href = `mailto:${currentInquiry?.email}`}>{t('replyByEmail')}</Button>
        ]}
      >
          {currentInquiry && (
              <div className="space-y-4">
                  <div><span className="font-bold">{t('from')}:</span> {currentInquiry.name} ({currentInquiry.email})</div>
                  {currentInquiry.company && <div><span className="font-bold">{t('company')}:</span> {currentInquiry.company}</div>}
                  {currentInquiry.wechat && <div><span className="font-bold">{t('wechat')}:</span> {currentInquiry.wechat}</div>}
                  <div><span className="font-bold">{t('date')}:</span> {new Date(currentInquiry.createdAt).toLocaleString()}</div>
                  {currentInquiry.drawingUrl && (
                    <div>
                      <span className="font-bold">{t('drawing')}:</span>{' '}
                      <a href={currentInquiry.drawingUrl} target="_blank" rel="noreferrer">
                        {currentInquiry.drawingName || t('download')}
                      </a>
                    </div>
                  )}
                  <div className="border-t pt-2 mt-2">
                      <div className="font-bold mb-1">{t('message')}:</div>
                      <div className="bg-gray-50 p-3 rounded">{currentInquiry.message}</div>
                  </div>
              </div>
          )}
      </Modal>
    </PageContainer>
  );
}
