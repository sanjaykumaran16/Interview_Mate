import React, { useState, useEffect } from 'react';
import { analyticsApi } from '../services/api';
import { Link } from 'react-router-dom';
import { BookOpen, Target, Calendar, Brain, RefreshCw } from 'lucide-react';
import toast from 'react-hot-toast';

const LearningPath = () => {
  const [learningPath, setLearningPath] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    try {
      const res = await analyticsApi.getLearningPath();
      setLearningPath(res.data.learningPath);
    } catch (err) {
      console.error(err);
    }
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const handleRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
    toast.success('Learning path refreshed!');
  };

  if (loading) return (
    <div style={{ minHeight: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ width: '40px', height: '40px', border: '3px solid rgba(99,102,241,0.2)', borderTopColor: '#6366f1', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );

  const weakTopics = learningPath?.weakTopics || [];
  const dailyGoals = learningPath?.dailyGoals || [];
  const practiceQuestions = learningPath?.practiceQuestions || [];

  if (weakTopics.length === 0 && !loading) return (
    <div style={{ maxWidth: '700px', margin: '0 auto', padding: '32px 24px', textAlign: 'center' }}>
      <div style={{ fontSize: '64px', marginBottom: '16px' }}>🎯</div>
      <h1 style={{ fontSize: '24px', fontWeight: '800', marginBottom: '8px' }}>No Learning Path Yet</h1>
      <p style={{ color: '#64748b', marginBottom: '24px' }}>Complete more interviews to generate your personalized learning path.</p>
      <Link to="/interview/setup" className="btn btn-primary btn-lg">Start Practicing</Link>
    </div>
  );

  return (
    <div style={{ maxWidth: '1000px', margin: '0 auto', padding: '32px 24px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '32px', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <h1 style={{ fontSize: '28px', fontWeight: '800', marginBottom: '8px' }}>📚 Learning Path</h1>
          <p style={{ color: '#64748b' }}>Personalized study plan based on your weak areas</p>
        </div>
        <button onClick={handleRefresh} className="btn btn-secondary" disabled={refreshing}>
          <RefreshCw size={16} className={refreshing ? 'animate-spin' : ''} />
          {refreshing ? 'Refreshing...' : 'Refresh'}
        </button>
      </div>

      {/* Weak Topics */}
      {weakTopics.length > 0 && (
        <div style={{ marginBottom: '32px' }}>
          <h2 style={{ fontSize: '20px', fontWeight: '700', marginBottom: '16px' }}>⚠️ Focus Areas</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '16px' }}>
            {weakTopics.map((item, i) => (
              <div key={i} className="glass-card-static" style={{ padding: '24px', borderColor: 'rgba(239,68,68,0.15)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                  <h3 style={{ fontSize: '16px', fontWeight: '700', color: '#f1f5f9' }}>{item.topic}</h3>
                  <span style={{
                    fontSize: '18px', fontWeight: '800',
                    color: item.score < 50 ? '#ef4444' : '#f59e0b',
                    background: item.score < 50 ? 'rgba(239,68,68,0.1)' : 'rgba(245,158,11,0.1)',
                    padding: '4px 10px', borderRadius: '20px'
                  }}>{item.score || '?'}%</span>
                </div>

                <div className="progress-bar-container" style={{ marginBottom: '16px' }}>
                  <div className="progress-bar" style={{ width: `${item.score || 30}%`, background: 'linear-gradient(135deg, #ef4444, #dc2626)' }} />
                </div>

                {item.recommendations?.length > 0 && (
                  <div>
                    <div style={{ fontSize: '11px', color: '#f59e0b', fontWeight: '700', marginBottom: '8px' }}>TO DO:</div>
                    {item.recommendations.slice(0, 3).map((rec, j) => (
                      <div key={j} style={{ fontSize: '12px', color: '#94a3b8', padding: '3px 0', display: 'flex', gap: '6px' }}>
                        <span style={{ color: '#6366f1' }}>→</span> {rec}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px', marginBottom: '32px' }}>
        {/* Daily Goals */}
        {dailyGoals.length > 0 && (
          <div className="glass-card-static" style={{ padding: '24px' }}>
            <h3 style={{ fontSize: '16px', fontWeight: '700', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Calendar size={18} color="#6366f1" /> Daily Goals
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', maxHeight: '320px', overflowY: 'auto' }}>
              {dailyGoals.slice(0, 7).map((goal, i) => (
                <div key={i} style={{ padding: '12px', background: 'rgba(255,255,255,0.03)', borderRadius: '10px', borderLeft: '3px solid #6366f1' }}>
                  <div style={{ fontSize: '12px', color: '#6366f1', fontWeight: '700', marginBottom: '6px' }}>DAY {goal.day}</div>
                  {goal.tasks?.map((task, j) => (
                    <div key={j} style={{ fontSize: '12px', color: '#94a3b8', padding: '2px 0' }}>• {task}</div>
                  ))}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Practice Questions */}
        {practiceQuestions.length > 0 && (
          <div className="glass-card-static" style={{ padding: '24px' }}>
            <h3 style={{ fontSize: '16px', fontWeight: '700', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Brain size={18} color="#6366f1" /> Practice Questions
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', maxHeight: '320px', overflowY: 'auto' }}>
              {practiceQuestions.map((section, i) => (
                <div key={i}>
                  <div style={{ fontSize: '12px', color: '#f59e0b', fontWeight: '700', marginBottom: '8px' }}>{section.topic}</div>
                  {section.questions?.map((q, j) => (
                    <div key={j} style={{ fontSize: '12px', color: '#94a3b8', padding: '4px 0', borderBottom: '1px solid rgba(255,255,255,0.04)', lineHeight: '1.5' }}>
                      {j + 1}. {q}
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* CTA */}
      <div className="glass-card-static" style={{ padding: '32px', textAlign: 'center', background: 'linear-gradient(135deg, rgba(99,102,241,0.08), rgba(139,92,246,0.05))', borderColor: 'rgba(99,102,241,0.2)' }}>
        <div style={{ fontSize: '40px', marginBottom: '12px' }}>🚀</div>
        <h3 style={{ fontSize: '20px', fontWeight: '800', marginBottom: '8px' }}>Ready to Improve?</h3>
        <p style={{ color: '#64748b', marginBottom: '20px' }}>Practice the topics above with an AI interview session</p>
        <Link to="/interview/setup" className="btn btn-primary btn-lg">Start Targeted Practice</Link>
      </div>
    </div>
  );
};

export default LearningPath;
