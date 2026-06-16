import { useState, useEffect } from 'react';
import { userApi } from '../api';
import { User } from '../types';

const ROLE_LABELS: Record<string, string> = {
  inspector: '巡检员',
  repairer: '维修员'
};

export default function UserManagement() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterRole, setFilterRole] = useState<string>('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showResetModal, setShowResetModal] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);

  const [formData, setFormData] = useState({
    username: '',
    password: '',
    role: 'inspector',
    real_name: ''
  });

  const [editRealName, setEditRealName] = useState('');
  const [resetPassword, setResetPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const data = await userApi.list(filterRole || undefined);
      setUsers(data);
    } catch (err: any) {
      console.error('获取用户列表失败:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, [filterRole]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      await userApi.create(formData);
      setShowCreateModal(false);
      resetCreateForm();
      fetchUsers();
    } catch (err: any) {
      setError(err.message || '创建失败');
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      if (selectedUser) {
        await userApi.update(selectedUser.id, { real_name: editRealName });
        setShowEditModal(false);
        fetchUsers();
      }
    } catch (err: any) {
      setError(err.message || '修改失败');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      if (selectedUser) {
        await userApi.resetPassword(selectedUser.id, resetPassword);
        setShowResetModal(false);
        fetchUsers();
      }
    } catch (err: any) {
      setError(err.message || '重置失败');
    } finally {
      setSubmitting(false);
    }
  };

  const resetCreateForm = () => {
    setFormData({
      username: '',
      password: '',
      role: 'inspector',
      real_name: ''
    });
    setError('');
  };

  const openEditModal = (user: User) => {
    setSelectedUser(user);
    setEditRealName(user.real_name);
    setError('');
    setShowEditModal(true);
  };

  const openResetModal = (user: User) => {
    setSelectedUser(user);
    setResetPassword('');
    setError('');
    setShowResetModal(true);
  };

  if (loading) return <div className="loading"><div className="spinner" /><span>加载用户列表...</span></div>;

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <h2 className="page-title">{'\u{1F465}'} 账号管理</h2>
        <button
          className="btn btn-primary"
          onClick={() => { resetCreateForm(); setShowCreateModal(true); }}
        >
          {'\u{2795}'} 新增账号
        </button>
      </div>

      <div className="card" style={{ marginBottom: 20 }}>
        <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
          <span className="text-muted">角色筛选：</span>
          <select
            className="form-input"
            style={{ width: 160 }}
            value={filterRole}
            onChange={e => setFilterRole(e.target.value)}
          >
            <option value="">全部</option>
            <option value="inspector">巡检员</option>
            <option value="repairer">维修员</option>
          </select>
          <span className="text-muted text-sm">共 {users.length} 个账号</span>
        </div>
      </div>

      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <table className="data-table">
          <thead>
            <tr>
              <th style={{ width: 60 }}>序号</th>
              <th>用户名</th>
              <th>姓名</th>
              <th>角色</th>
              <th>创建时间</th>
              <th style={{ width: 200 }}>操作</th>
            </tr>
          </thead>
          <tbody>
            {users.length > 0 ? (
              users.map((user, index) => (
                <tr key={user.id}>
                  <td>{index + 1}</td>
                  <td style={{ fontWeight: 600 }}>{user.username}</td>
                  <td>{user.real_name}</td>
                  <td>
                    <span className={`badge badge-${user.role}`}>
                      {ROLE_LABELS[user.role] || user.role}
                    </span>
                  </td>
                  <td className="text-muted">
                    {user.created_at ? new Date(user.created_at).toLocaleString('zh-CN', {
                      year: 'numeric',
                      month: '2-digit',
                      day: '2-digit',
                      hour: '2-digit',
                      minute: '2-digit'
                    }) : '-'}
                  </td>
                  <td>
                    <button
                      className="btn btn-sm btn-outline"
                      style={{ marginRight: 8 }}
                      onClick={() => openEditModal(user)}
                    >
                      修改姓名
                    </button>
                    <button
                      className="btn btn-sm btn-warning"
                      onClick={() => openResetModal(user)}
                    >
                      重置密码
                    </button>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={6}>
                  <div className="empty-state" style={{ padding: 40 }}>
                    <div className="empty-state-text">暂无用户数据</div>
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {showCreateModal && (
        <div className="modal-overlay" onClick={() => setShowCreateModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>{'\u{2795}'} 新增账号</h3>
              <button className="modal-close" onClick={() => setShowCreateModal(false)}>{'\u{2715}'}</button>
            </div>
            <div className="modal-body">
              {error && <div className="alert alert-error">{error}</div>}
              <form onSubmit={handleCreate}>
                <div className="form-group">
                  <label className="form-label">用户名 <span style={{ color: '#e53935' }}>*</span></label>
                  <input
                    type="text"
                    className="form-input"
                    value={formData.username}
                    onChange={e => setFormData({ ...formData, username: e.target.value })}
                    placeholder="请输入用户名"
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">密码 <span style={{ color: '#e53935' }}>*</span></label>
                  <input
                    type="password"
                    className="form-input"
                    value={formData.password}
                    onChange={e => setFormData({ ...formData, password: e.target.value })}
                    placeholder="请输入密码（至少6位）"
                    required
                    minLength={6}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">角色 <span style={{ color: '#e53935' }}>*</span></label>
                  <select
                    className="form-input"
                    value={formData.role}
                    onChange={e => setFormData({ ...formData, role: e.target.value })}
                  >
                    <option value="inspector">巡检员</option>
                    <option value="repairer">维修员</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">真实姓名 <span style={{ color: '#e53935' }}>*</span></label>
                  <input
                    type="text"
                    className="form-input"
                    value={formData.real_name}
                    onChange={e => setFormData({ ...formData, real_name: e.target.value })}
                    placeholder="请输入真实姓名"
                    required
                  />
                </div>
                <div style={{ display: 'flex', gap: 12, marginTop: 20 }}>
                  <button
                    type="button"
                    className="btn btn-outline"
                    style={{ flex: 1 }}
                    onClick={() => setShowCreateModal(false)}
                  >
                    取消
                  </button>
                  <button
                    type="submit"
                    className="btn btn-primary"
                    style={{ flex: 1 }}
                    disabled={submitting}
                  >
                    {submitting ? '创建中...' : '创建'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {showEditModal && selectedUser && (
        <div className="modal-overlay" onClick={() => setShowEditModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>{'\u{270F}\u{FE0F}'} 修改姓名</h3>
              <button className="modal-close" onClick={() => setShowEditModal(false)}>{'\u{2715}'}</button>
            </div>
            <div className="modal-body">
              {error && <div className="alert alert-error">{error}</div>}
              <form onSubmit={handleEdit}>
                <div className="form-group">
                  <label className="form-label">用户名</label>
                  <input
                    type="text"
                    className="form-input"
                    value={selectedUser.username}
                    disabled
                    style={{ background: '#f5f5f5', color: '#999' }}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">真实姓名 <span style={{ color: '#e53935' }}>*</span></label>
                  <input
                    type="text"
                    className="form-input"
                    value={editRealName}
                    onChange={e => setEditRealName(e.target.value)}
                    placeholder="请输入真实姓名"
                    required
                    autoFocus
                  />
                </div>
                <div style={{ display: 'flex', gap: 12, marginTop: 20 }}>
                  <button
                    type="button"
                    className="btn btn-outline"
                    style={{ flex: 1 }}
                    onClick={() => setShowEditModal(false)}
                  >
                    取消
                  </button>
                  <button
                    type="submit"
                    className="btn btn-primary"
                    style={{ flex: 1 }}
                    disabled={submitting}
                  >
                    {submitting ? '保存中...' : '保存'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {showResetModal && selectedUser && (
        <div className="modal-overlay" onClick={() => setShowResetModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>{'\u{1F511}'} 重置密码</h3>
              <button className="modal-close" onClick={() => setShowResetModal(false)}>{'\u{2715}'}</button>
            </div>
            <div className="modal-body">
              {error && <div className="alert alert-error">{error}</div>}
              <div className="alert alert-info" style={{ marginBottom: 16 }}>
                正在为用户 <strong>{selectedUser.username}</strong>（{selectedUser.real_name}）重置密码
              </div>
              <form onSubmit={handleResetPassword}>
                <div className="form-group">
                  <label className="form-label">新密码 <span style={{ color: '#e53935' }}>*</span></label>
                  <input
                    type="password"
                    className="form-input"
                    value={resetPassword}
                    onChange={e => setResetPassword(e.target.value)}
                    placeholder="请输入新密码（至少6位）"
                    required
                    minLength={6}
                    autoFocus
                  />
                </div>
                <div style={{ display: 'flex', gap: 12, marginTop: 20 }}>
                  <button
                    type="button"
                    className="btn btn-outline"
                    style={{ flex: 1 }}
                    onClick={() => setShowResetModal(false)}
                  >
                    取消
                  </button>
                  <button
                    type="submit"
                    className="btn btn-warning"
                    style={{ flex: 1 }}
                    disabled={submitting}
                  >
                    {submitting ? '重置中...' : '确认重置'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
