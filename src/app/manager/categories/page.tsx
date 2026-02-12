'use client';

import { PageContainer, ModalForm, ProFormText, ProFormSelect } from '@ant-design/pro-components';
import { Button, message, Form, Popconfirm, Tree, Spin, Empty } from 'antd';
import type { TreeProps, TreeDataNode } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons';
import { useState, useEffect, useCallback } from 'react';
import { useLocale } from 'next-intl';
import MultiLangInput, { MultiLangValue } from '@/components/admin/MultiLangInput';
import { getLocalizedContent } from '@/utils/locale';

type CategoryItem = {
    id: number;
    name: MultiLangValue;
    slug: string;
    description?: MultiLangValue;
    order?: number;
    parentId?: number | null;
    parent?: CategoryItem;
    _count?: { products: number; children: number };
    children?: CategoryItem[];
};

interface CategoryNode extends TreeDataNode {
    data: CategoryItem;
    children?: CategoryNode[];
}

export default function CategoryManagement() {
  const locale = useLocale();
  const [modalVisible, setModalVisible] = useState(false);
  const [currentRow, setCurrentRow] = useState<CategoryItem | undefined>(undefined);
  const [parentOptions, setParentOptions] = useState<{ label: string; value: number }[]>([]);
  const [treeData, setTreeData] = useState<CategoryNode[]>([]);
  const [loading, setLoading] = useState(false);
  const [form] = Form.useForm();
  
  const fetchCategories = useCallback(async () => {
      setLoading(true);
      try {
          const res = await fetch('/api/categories');
          const json = await res.json();
          if (json.success) {
              const list = json.data as CategoryItem[];
              // Build Tree
              const map = new Map<number, CategoryItem>();
              const roots: CategoryItem[] = [];
              
              // Sort by sort/order first
              list.sort((a, b) => (a.order || 0) - (b.order || 0));

              // Deep copy to avoid reference issues during strict mode or re-renders
              const listCopy = list.map(item => ({...item, children: [] as CategoryItem[]}));
              const mapCopy = new Map<number, CategoryItem>();
              listCopy.forEach(item => mapCopy.set(item.id, item));

              listCopy.forEach(item => {
                  if (item.parentId && mapCopy.has(item.parentId)) {
                      mapCopy.get(item.parentId)!.children!.push(item);
                  } else {
                      roots.push(item);
                  }
              });

              const mapToNode = (item: CategoryItem): CategoryNode => ({
                  key: item.id,
                  title: getLocalizedContent(item.name, locale),
                  data: item,
                  children: item.children?.length ? item.children.map(mapToNode) : undefined
              });

              setTreeData(roots.map(mapToNode));
          }
      } catch (error) {
          message.error('获取分类失败');
      } finally {
          setLoading(false);
      }
  }, [locale]);

  useEffect(() => {
      fetchCategories();
  }, [fetchCategories]);

  const fetchParentOptions = async () => {
      try {
          const res = await fetch('/api/categories');
          const json = await res.json();
          if (json.success) {
              const allCategories = json.data as CategoryItem[];
              const validParents = allCategories.filter(c => {
                  if (currentRow && c.id === currentRow.id) return false;
                  return !c.parentId;
              });
              
              setParentOptions(validParents.map(c => ({
                  label: getLocalizedContent(c.name, locale),
                  value: c.id
              })));
          }
      } catch (error) {
          console.error('Failed to fetch parent options', error);
      }
  };

  useEffect(() => {
      if (modalVisible) {
          fetchParentOptions();
      }
  }, [modalVisible, currentRow]);

  const handleEdit = (record: CategoryItem) => {
    setCurrentRow(record);
    setModalVisible(true);
    form.setFieldsValue({
        ...record,
        name: record.name,
        description: record.description,
        parentId: record.parentId
    });
  };

  const handleAdd = () => {
    setCurrentRow(undefined);
    setModalVisible(true);
    form.resetFields();
  };

  const handleDelete = async (id: number) => {
    try {
        const res = await fetch(`/api/categories/${id}`, {
            method: 'DELETE',
        });
        if (res.ok) {
            message.success('分类已删除');
            fetchCategories();
        } else {
            const data = await res.json();
            message.error(data.error || '删除失败');
        }
    } catch (error) {
        message.error('删除失败');
    }
  };

  const handleSave = async (values: any) => {
    const isUpdate = !!currentRow;
    const url = isUpdate ? `/api/categories/${currentRow.id}` : '/api/categories';
    const method = isUpdate ? 'PUT' : 'POST';

    try {
        const res = await fetch(url, {
            method,
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(values),
        });

        if (res.ok) {
            message.success(isUpdate ? '更新成功' : '创建成功');
            setModalVisible(false);
            fetchCategories();
        } else {
            const data = await res.json();
            message.error(data.error || '操作失败');
        }
    } catch (error) {
        message.error('操作失败');
    }
  };

  const onDrop: TreeProps['onDrop'] = async (info) => {
    const dropKey = info.node.key;
    const dragKey = info.dragNode.key;
    const dropPos = info.node.pos.split('-');
    const dropPosition = info.dropPosition - Number(dropPos[dropPos.length - 1]);

    const data = [...treeData];

    // Find drag object
    let dragObj: CategoryNode | undefined;
    const loop = (data: CategoryNode[], key: React.Key, callback: (item: CategoryNode, index: number, arr: CategoryNode[]) => void) => {
      for (let i = 0; i < data.length; i++) {
        if (data[i].key === key) {
          return callback(data[i], i, data);
        }
        if (data[i].children) {
          loop(data[i].children!, key, callback);
        }
      }
    };

    loop(data, dragKey, (item, index, arr) => {
      arr.splice(index, 1);
      dragObj = item;
    });

    if (!dragObj) return;

    // Check constraints: Max 2 levels (Root -> Level 1)
    
    let parentKey: React.Key | null = null;

    if (!info.dropToGap) {
      // Drop on the content -> insert as child
      const targetNode = info.node as unknown as CategoryNode;
      // Constraint: Target cannot be a child (level 2)
      if (targetNode.data.parentId) {
          message.error('最多只支持二级分类');
          fetchCategories(); // Revert
          return;
      }
      // Constraint: Dragged node cannot have children if dropping as child (would make 3 levels)
      if (dragObj.children && dragObj.children.length > 0) {
          message.error('包含子分类的分类不能作为子分类');
          fetchCategories(); // Revert
          return;
      }

      parentKey = targetNode.key;
      
      loop(data, dropKey, (item) => {
        item.children = item.children || [];
        item.children.push(dragObj!);
      });
    } else {
       // Drop to gap (sibling)
       let ar: CategoryNode[] = [];
       let i: number = 0;
       loop(data, dropKey, (item, index, arr) => {
         ar = arr;
         i = index;
       });
       
       const findParent = (nodes: CategoryNode[]): number | null => {
           for (const node of nodes) {
               if (node.children?.some(c => c.key === dropKey)) return node.data.id;
               if (node.children) {
                   const res = findParent(node.children);
                   if (res) return res;
               }
           }
           return null;
       };
       
       if (ar === data) {
           parentKey = null;
       } else {
           parentKey = findParent(data);
       }
       
       // Constraint: If parentKey exists (level 2), dragObj cannot have children
       if (parentKey && dragObj.children && dragObj.children.length > 0) {
           message.error('包含子分类的分类不能作为子分类');
           fetchCategories(); // Revert
           return;
       }

       if (dropPosition === -1) {
         ar.splice(i, 0, dragObj);
       } else {
         ar.splice(i + 1, 0, dragObj);
       }
    }

    setTreeData(data);

    // Prepare updates
    const updates: { id: number; parentId: number | null; sort: number }[] = [];
    
    const traverse = (nodes: CategoryNode[], pid: number | null) => {
        nodes.forEach((node, index) => {
            updates.push({
                id: node.data.id,
                parentId: pid,
                sort: index
            });
            if (node.children) {
                traverse(node.children, node.data.id);
            }
        });
    };
    traverse(data, null);

    // Call API
    try {
        const res = await fetch('/api/categories/reorder', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ updates })
        });
        if (!res.ok) {
            message.error('保存排序失败');
            fetchCategories(); // Revert
        } else {
            message.success('排序已更新');
        }
    } catch (e) {
        message.error('保存排序失败');
        fetchCategories(); // Revert
    }
  };

  const renderNode = (node: CategoryNode) => {
      return (
          <div className="flex items-center justify-between w-full py-1 pr-4 group">
              <div className="flex items-center gap-2">
                <span className="font-medium">{node.title as string}</span>
                <span className="text-gray-400 text-xs bg-gray-100 px-1 rounded">{node.data.slug}</span>
              </div>
              <div className="flex items-center gap-4 opacity-0 group-hover:opacity-100 transition-opacity">
                  <span className="text-xs text-gray-500">
                      产品: {node.data._count?.products || 0}
                  </span>
                  <Button 
                    size="small" 
                    type="text" 
                    icon={<EditOutlined />} 
                    onClick={(e) => { e.stopPropagation(); handleEdit(node.data); }}
                  />
                  <Popconfirm
                      title="确定要删除吗？"
                      onConfirm={(e) => { e?.stopPropagation(); handleDelete(node.data.id); }}
                      onCancel={(e) => e?.stopPropagation()}
                  >
                      <Button size="small" type="text" danger icon={<DeleteOutlined />} onClick={(e) => e.stopPropagation()} />
                  </Popconfirm>
              </div>
          </div>
      );
  };

  return (
    <PageContainer
        extra={[
            <Button key="add" type="primary" icon={<PlusOutlined />} onClick={handleAdd}>
                新建分类
            </Button>
        ]}
    >
      <div className="bg-white p-6 rounded-lg shadow-sm min-h-[400px]">
        {loading ? (
            <div className="flex justify-center items-center h-40">
                <Spin />
            </div>
        ) : treeData.length > 0 ? (
            <Tree
                className="w-full"
                treeData={treeData}
                draggable
                blockNode
                onDrop={onDrop}
                titleRender={(node) => renderNode(node as CategoryNode)}
                selectable={false}
            />
        ) : (
            <Empty description="暂无分类" />
        )}
      </div>

      <ModalForm
        title={currentRow ? '编辑分类' : '新建分类'}
        open={modalVisible}
        onOpenChange={setModalVisible}
        form={form}
        onFinish={handleSave}
        modalProps={{ destroyOnClose: true }}
      >
        <Form.Item name="name" label="分类名称" rules={[{ required: true }]}>
          <MultiLangInput placeholder="请输入分类名称" />
        </Form.Item>
        <ProFormSelect
          name="parentId"
          label="父级分类"
          options={parentOptions}
          placeholder="无 (作为顶级分类)"
          disabled={!!(currentRow && currentRow._count?.children && currentRow._count.children > 0)}
          help={currentRow && currentRow._count?.children && currentRow._count.children > 0 ? "该分类已有子分类，无法作为子分类" : "选择父级分类后，该分类将成为二级分类"}
          allowClear
        />
        <ProFormText
          name="slug"
          label="Slug (URL标识)"
          placeholder="例如：machining-parts"
          rules={[{ required: true, message: '请输入Slug' }]}
        />
        <Form.Item name="description" label="描述">
          <MultiLangInput isTextArea placeholder="请输入分类描述" />
        </Form.Item>
      </ModalForm>
    </PageContainer>
  );
}
