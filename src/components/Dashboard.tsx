import React, { useState, useEffect, useCallback } from 'react';
import { fetchWithAuth } from '../api';

interface Task {
  id: string;
  title: string;
  description: string;
  status: 'pending' | 'completed';
  created_at: string;
}

interface DashboardProps {
  user: any;
  onLogout: () => void;
}

export function Dashboard({ user, onLogout }: DashboardProps) {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const loadTasks = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      await new Promise(r => setTimeout(r, 1200)); // skeleton anti-flicker
      const data = await fetchWithAuth('/api/tasks');
      setTasks(Array.isArray(data) ? data : []);
    } catch (err: any) {
      setError('Failed to load tasks — ' + err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadTasks(); }, [loadTasks]);

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    try {
      setIsSubmitting(true);
      const newTask = await fetchWithAuth('/api/tasks', {
        method: 'POST',
        body: JSON.stringify({ title: title.trim(), description: description.trim() }),
      });
      setTasks(prev => [newTask, ...prev]);
      setTitle('');
      setDescription('');
      setIsModalOpen(false);
    } catch (err: any) {
      setError('Could not create task — ' + err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggle = async (task: Task) => {
    const next = task.status === 'pending' ? 'completed' : 'pending';
    setTasks(prev => prev.map(t => t.id === task.id ? { ...t, status: next } : t));
    try {
      await fetchWithAuth(`/api/tasks/${task.id}`, {
        method: 'PUT',
        body: JSON.stringify({ status: next }),
      });
    } catch {
      setTasks(prev => prev.map(t => t.id === task.id ? { ...t, status: task.status } : t));
      setError('Could not update task status.');
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this task?')) return;
    const prev = [...tasks];
    setTasks(tasks.filter(t => t.id !== id));
    try {
      await fetchWithAuth(`/api/tasks/${id}`, { method: 'DELETE' });
    } catch {
      setTasks(prev);
      setError('Could not delete task.');
    }
  };

  const total = tasks.length;
  const done = tasks.filter(t => t.status === 'completed').length;
  const pending = total - done;

  // Avatar initial from email
  const avatarLetter = user?.email?.[0]?.toUpperCase() ?? 'U';

  return (
    <div className="app-shell">
      {/* ── Top Bar ── */}
      <header className="topbar">
        <div className="topbar-brand">
          <div className="topbar-brand-icon">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>
          </div>
          <span className="topbar-brand-name">TaskFlow</span>
        </div>
        <div className="topbar-actions">
          <div className="user-chip">
            <div className="user-avatar">{avatarLetter}</div>
            {user.email}
          </div>
          <button className="logout-btn" onClick={onLogout}>Sign out</button>
        </div>
      </header>

      {/* ── Page ── */}
      <main className="page-content">
        {error && (
          <div className="alert alert-error" style={{ marginBottom: 20 }}>
            {error}
            <button onClick={() => setError(null)} style={{ float: 'right', background: 'none', border: 'none', cursor: 'pointer', fontWeight: 700 }}>✕</button>
          </div>
        )}

        {/* Header */}
        <div className="page-header">
          <div>
            <div className="page-title">My Tasks</div>
            <div className="page-subtitle">Manage and track your work in one place</div>
          </div>
          <button className="btn btn-primary" style={{ width: 'auto' }} onClick={() => setIsModalOpen(true)}>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
            New Task
          </button>
        </div>

        {/* Stats */}
        <div className="stats-row">
          <div className="stat-card">
            <div className="stat-label">Total</div>
            <div className="stat-value all">{loading ? '—' : total}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Completed</div>
            <div className="stat-value done">{loading ? '—' : done}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Pending</div>
            <div className="stat-value todo">{loading ? '—' : pending}</div>
          </div>
        </div>

        {/* Table Card */}
        <div className="card">
          <div className="card-header">
            <div className="card-title">All Tasks</div>
            {!loading && total > 0 && (
              <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                {done}/{total} completed
              </span>
            )}
          </div>

          <table>
            <thead>
              <tr>
                <th>Status</th>
                <th>Task</th>
                <th style={{ display: 'none' }}>Description</th>
                <th>Date</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                [...Array(4)].map((_, i) => (
                  <tr key={i}>
                    <td><div className="skeleton badge-sk" /></td>
                    <td><div className="skeleton" /><div className="skeleton short" style={{ marginTop: 6, height: 12 }} /></td>
                    <td style={{ display: 'none' }}></td>
                    <td><div className="skeleton short" /></td>
                    <td style={{ textAlign: 'right' }}><div className="skeleton badge-sk" style={{ marginLeft: 'auto' }} /></td>
                  </tr>
                ))
              ) : tasks.length === 0 ? (
                <tr>
                  <td colSpan={4}>
                    <div className="empty-state">
                      <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><line x1="9" y1="13" x2="15" y2="13"/><line x1="9" y1="17" x2="11" y2="17"/></svg>
                      <p>No tasks yet — click <strong>New Task</strong> to get started.</p>
                    </div>
                  </td>
                </tr>
              ) : (
                tasks.map(task => (
                  <tr key={task.id}>
                    <td>
                      <span className={`badge ${task.status === 'completed' ? 'badge-completed' : 'badge-pending'}`}>
                        {task.status === 'completed' ? '✓ Done' : '● Pending'}
                      </span>
                    </td>
                    <td>
                      <div className={`task-title-cell ${task.status === 'completed' ? 'done' : ''}`}>
                        {task.title}
                      </div>
                      {task.description && (
                        <div className="task-desc">{task.description}</div>
                      )}
                    </td>
                    <td style={{ color: 'var(--text-muted)', fontSize: 13 }}>
                      {new Date(task.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                    </td>
                    <td>
                      <div className="action-btns">
                        <button
                          className="icon-btn complete"
                          title={task.status === 'pending' ? 'Mark complete' : 'Mark pending'}
                          onClick={() => handleToggle(task)}
                        >
                          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="20 6 9 17 4 12"/></svg>
                        </button>
                        <button
                          className="icon-btn delete"
                          title="Delete task"
                          onClick={() => handleDelete(task.id)}
                        >
                          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </main>

      {/* ── Create Task Modal ── */}
      {isModalOpen && (
        <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && setIsModalOpen(false)}>
          <div className="modal">
            <div className="modal-head">
              <h2>New Task</h2>
              <button className="close-btn" onClick={() => setIsModalOpen(false)} aria-label="Close">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
              </button>
            </div>
            <form onSubmit={handleCreateTask}>
              <div className="form-group">
                <label htmlFor="task-title">Task Title <span style={{ color: 'var(--danger)' }}>*</span></label>
                <input
                  id="task-title"
                  type="text"
                  placeholder="e.g. Update project documentation"
                  value={title}
                  onChange={e => setTitle(e.target.value)}
                  autoFocus
                  required
                />
              </div>
              <div className="form-group">
                <label htmlFor="task-desc">Description <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}>(optional)</span></label>
                <textarea
                  id="task-desc"
                  placeholder="Any details, context, or notes..."
                  value={description}
                  onChange={e => setDescription(e.target.value)}
                />
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setIsModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={isSubmitting || !title.trim()}>
                  {isSubmitting ? 'Saving...' : 'Add Task'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
