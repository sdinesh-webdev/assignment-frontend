import React, { useState, useEffect, useCallback } from 'react';
import { fetchWithAuth } from '../api';

interface Task {
  id: string;
  title: string;
  description: string;
  status: 'pending' | 'completed';
  created_at: string;
}

type FilterTab = 'all' | 'pending' | 'completed';

interface DashboardProps {
  user: any;
  onLogout: () => void;
}

// ── Circular Progress ──────────────────────────────────────────────────────
function ProgressRing({ value, max }: { value: number; max: number }) {
  const pct = max === 0 ? 0 : Math.round((value / max) * 100);
  const r = 28;
  const circ = 2 * Math.PI * r;
  const dash = circ - (pct / 100) * circ;
  return (
    <svg width="72" height="72" viewBox="0 0 72 72">
      <circle cx="36" cy="36" r={r} fill="none" stroke="var(--border)" strokeWidth="6" />
      <circle
        cx="36" cy="36" r={r} fill="none"
        stroke="var(--primary)" strokeWidth="6"
        strokeDasharray={`${circ}`}
        strokeDashoffset={dash}
        strokeLinecap="round"
        transform="rotate(-90 36 36)"
        style={{ transition: 'stroke-dashoffset 0.6s ease' }}
      />
      <text x="36" y="41" textAnchor="middle" fontSize="14" fontWeight="700" fill="var(--text-primary)">{pct}%</text>
    </svg>
  );
}

// ── Icon helpers ───────────────────────────────────────────────────────────
const IconCheck = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="20 6 9 17 4 12"/></svg>
);
const IconTrash = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
);
const IconEdit = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
);
const IconPlus = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
);
const IconClose = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
);
const IconRefresh = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg>
);
const IconTask = () => (
  <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><line x1="9" y1="13" x2="15" y2="13"/><line x1="9" y1="17" x2="11" y2="17"/></svg>
);

export function Dashboard({ user, onLogout }: DashboardProps) {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<FilterTab>('all');

  // Create modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Edit modal state
  const [editTask, setEditTask] = useState<Task | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [isSavingEdit, setIsSavingEdit] = useState(false);

  const loadTasks = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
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

  const openEdit = (task: Task) => {
    setEditTask(task);
    setEditTitle(task.title);
    setEditDesc(task.description || '');
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTask || !editTitle.trim()) return;
    try {
      setIsSavingEdit(true);
      const updated = await fetchWithAuth(`/api/tasks/${editTask.id}`, {
        method: 'PUT',
        body: JSON.stringify({ title: editTitle.trim(), description: editDesc.trim() }),
      });
      setTasks(prev => prev.map(t => t.id === editTask.id ? { ...t, ...updated } : t));
      setEditTask(null);
    } catch (err: any) {
      setError('Could not update task — ' + err.message);
    } finally {
      setIsSavingEdit(false);
    }
  };

  const total = tasks.length;
  const done = tasks.filter(t => t.status === 'completed').length;
  const pending = total - done;

  const filteredTasks = tasks.filter(t =>
    filter === 'all' ? true : t.status === filter
  );

  const displayName = user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'User';
  const avatarLetter = displayName[0]?.toUpperCase() ?? 'U';
  const greeting = (() => {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 17) return 'Good afternoon';
    return 'Good evening';
  })();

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
          <button
            className="icon-btn-flat"
            title="Refresh tasks"
            onClick={loadTasks}
            disabled={loading}
            id="refresh-tasks-btn"
          >
            <IconRefresh />
          </button>
          <div className="user-chip">
            <div className="user-avatar">{avatarLetter}</div>
            <span className="user-name">{displayName}</span>
          </div>
          <button className="logout-btn" onClick={onLogout} id="logout-btn">Sign out</button>
        </div>
      </header>

      {/* ── Page ── */}
      <main className="page-content">

        {/* Error Banner */}
        {error && (
          <div className="alert alert-error" style={{ marginBottom: 24 }}>
            {error}
            <button
              onClick={() => setError(null)}
              style={{ float: 'right', background: 'none', border: 'none', cursor: 'pointer', fontWeight: 700, color: 'inherit' }}
            >✕</button>
          </div>
        )}

        {/* ── Hero Row ── */}
        <div className="dash-hero">
          <div className="dash-hero-text">
            <div className="dash-greeting">{greeting}, {displayName.split(' ')[0]} 👋</div>
            <div className="dash-subline">Here's an overview of your tasks today.</div>
          </div>
          <button
            className="btn btn-primary new-task-btn"
            onClick={() => setIsModalOpen(true)}
            id="new-task-btn"
          >
            <IconPlus /> New Task
          </button>
        </div>

        {/* ── Stats Row ── */}
        <div className="stats-row">
          <div className="stat-card stat-total">
            <div className="stat-icon-wrap stat-icon-blue">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 9h6M9 12h6M9 15h4"/></svg>
            </div>
            <div className="stat-info">
              <div className="stat-label">Total Tasks</div>
              <div className="stat-value all">{loading ? '—' : total}</div>
            </div>
          </div>

          <div className="stat-card stat-done">
            <div className="stat-icon-wrap stat-icon-green">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="20 6 9 17 4 12"/></svg>
            </div>
            <div className="stat-info">
              <div className="stat-label">Completed</div>
              <div className="stat-value done">{loading ? '—' : done}</div>
            </div>
          </div>

          <div className="stat-card stat-pending">
            <div className="stat-icon-wrap stat-icon-amber">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
            </div>
            <div className="stat-info">
              <div className="stat-label">Pending</div>
              <div className="stat-value todo">{loading ? '—' : pending}</div>
            </div>
          </div>

          <div className="stat-card stat-progress">
            <div className="stat-info">
              <div className="stat-label">Progress</div>
              <div className="stat-progress-bar-wrap">
                <div className="stat-progress-bar" style={{ width: total === 0 ? '0%' : `${Math.round((done / total) * 100)}%` }} />
              </div>
              <div className="stat-progress-text">{total === 0 ? '0' : Math.round((done / total) * 100)}% complete</div>
            </div>
            <ProgressRing value={done} max={total} />
          </div>
        </div>

        {/* ── Task Panel ── */}
        <div className="task-panel">
          {/* Panel Header with Filter Tabs */}
          <div className="panel-header">
            <div className="panel-title-row">
              <div className="panel-title">All Tasks</div>
              {!loading && total > 0 && (
                <span className="panel-count">{filteredTasks.length} task{filteredTasks.length !== 1 ? 's' : ''}</span>
              )}
            </div>
            <div className="filter-tabs">
              {(['all', 'pending', 'completed'] as FilterTab[]).map(tab => (
                <button
                  key={tab}
                  id={`filter-${tab}`}
                  className={`filter-tab ${filter === tab ? 'active' : ''}`}
                  onClick={() => setFilter(tab)}
                >
                  {tab === 'all' ? 'All' : tab === 'pending' ? '⏳ Pending' : '✓ Completed'}
                </button>
              ))}
            </div>
          </div>

          {/* Task List */}
          <div className="task-list">
            {loading ? (
              [...Array(4)].map((_, i) => (
                <div className="task-card-skeleton" key={i}>
                  <div className="skeleton badge-sk" />
                  <div className="skeleton-body">
                    <div className="skeleton" style={{ width: '55%' }} />
                    <div className="skeleton short" style={{ marginTop: 8, height: 12 }} />
                  </div>
                  <div className="skeleton short" style={{ width: 70 }} />
                </div>
              ))
            ) : filteredTasks.length === 0 ? (
              <div className="empty-state">
                <IconTask />
                <p>
                  {filter === 'all'
                    ? <>No tasks yet — click <strong>New Task</strong> to get started.</>
                    : `No ${filter} tasks.`}
                </p>
              </div>
            ) : (
              filteredTasks.map(task => (
                <div
                  key={task.id}
                  className={`task-card ${task.status === 'completed' ? 'task-card-done' : ''}`}
                  id={`task-${task.id}`}
                >
                  {/* Checkbox Toggle */}
                  <button
                    className={`task-checkbox ${task.status === 'completed' ? 'checked' : ''}`}
                    onClick={() => handleToggle(task)}
                    title={task.status === 'pending' ? 'Mark complete' : 'Mark pending'}
                    id={`toggle-${task.id}`}
                  >
                    {task.status === 'completed' && <IconCheck />}
                  </button>

                  {/* Content */}
                  <div className="task-body">
                    <div className={`task-title-cell ${task.status === 'completed' ? 'done' : ''}`}>
                      {task.title}
                    </div>
                    {task.description && (
                      <div className="task-desc">{task.description}</div>
                    )}
                    <div className="task-meta">
                      <span className={`badge ${task.status === 'completed' ? 'badge-completed' : 'badge-pending'}`}>
                        {task.status === 'completed' ? '✓ Done' : '● Pending'}
                      </span>
                      <span className="task-date">
                        {new Date(task.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                      </span>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="action-btns">
                    <button
                      className="icon-btn edit"
                      title="Edit task"
                      onClick={() => openEdit(task)}
                      id={`edit-${task.id}`}
                    >
                      <IconEdit />
                    </button>
                    <button
                      className="icon-btn delete"
                      title="Delete task"
                      onClick={() => handleDelete(task.id)}
                      id={`delete-${task.id}`}
                    >
                      <IconTrash />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </main>

      {/* ── Create Task Modal ── */}
      {isModalOpen && (
        <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && setIsModalOpen(false)}>
          <div className="modal">
            <div className="modal-head">
              <div>
                <h2>New Task</h2>
                <p style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 2 }}>Add a task to your workspace</p>
              </div>
              <button className="close-btn" onClick={() => setIsModalOpen(false)} aria-label="Close" id="close-create-modal">
                <IconClose />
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
                <button type="submit" className="btn btn-primary" disabled={isSubmitting || !title.trim()} id="submit-create-task">
                  {isSubmitting ? 'Saving...' : 'Add Task'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Edit Task Modal ── */}
      {editTask && (
        <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && setEditTask(null)}>
          <div className="modal">
            <div className="modal-head">
              <div>
                <h2>Edit Task</h2>
                <p style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 2 }}>Update your task details</p>
              </div>
              <button className="close-btn" onClick={() => setEditTask(null)} aria-label="Close" id="close-edit-modal">
                <IconClose />
              </button>
            </div>
            <form onSubmit={handleSaveEdit}>
              <div className="form-group">
                <label htmlFor="edit-title">Task Title <span style={{ color: 'var(--danger)' }}>*</span></label>
                <input
                  id="edit-title"
                  type="text"
                  value={editTitle}
                  onChange={e => setEditTitle(e.target.value)}
                  autoFocus
                  required
                />
              </div>
              <div className="form-group">
                <label htmlFor="edit-desc">Description</label>
                <textarea
                  id="edit-desc"
                  value={editDesc}
                  onChange={e => setEditDesc(e.target.value)}
                />
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setEditTask(null)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={isSavingEdit || !editTitle.trim()} id="submit-edit-task">
                  {isSavingEdit ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
