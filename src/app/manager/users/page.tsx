'use client';

import { getPasswordError as validatePassword } from '@/lib/password-policy';
import { useState } from 'react';
import { Pencil, Plus, ShieldCheck, Trash2, UserRound } from 'lucide-react';
import { toast } from 'sonner';
import { Choice, EditorDialog, Results, SearchField, writeContent } from '@/components/admin/ContentUI';
import { ConfirmDelete, Field, ManagerPage, Pagination, Panel, managerRequest, useManagerData } from '@/components/admin/ManagerUI';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

type User = { id: number; username: string; role: 'ADMIN' | 'EDITOR'; createdAt: string };
const roles = { ADMIN: '管理员', EDITOR: '编辑' };
const pageSize = 10;

function UserEditor({ user, close, refresh }: { user?: User; close: () => void; refresh: () => void }) {
  const [username, setUsername] = useState(user?.username || '');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<string>(user?.role || 'EDITOR');
  const issue = password && validatePassword(password);

  async function save() {
    if (!username.trim()) throw new Error('请输入用户名');
    if (issue) throw new Error(issue);
    const result = await writeContent<{ signInRequired?: boolean }>(user ? '/api/users/' + user.id : '/api/users', {
      username: username.trim(),
      password: password || undefined,
      role,
    }, user ? 'PUT' : 'POST');
    if (result.signInRequired) {
      toast.success('密码已更新，请重新登录');
      window.location.replace('/manager/login');
      return;
    }
    toast.success(user ? '用户信息已保存' : '用户已创建');
    refresh();
  }

  return (
    <EditorDialog title={user ? '编辑用户' : '新增用户'} confirm={user ? '保存更改' : '创建用户'}
      description="管理员可访问全部功能，编辑仅可管理产品。" onSave={save} onClose={close}>
      <Field label="用户名" htmlFor="username">
        <Input required maxLength={80} id="username" value={username} disabled={!!user}
          autoComplete="off" onChange={event => setUsername(event.target.value)} />
      </Field>
      <Field label={user ? '新密码' : '密码'} htmlFor="password"
        hint="使用 8 至 64 位字符，包含大小写字母、数字和特殊字符。">
        <Input type="password" id="password" value={password} required={!user}
          placeholder={user ? '留空则保留当前密码' : '输入初始密码'} autoComplete="new-password"
          onChange={event => setPassword(event.target.value)} aria-invalid={Boolean(issue)} />
        {issue && <p className="text-sm text-destructive" aria-live="polite">{issue}</p>}
      </Field>
      <Choice label="角色" value={role} onChange={setRole}
        options={Object.entries(roles).map(([value, label]) => ({ value, label }))} />
    </EditorDialog>
  );
}

export default function UserManagement() {
  const { data, loading, error, refresh } = useManagerData<{ data: User[] }>('/api/users');
  const [editing, setEditing] = useState<User | 'new' | null>(null);
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const users = (data?.data || []).filter(user => user.username.toLowerCase().includes(query.trim().toLowerCase()));
  const currentPage = Math.min(page, Math.max(1, Math.ceil(users.length / pageSize)));
  const visible = users.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  async function remove(user: User) {
    await managerRequest('/api/users/' + user.id, { method: 'DELETE' });
    toast.success('用户已删除');
    refresh();
  }

  return (
    <ManagerPage title="用户管理" actions={<Button onClick={() => setEditing('new')}><Plus />新增用户</Button>}>
      <Panel className="p-0 md:p-0">
        <div className="border-b p-4 sm:px-5">
          <SearchField label="搜索用户名" value={query} onChange={value => { setQuery(value); setPage(1); }} />
        </div>
        <Results loading={loading} error={error} refresh={refresh}
          empty={!users.length ? (query ? '没有匹配的用户' : '暂无用户') : undefined}>
          <ul className="divide-y">
            {visible.map(user => {
              const Icon = user.role === 'ADMIN' ? ShieldCheck : UserRound;
              return (
                <li key={user.id} className="flex flex-wrap items-center gap-3 px-4 py-3 sm:px-5">
                  <div className="hidden size-10 shrink-0 place-items-center rounded-full bg-muted text-muted-foreground sm:grid" aria-hidden>
                    <Icon className="size-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-medium">{user.username}</h2>
                      <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">{roles[user.role]}</span>
                    </div>
                    <div className="mt-1 text-[0.8125rem] text-muted-foreground">
                      创建于 <time dateTime={user.createdAt}>{new Date(user.createdAt).toLocaleString('zh-CN')}</time>
                    </div>
                  </div>
                  <div className="flex gap-1">
                    <Button variant="ghost" size="icon" aria-label={'编辑 ' + user.username} title="编辑" onClick={() => setEditing(user)}>
                      <Pencil />
                    </Button>
                    <ConfirmDelete title="删除用户？" description={'「' + user.username + '」将无法再登录后台。删除后无法恢复。'}
                      onConfirm={() => remove(user)}>
                      <Button variant="ghost" size="icon" aria-label={'删除 ' + user.username}
                        disabled={user.id === 1} title={user.id === 1 ? '无法删除初始管理员' : '删除'}
                        className="text-destructive hover:text-destructive"><Trash2 /></Button>
                    </ConfirmDelete>
                  </div>
                </li>
              );
            })}
          </ul>
          <Pagination page={currentPage} pageSize={pageSize} total={users.length} onChange={setPage} />
        </Results>
      </Panel>
      {editing && <UserEditor user={editing === 'new' ? undefined : editing} close={() => setEditing(null)} refresh={refresh} />}
    </ManagerPage>
  );
}
