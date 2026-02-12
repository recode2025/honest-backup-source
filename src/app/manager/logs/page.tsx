'use client';

import { ProTable, ActionType, ModalForm, ProFormText } from '@ant-design/pro-components';
import { Tag, Button, message } from 'antd';
import { DeleteOutlined } from '@ant-design/icons';
import { useRef, useState } from 'react';

export default function LogsPage() {
  const actionRef = useRef<ActionType | undefined>(undefined);
  const [modalVisible, setModalVisible] = useState(false);

  return (
    <>
      <ProTable
        headerTitle="Operation Logs"
        actionRef={actionRef}
        toolBarRender={() => [
          <Button 
              key="clear" 
              danger 
              icon={<DeleteOutlined />} 
              onClick={() => setModalVisible(true)}
          >
              清空日志
          </Button>
        ]}
        request={async (params) => {
        const response = await fetch(`/api/logs?current=${params.current}&pageSize=${params.pageSize}`);
        const result = await response.json();
        return {
          data: result.data,
          total: result.total,
          success: result.success,
        };
      }}
      columns={[
        {
          title: 'ID',
          dataIndex: 'id',
          width: 80,
          search: false,
        },
        {
          title: 'Action',
          dataIndex: 'action',
        },
        {
          title: 'Operator',
          dataIndex: 'operator',
        },
        {
          title: 'IP',
          dataIndex: 'ip',
        },
        {
          title: 'Method',
          dataIndex: 'method',
          search: false,
          render: (_, record) => record.method ? <Tag>{record.method}</Tag> : '-',
        },
        {
          title: 'Status',
          dataIndex: 'status',
          search: false,
          render: (_, record) => (
            <Tag color={record.status && record.status < 400 ? 'success' : 'error'}>
              {record.status}
            </Tag>
          ),
        },
        {
          title: 'Time',
          dataIndex: 'createdAt',
          valueType: 'dateTime',
          search: false,
        },
      ]}
      rowKey="id"
      search={false}
      pagination={{
        pageSize: 20,
      }}
    />
    <ModalForm
        title="清空日志确认"
        open={modalVisible}
        onOpenChange={setModalVisible}
        onFinish={async (values) => {
            try {
                const res = await fetch('/api/logs', {
                    method: 'DELETE',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(values),
                });
                const data = await res.json();
                if (data.success) {
                    message.success('日志已清空');
                    actionRef.current?.reload();
                    return true;
                } else {
                    message.error(data.message || '清空失败');
                    return false;
                }
            } catch (error) {
                message.error('请求失败');
                return false;
            }
        }}
      >
        <div className="mb-4 text-red-500">
            警告：此操作将永久删除所有操作日志，且不可恢复！
            <br />
            请输入管理员密码以确认。
        </div>
        <ProFormText.Password
            name="password"
            label="管理员密码"
            rules={[{ required: true, message: '请输入密码' }]}
        />
      </ModalForm>
    </>
  );
}
