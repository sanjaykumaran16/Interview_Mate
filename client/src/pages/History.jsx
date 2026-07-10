import React, { useState, useEffect } from 'react';
import { interviewApi } from '../services/api';
import { Link } from 'react-router-dom';
import { CheckCircle, Clock, Trash2, Eye, Download } from 'lucide-react';

const DIFF_COLORS = { BEGINNER: '#10b981', INTERMEDIATE: '#f59e0b', ADVANCED: '#ef4444' };

const History = () => {
  const [interviews, setInterviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({});
  const [filter, setFilter] = useState('ALL');

  useEffect(() => {
    setLoading(true);
    const params = { page, limit: 10 };
    if (filter !== 'ALL') params.status = filter;
    interviewApi.list(params)
      .then(res => {
        setInterviews(res.data.interviews);
        setPagination(res.data.pagination);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [page, filter]);

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this interview?')) return;
    try {
      await interviewApi.delete(id);
      setInterviews(prev => prev.filter(iv => iv.id !== id));
    } catch { alert('Failed to delete'); }
  };

  const handleDownload = async (id) => {
    try {
      const res = await interviewApi.getTranscript(id);
      const blob = new Blob([res.data], { type: 'text/plain' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = `interview-${id}.txt`; a.click();
    } catch { alert('Transcript not available for incomplete interviews'); }
  };

  return (
    <div style={{ maxWidth: '1000px', margin: '0 auto', padding: '32px 24px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '32px', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <h1 style={{ fontSize: '28px', fontWeight: '800', marginBottom: '8px' }}>📁 Interview History</h1>
          <p style={{ color: '#64748b' }}>Review all your past interview sessions</p>
        </div>
        <Link to="/interview/setup" className="btn btn-primary">+ New Interview</Link>
      </div>

      {/* Filters */}
      <div style={{ display: 'flex', gap: '8px', marginBottom: '24px' }}>
        {['ALL', 'COMPLETED', 'IN_PROGRESS', 'PENDING'].map(f => (
          <button key={f} onClick={() => { setFilter(f); setPage(1); }}
            className={`btn btn-sm ${filter === f ? 'btn-primary' : 'btn-secondary'}`}>
            {f === 'ALL' ? 'All' : f.replace('_', ' ')}
          </button>
        ))}
      </div>

      {loading ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {Array.from({ length: 5 }).map((_, i) => <div key={i} className="skeleton" style={{ height: '80px', borderRadius: '12px' }} />)}
        </div>
      ) : interviews.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '60px', color: '#64748b' }}>
          <div style={{ fontSize: '48px', marginBottom: '16px' }}>📭</div>
          <p style={{ marginBottom: '16px' }}>No interviews found</p>
          <Link to="/interview/setup" className="btn btn-primary">Start Your First Interview</Link>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {interviews.map(iv => (
            <div key={iv.id} className="glass-card" style={{ padding: '20px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
                <div style={{
                  width: '44px', height: '44px', borderRadius: '12px', flexShrink: 0,
                  background: iv.status === 'COMPLETED' ? 'rgba(16,185,129,0.15)' : 'rgba(99,102,241,0.15)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center'
                }}>
                  {iv.status === 'COMPLETED' ? <CheckCircle size={22} color="#10b981" /> : <Clock size={22} color="#6366f1" />}
                </div>

                <div style={{ flex: 1, minWidth: '200px' }}>
                  <div style={{ fontWeight: '700', fontSize: '15px', marginBottom: '4px' }}>{iv.title}</div>
                  <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                    <span style={{ fontSize: '12px', color: '#64748b' }}>{new Date(iv.createdAt).toLocaleDateString()}</span>
                    <span style={{ fontSize: '11px', fontWeight: '600', color: DIFF_COLORS[iv.difficulty], background: `${DIFF_COLORS[iv.difficulty]}15`, padding: '2px 8px', borderRadius: '12px' }}>
                      {iv.difficulty}
                    </span>
                    <span style={{ fontSize: '11px', color: iv.status === 'COMPLETED' ? '#10b981' : '#64748b' }}>
                      {iv.status.replace('_', ' ')}
                    </span>
                    <span style={{ fontSize: '11px', color: '#475569' }}>
                      {iv._count?.questions || 0} questions
                    </span>
                  </div>
                </div>

                {iv.totalScore != null && (
                  <div style={{
                    fontSize: '22px', fontWeight: '900', flexShrink: 0,
                    color: iv.totalScore >= 80 ? '#10b981' : iv.totalScore >= 60 ? '#f59e0b' : '#ef4444'
                  }}>
                    {Math.round(iv.totalScore)}/100
                  </div>
                )}

                <div style={{ display: 'flex', gap: '8px', flexShrink: 0 }}>
                  {iv.status === 'COMPLETED' && (
                    <>
                      <Link to={`/interview/${iv.id}/results`} className="btn btn-secondary btn-sm" title="View Results">
                        <Eye size={14} />
                      </Link>
                      <button onClick={() => handleDownload(iv.id)} className="btn btn-secondary btn-sm" title="Download Transcript">
                        <Download size={14} />
                      </button>
                    </>
                  )}
                  {iv.status !== 'COMPLETED' && (
                    <Link to={`/interview/${iv.id}`} className="btn btn-primary btn-sm">Continue</Link>
                  )}
                  <button onClick={() => handleDelete(iv.id)} className="btn btn-ghost btn-sm" title="Delete" style={{ color: '#ef4444' }}>
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Pagination */}
      {pagination.totalPages > 1 && (
        <div style={{ display: 'flex', justifyContent: 'center', gap: '8px', marginTop: '24px' }}>
          <button className="btn btn-secondary btn-sm" disabled={page === 1} onClick={() => setPage(p => p - 1)}>← Prev</button>
          <span style={{ padding: '8px 16px', color: '#64748b', fontSize: '13px' }}>
            Page {page} of {pagination.totalPages}
          </span>
          <button className="btn btn-secondary btn-sm" disabled={page === pagination.totalPages} onClick={() => setPage(p => p + 1)}>Next →</button>
        </div>
      )}
    </div>
  );
};

export default History;
