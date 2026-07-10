import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { analyticsApi } from '../services/api';
import { Link } from 'react-router-dom';
import {
  Brain, TrendingUp, Target, Flame, Zap, Star,
  ChevronRight, Play, BarChart3, FileText, BookOpen,
  Trophy, Clock, CheckCircle
} from 'lucide-react';

import { getGamificationFromXp } from '../utils/gamification';

const Dashboard = () => {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    analyticsApi.getDashboard()
      .then(res => setData(res.data))
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, []);

  const stats = data?.stats || {};
  const xp = stats.xp ?? user?.xp ?? 0;
  const gamification = getGamificationFromXp(xp);
  const { level, levelName, nextLevelXP, progress, isMaxLevel } = gamification;

  const statCards = [
    {
      icon: Target, label: 'Total Interviews', value: stats.totalInterviews || 0,
      color: '#6366f1', bg: 'rgba(99,102,241,0.1)'
    },
    {
      icon: TrendingUp, label: 'Avg Score', value: `${stats.avgScore || 0}/100`,
      color: '#10b981', bg: 'rgba(16,185,129,0.1)'
    },
    {
      icon: Trophy, label: 'Best Score', value: `${stats.bestScore || 0}/100`,
      color: '#f59e0b', bg: 'rgba(245,158,11,0.1)'
    },
    {
      icon: Flame, label: 'Day Streak', value: `${stats.streak || user?.streak || 0} days`,
      color: '#ef4444', bg: 'rgba(239,68,68,0.1)'
    }
  ];

  const quickActions = [
    { to: '/interview/setup', icon: Play, label: 'Start Interview', desc: 'Begin a new AI mock interview', primary: true },
    { to: '/resume', icon: FileText, label: 'Upload Resume', desc: 'Get personalized questions', primary: false },
    { to: '/analytics', icon: BarChart3, label: 'Analytics', desc: 'View your performance charts', primary: false },
    { to: '/learning-path', icon: BookOpen, label: 'Learning Path', desc: 'Focus on weak topics', primary: false }
  ];

  return (
    <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '32px 24px' }}>
      {/* Header */}
      <div className="animate-fadeInUp" style={{ marginBottom: '32px' }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px' }}>
          <div>
            <h1 style={{ fontSize: '28px', fontWeight: '800', marginBottom: '6px' }}>
              Hey, {user?.name?.split(' ')[0]} 👋
            </h1>
            <p style={{ color: '#64748b', fontSize: '15px' }}>
              {stats.totalInterviews === 0
                ? 'Ready to start your interview journey? 🚀'
                : `You've completed ${stats.totalInterviews} interview${stats.totalInterviews === 1 ? '' : 's'}. Keep going!`}
            </p>
          </div>
          <Link to="/interview/setup" className="btn btn-primary btn-lg" style={{ gap: '10px' }}>
            <Play size={18} fill="white" /> Start Practice
          </Link>
        </div>

        {/* Level & XP Bar */}
        <div className="glass-card-static" style={{ padding: '20px', marginTop: '20px', display: 'flex', alignItems: 'center', gap: '20px', flexWrap: 'wrap' }}>
          <div style={{
            width: '52px', height: '52px', borderRadius: '14px',
            background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            flexShrink: 0, fontSize: '20px', fontWeight: '800', color: 'white'
          }}>
            {level}
          </div>
          <div style={{ flex: 1, minWidth: '200px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
              <div>
                <span style={{ fontSize: '15px', fontWeight: '700', color: '#a5b4fc' }}>
                  {stats.levelName || levelName}
                </span>
                <span style={{ fontSize: '12px', color: '#475569', marginLeft: '8px' }}>Level {level}</span>
              </div>
              <span style={{ fontSize: '13px', color: '#64748b' }}>
                {isMaxLevel ? (
                  <span style={{ color: '#6366f1', fontWeight: '700' }}>{xp} XP · Max Level</span>
                ) : (
                  <>
                    <span style={{ color: '#6366f1', fontWeight: '700' }}>{xp}</span> / {nextLevelXP} XP
                  </>
                )}
              </span>
            </div>
            <div className="progress-bar-container">
              <div className="progress-bar progress-primary" style={{ width: `${progress}%` }} />
            </div>
          </div>
          <div style={{ display: 'flex', gap: '16px', flexShrink: 0 }}>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '18px', fontWeight: '800', color: '#ef4444' }}>🔥{stats.streak || 0}</div>
              <div style={{ fontSize: '11px', color: '#475569' }}>Streak</div>
            </div>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '18px', fontWeight: '800', color: '#f59e0b' }}>⚡{xp}</div>
              <div style={{ fontSize: '11px', color: '#475569' }}>Total XP</div>
            </div>
          </div>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="animate-fadeInUp stagger-1" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px', marginBottom: '32px' }}>
        {statCards.map(({ icon: Icon, label, value, color, bg }) => (
          <div key={label} className="glass-card" style={{ padding: '20px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
              <div style={{ width: '44px', height: '44px', borderRadius: '12px', background: bg, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <Icon size={20} color={color} />
              </div>
              <div>
                <p style={{ fontSize: '12px', color: '#64748b', marginBottom: '4px', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{label}</p>
                <p style={{ fontSize: '22px', fontWeight: '800', color: '#f1f5f9' }}>{loading ? '—' : value}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px', marginBottom: '32px' }}>
        {/* Quick Actions */}
        <div className="animate-fadeInUp stagger-2">
          <h2 style={{ fontSize: '18px', fontWeight: '700', marginBottom: '16px' }}>Quick Actions</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {quickActions.map(({ to, icon: Icon, label, desc, primary }) => (
              <Link key={to} to={to} style={{ textDecoration: 'none' }}>
                <div className="glass-card" style={{
                  padding: '16px', display: 'flex', alignItems: 'center', gap: '14px',
                  borderColor: primary ? 'rgba(99,102,241,0.3)' : 'rgba(255,255,255,0.06)'
                }}>
                  <div style={{
                    width: '40px', height: '40px', borderRadius: '10px', flexShrink: 0,
                    background: primary ? 'linear-gradient(135deg, #6366f1, #8b5cf6)' : 'rgba(255,255,255,0.05)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center'
                  }}>
                    <Icon size={18} color={primary ? 'white' : '#94a3b8'} />
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: '14px', fontWeight: '600', color: '#f1f5f9' }}>{label}</div>
                    <div style={{ fontSize: '12px', color: '#64748b' }}>{desc}</div>
                  </div>
                  <ChevronRight size={16} color="#475569" />
                </div>
              </Link>
            ))}
          </div>
        </div>

        {/* Skill Heatmap Preview */}
        <div className="animate-fadeInUp stagger-3">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <h2 style={{ fontSize: '18px', fontWeight: '700' }}>Skill Heatmap</h2>
            <Link to="/analytics" style={{ fontSize: '12px', color: '#818cf8', textDecoration: 'none', fontWeight: '600' }}>View All →</Link>
          </div>
          <div className="glass-card-static" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {loading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="skeleton" style={{ height: '32px' }} />
              ))
            ) : data?.skillHeatmap?.length > 0 ? (
              data.skillHeatmap.slice(0, 6).map(({ topic, score }) => (
                <div key={topic}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                    <span style={{ fontSize: '13px', color: '#94a3b8', fontWeight: '500' }}>{topic.replace('_', ' ')}</span>
                    <span style={{
                      fontSize: '13px', fontWeight: '700',
                      color: score >= 80 ? '#10b981' : score >= 60 ? '#f59e0b' : '#ef4444'
                    }}>{score}%</span>
                  </div>
                  <div className="progress-bar-container" style={{ height: '6px' }}>
                    <div className="progress-bar" style={{
                      width: `${score}%`,
                      background: score >= 80 ? 'linear-gradient(135deg, #10b981, #059669)' :
                                 score >= 60 ? 'linear-gradient(135deg, #f59e0b, #ef4444)' :
                                 'linear-gradient(135deg, #ef4444, #dc2626)'
                    }} />
                  </div>
                </div>
              ))
            ) : (
              <div style={{ textAlign: 'center', padding: '24px', color: '#475569' }}>
                <Brain size={32} style={{ marginBottom: '12px', opacity: 0.3 }} />
                <p style={{ fontSize: '13px' }}>Complete interviews to see your skill heatmap</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Recent Interviews */}
      {data?.recentInterviews?.length > 0 && (
        <div className="animate-fadeInUp stagger-4">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <h2 style={{ fontSize: '18px', fontWeight: '700' }}>Recent Interviews</h2>
            <Link to="/history" style={{ fontSize: '12px', color: '#818cf8', textDecoration: 'none', fontWeight: '600' }}>View All →</Link>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {data.recentInterviews.slice(0, 4).map(iv => (
              <div key={iv.id} className="glass-card" style={{ padding: '16px', display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
                <div style={{
                  width: '36px', height: '36px', borderRadius: '10px', flexShrink: 0,
                  background: iv.status === 'COMPLETED' ? 'rgba(16,185,129,0.15)' : 'rgba(99,102,241,0.15)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center'
                }}>
                  {iv.status === 'COMPLETED' ? <CheckCircle size={18} color="#10b981" /> : <Clock size={18} color="#6366f1" />}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: '14px', fontWeight: '600', color: '#f1f5f9' }}>{iv.title}</div>
                  <div style={{ fontSize: '12px', color: '#475569' }}>
                    {new Date(iv.createdAt).toLocaleDateString()} · {iv.difficulty}
                  </div>
                </div>
                {iv.totalScore != null && (
                  <div style={{
                    fontSize: '18px', fontWeight: '800',
                    color: iv.totalScore >= 80 ? '#10b981' : iv.totalScore >= 60 ? '#f59e0b' : '#ef4444'
                  }}>
                    {Math.round(iv.totalScore)}/100
                  </div>
                )}
                <Link to={`/interview/${iv.id}/results`} className="btn btn-ghost btn-sm">
                  View
                </Link>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Get Started CTA (for new users) */}
      {!loading && (stats.totalInterviews === 0) && (
        <div className="glass-card-static animate-fadeInUp" style={{
          padding: '40px', textAlign: 'center',
          background: 'linear-gradient(135deg, rgba(99,102,241,0.1), rgba(139,92,246,0.05))',
          borderColor: 'rgba(99,102,241,0.2)'
        }}>
          <div style={{ fontSize: '48px', marginBottom: '16px' }}>🚀</div>
          <h3 style={{ fontSize: '22px', fontWeight: '800', marginBottom: '8px' }}>Ready to Start?</h3>
          <p style={{ color: '#64748b', marginBottom: '24px', maxWidth: '400px', margin: '0 auto 24px' }}>
            Begin your first AI-powered mock interview. Get real-time feedback and improve fast.
          </p>
          <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap' }}>
            <Link to="/interview/setup" className="btn btn-primary btn-lg">
              <Play size={18} fill="white" /> Start First Interview
            </Link>
            <Link to="/resume" className="btn btn-secondary btn-lg">
              <FileText size={18} /> Upload Resume First
            </Link>
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;