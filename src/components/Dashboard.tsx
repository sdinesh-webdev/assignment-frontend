import React, { useState, useEffect } from 'react';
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

  // Form states
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    loadTasks();
  }, []);

  const loadTasks = async () => {
    try {
      setLoading(true);
      const data = await fetchWithAuth('/api/tasks');
      setTasks(data);
      setError(null);
    } catch (err: any) {
      setError('Failed to load tasks. ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    try {
      setIsSubmitting(true);
      const newTask = await fetchWithAuth('/api/tasks', {
        method: 'POST',
        body: JSON.stringify({ title, description }),
      });
      setTasks([newTask, ...tasks]);
      setTitle('');
      setDescription('');
    } catch (err: any) {
      setError('Failed to create task. ' + err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleStatus = async (task: Task) => {
    const newStatus = task.status === 'pending' ? 'completed' : 'pending';
    
    // Optimistic UI update
    setTasks(tasks.map(t => t.id === task.id ? { ...t, status: newStatus } : t));

    try {
      await fetchWithAuth(`/api/tasks/${task.id}`, {
        method: 'PUT',
        body: JSON.stringify({ status: newStatus }),
      });
    } catch (err: any) {
      // Revert on failure
      setTasks(tasks.map(t => t.id === task.id ? { ...t, status: task.status } : t));
      setError('Failed to update task status.');
    }
  };

  const handleDeleteTask = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this task?')) return;

    // Optimistic UI update
    const previousTasks = [...tasks];
    setTasks(tasks.filter(t => t.id !== id));

    try {
      await fetchWithAuth(`/api/tasks/${id}`, { method: 'DELETE' });
    } catch (err: any) {
      // Revert on failure
      setTasks(previousTasks);
      setError('Failed to delete task.');
    }
  };

  return (
    <div className="dashboard-container">
      <header className="dashboard-header">
        <div className="header-content">
          <h1>My Tasks</h1>
          <div className="user-controls">
            <span className="user-email">{user.email}</span>
            <button onClick={onLogout} className="logout-button">Sign Out</button>
          </div>
        </div>
      </header>

      <main className="dashboard-main">
        {error && <div className="alert error">{error}</div>}

        <div className="dashboard-grid">
          {/* Task Creation Form */}
          <section className="task-form-section">
            <div className="glass-card">
              <h2>Add New Task</h2>
              <form onSubmit={handleCreateTask} className="task-form">
                <div className="form-group">
                  <label htmlFor="title">Task Title</label>
                  <input
                    id="title"
                    type="text"
                    placeholder="What needs to be done?"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    required
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="description">Description (Optional)</label>
                  <textarea
                    id="description"
                    placeholder="Add some details..."
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    rows={3}
                  />
                </div>
                <button type="submit" className="primary-button" disabled={isSubmitting || !title.trim()}>
                  {isSubmitting ? 'Adding...' : 'Add Task'}
                </button>
              </form>
            </div>
          </section>

          {/* Task List */}
          <section className="task-list-section">
            <div className="glass-card list-card">
              <h2>Your Tasks</h2>
              
              {loading ? (
                <div className="loading-state">Loading your tasks...</div>
              ) : tasks.length === 0 ? (
                <div className="empty-state">
                  <p>You don't have any tasks yet. Add one above!</p>
                </div>
              ) : (
                <div className="task-list">
                  {tasks.map(task => (
                    <div key={task.id} className={`task-item ${task.status === 'completed' ? 'completed' : ''}`}>
                      <div className="task-content">
                        <label className="checkbox-container">
                          <input
                            type="checkbox"
                            checked={task.status === 'completed'}
                            onChange={() => handleToggleStatus(task)}
                          />
                          <span className="checkmark"></span>
                        </label>
                        <div className="task-details">
                          <h3 className="task-title">{task.title}</h3>
                          {task.description && <p className="task-description">{task.description}</p>}
                        </div>
                      </div>
                      <button 
                        onClick={() => handleDeleteTask(task.id)}
                        className="delete-button"
                        aria-label="Delete task"
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M3 6h18"></path>
                          <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"></path>
                          <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"></path>
                        </svg>
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
