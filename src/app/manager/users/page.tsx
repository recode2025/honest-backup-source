'use client';

import { PageContainer, ProTable, ActionType, ProColumns, ModalForm, ProFormText, ProFormSelect } from '@ant-design/pro-components';
import { Button, message } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons';
import { useRef, useState } from 'react';

type UserItem = {
  id: number;
  username: string;
  role: 'ADMIN' | 'EDITOR';
  createdAt: string;
  password?: string;
};

export default function UserManagement() {
  const actionRef = useRef<ActionType>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [currentRow, setCurrentRow] = useState<UserItem | undefined>(undefined);
  const getPasswordError = (value: string) => {
    if (value.length < 8 || value.length > 64) return '密码需为8-64位';
    if (!/[A-Z]/.test(value)) return '密码需包含大写字母';
    if (!/[a-z]/.test(value)) return '密码需包含小写字母';
    if (!/\d/.test(value)) return '密码需包含数字';
    if (!/[^A-Za-z0-9]/.test(value)) return '密码需包含特殊字符';
    return '';
  };

  const handleEdit = (record: UserItem) => {
    setCurrentRow(record);
    setModalVisible(true);
  };

  const handleAdd = () => {
    setCurrentRow(undefined);
    setModalVisible(true);
  };

  const handleSave = async (values: UserItem) => {
    try {
      const method = currentRow ? 'PUT' : 'POST';
      const url = currentRow ? `/api/users/${currentRow.id}` : '/api/users';
      const payload = { ...values };
      if (currentRow && !payload.password) {
        delete payload.password;
      }
      
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const result = await res.json().catch(() => ({}));

      if (res.ok) {
        message.success('保存成功');
        setModalVisible(false);
        actionRef.current?.reload();
        return true;
      } else {
        message.error(result.error || '保存失败');
        return false;
      }
    } catch (error) {
      console.error(error);
      message.error('保存失败');
      return false;
    }
  };

  const columns: ProColumns<UserItem>[] = [
    {
      title: '用户名',
      dataIndex: 'username',
      formItemProps: {
        rules: [{ required: true, message: '必填项' }],
      },
    },
    {
      title: '角色',
      dataIndex: 'role',
      valueEnum: {
        ADMIN: { text: '管理员', status: 'Success' },
        EDITOR: { text: '编辑', status: 'Warning' },
      },
      formItemProps: {
        rules: [{ required: true, message: '必填项' }],
      },
    },
    {
      title: '创建时间',
      dataIndex: 'createdAt',
      valueType: 'dateTime',
      hideInForm: true,
      search: false,
    },
    {
      title: '操作',
      valueType: 'option',
      render: (_, record) => [
        <Button
          key="edit"
          type="text"
          icon={<EditOutlined />}
          onClick={() => handleEdit(record)}
        >
          编辑
        </Button>,
        <Button
          key="delete"
          type="text"
          danger
          icon={<DeleteOutlined />}
          disabled={record.id === 1}
          onClick={async () => {
             try {
               const res = await fetch(`/api/users/${record.id}`, { method: 'DELETE' });
               if (res.ok) {
                 message.success('删除成功');
                 actionRef.current?.reload();
               } else {
                 const data = await res.json();
                 message.error(data.error || '删除失败');
               }
             } catch {
               message.error('删除失败');
             }
          }}
        >
          删除
        </Button>,
      ],
    },
  ];

  return (
    <PageContainer 
      title="用户管理"
      header={{
        style: { paddingBottom: 16 }
      }}
    >
      <ProTable<UserItem>
        headerTitle="用户列表"
        actionRef={actionRef}
        rowKey="id"
        search={false}
        toolBarRender={() => [
          <Button key="button" icon={<PlusOutlined />} type="primary" onClick={handleAdd}>
            新增用户
          </Button>,
        ]}
        request={async () => {
          const res = await fetch('/api/users');
          const result = await res.json();
          return {
            data: result.data,
            success: result.success,
          };
        }}
        columns={columns}
      />
      
      <ModalForm<UserItem>
        title={currentRow ? "编辑用户" : "新增用户"}
        open={modalVisible}
        onOpenChange={setModalVisible}
        onFinish={handleSave}
        initialValues={currentRow}
      >
        <ProFormText
          name="username"
          label="用户名"
          placeholder="请输入用户名"
          disabled={!!currentRow} 
          rules={[{ required: true }]}
        />
        <ProFormText.Password
          name="password"
          label="密码"
          placeholder={currentRow ? "留空则不修改" : "请输入密码"}
          rules={[
            {
              validator: (_, value: string) => {
                if (!value) {
                  return currentRow ? Promise.resolve() : Promise.reject(new Error('请输入密码'));
                }
                const errorText = getPasswordError(value);
                return errorText ? Promise.reject(new Error(errorText)) : Promise.resolve();
              },
            },
          ]}
        />
        <ProFormSelect
          name="role"
          label="角色"
          valueEnum={{
            ADMIN: '管理员',
            EDITOR: '编辑',
          }}
          rules={[{ required: true }]}
        />
      </ModalForm>
    </PageContainer>
  );
}
