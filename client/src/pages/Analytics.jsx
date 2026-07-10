import React, { useState, useEffect } from 'react';
import { analyticsApi } from '../services/api';
import {
  LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer,
  BarChart, Bar, PieChart, Pie, Cell, Legend
} from 'recharts';

const COLORS = ['#6366f1', '#10b981', '#f59e0b', '#ef4444', '#06b6d4', '#8b5cf6'];

const Analytics = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    analyticsApi.getDashboard()
      .then(res => setData(res.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return (
    <div style={{ minHeight: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ width: '40px', height: '40px', border: '3px solid rgba(99,102,241,0.2)', borderTopColor: '#6366f1', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );

  const charts = data?.charts || {};
  const skillHeatmap = data?.skillHeatmap || [];
  const stats = data?.stats || {};

  const noData = !data || (charts.scoreTrend?.length === 0 && skillHeatmap.length === 0);

  if (noData) return (
    <div style={{ maxWidth: '800px', margin: '0 auto', padding: '32px 24px', textAlign: 'center' }}>
      <div style={{ fontSize: '64px', marginBottom: '16px' }}>📊</div>
      <h1 style={{ fontSize: '24px', fontWeight: '800', marginBottom: '8px' }}>No Analytics Yet</h1>
      <p style={{ color: '#64748b', marginBottom: '24px' }}>Complete interviews to see your performance analytics and skill heatmap.</p>
      <a href="/interview/setup" className="btn btn-primary btn-lg">Start Your First Interview</a>
    </div>
  );

  return (
    <div style={{ maxWidth: '1100px', margin: '0 auto', padding: '32px 24px' }}>
      <div style={{ marginBottom: '32px' }}>
        <h1 style={{ fontSize: '28px', fontWeight: '800', marginBottom: '8px' }}>📊 Performance Analytics</h1>
        <p style={{ color: '#64748b' }}>Track your interview performance and identify improvement areas</p>
      </div>

      {/* Summary Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '16px', marginBottom: '32px' }}>
        {[
          { label: 'Interviews', value: stats.totalInterviews || 0, color: '#6366f1' },
          { label: 'Avg Score', value: `${stats.avgScore || 0}/100`, color: '#10b981' },
          { label: 'Best Score', value: `${stats.bestScore || 0}/100`, color: '#f59e0b' },
          { label: 'Current XP', value: stats.xp || 0, color: '#8b5cf6' },
          { label: 'Streak', value: `${stats.streak || 0} days`, color: '#ef4444' }
        ].map(({ label, value, color }) => (
          <div key={label} className="glass-card" style={{ padding: '20px', textAlign: 'center' }}>
            <div style={{ fontSize: '22px', fontWeight: '800', color, marginBottom: '4px' }}>{value}</div>
            <div style={{ fontSize: '12px', color: '#64748b' }}>{label}</div>
          </div>
        ))}
      </div>

      {/* Score Trend */}
      {charts.scoreTrend?.length > 0 && (
        <div className="glass-card-static" style={{ padding: '24px', marginBottom: '24px' }}>
          <h3 style={{ fontSize: '16px', fontWeight: '700', marginBottom: '20px' }}>📈 Score Trend</h3>
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={charts.scoreTrend}>
              <XAxis dataKey="interview" tick={{ fill: '#64748b', fontSize: 11 }} />
              <YAxis domain={[0, 100]} tick={{ fill: '#64748b', fontSize: 11 }} />
              <Tooltip
                contentStyle={{ background: 'rgba(13,21,38,0.95)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '10px' }}
                labelStyle={{ color: '#f1f5f9' }}
                formatter={(val, name) => [`${Math.round(val)}/100`, 'Score']}
              />
              <Line type="monotone" dataKey="score" stroke="#6366f1" strokeWidth={3} dot={{ fill: '#6366f1', r: 5 }} activeDot={{ r: 7 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px', marginBottom: '24px' }}>
        {/* Topic Bar Chart */}
        {charts.topicBarData?.length > 0 && (
          <div className="glass-card-static" style={{ padding: '24px' }}>
            <h3 style={{ fontSize: '16px', fontWeight: '700', marginBottom: '20px' }}>📊 Topic Scores</h3>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={charts.topicBarData} layout="vertical">
                <XAxis type="number" domain={[0, 100]} tick={{ fill: '#64748b', fontSize: 10 }} />
                <YAxis dataKey="topic" type="category" tick={{ fill: '#64748b', fontSize: 10 }} width={80} />
                <Tooltip
                  contentStyle={{ background: 'rgba(13,21,38,0.95)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '10px' }}
                  formatter={(val) => [`${Math.round(val)}/100`, 'Score']}
                />
                <Bar dataKey="score" fill="#6366f1" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}

        {/* Category Pie */}
        {charts.categoryDistribution?.length > 0 && (
          <div className="glass-card-static" style={{ padding: '24px' }}>
            <h3 style={{ fontSize: '16px', fontWeight: '700', marginBottom: '20px' }}>🥧 Practice Distribution</h3>
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie data={charts.categoryDistribution} cx="50%" cy="50%" innerRadius={50} outerRadius={80} dataKey="value" paddingAngle={3}>
                  {charts.categoryDistribution.map((entry, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ background: 'rgba(13,21,38,0.95)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '10px' }} />
                <Legend formatter={(val) => <span style={{ color: '#94a3b8', fontSize: '12px' }}>{val}</span>} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Skill Heatmap */}
      {skillHeatmap.length > 0 && (
        <div className="glass-card-static" style={{ padding: '24px', marginBottom: '24px' }}>
          <h3 style={{ fontSize: '16px', fontWeight: '700', marginBottom: '20px' }}>🌡️ Skill Heatmap</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {skillHeatmap.map(({ topic, score, count }) => (
              <div key={topic}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                  <span style={{ fontSize: '14px', color: '#94a3b8', fontWeight: '500' }}>
                    {topic.replace('_', ' ')} <span style={{ color: '#475569', fontSize: '11px' }}>({count} attempts)</span>
                  </span>
                  <span style={{ fontSize: '14px', fontWeight: '800', color: score >= 80 ? '#10b981' : score >= 60 ? '#f59e0b' : '#ef4444' }}>{score}%</span>
                </div>
                <div className="progress-bar-container">
                  <div className="progress-bar" style={{ width: `${score}%`, background: score >= 80 ? 'linear-gradient(135deg, #10b981, #059669)' : score >= 60 ? 'linear-gradient(135deg, #f59e0b, #ef4444)' : 'linear-gradient(135deg, #ef4444, #dc2626)' }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Weak/Strong Topics */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
        {data?.weakTopics?.length > 0 && (
          <div className="glass-card-static" style={{ padding: '20px', borderColor: 'rgba(239,68,68,0.2)' }}>
            <h3 style={{ fontSize: '15px', fontWeight: '700', marginBottom: '14px', color: '#ef4444' }}>⚠️ Weak Topics</h3>
            {data.weakTopics.map(topic => (
              <div key={topic} style={{ fontSize: '13px', color: '#94a3b8', padding: '4px 0', display: 'flex', gap: '8px', alignItems: 'center' }}>
                <span style={{ color: '#ef4444' }}>•</span> {topic}
              </div>
            ))}
          </div>
        )}
        {data?.strongTopics?.length > 0 && (
          <div className="glass-card-static" style={{ padding: '20px', borderColor: 'rgba(16,185,129,0.2)' }}>
            <h3 style={{ fontSize: '15px', fontWeight: '700', marginBottom: '14px', color: '#10b981' }}>✅ Strong Topics</h3>
            {data.strongTopics.map(topic => (
              <div key={topic} style={{ fontSize: '13px', color: '#94a3b8', padding: '4px 0', display: 'flex', gap: '8px', alignItems: 'center' }}>
                <span style={{ color: '#10b981' }}>•</span> {topic}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Analytics;
