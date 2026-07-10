import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { interviewApi } from '../services/api';
import { Brain, ChevronRight, Briefcase, Building2, Target, FileText } from 'lucide-react';
import toast from 'react-hot-toast';

const ROLES = [
  'Frontend Developer', 'Backend Developer', 'Full Stack Developer',
  'React Developer', 'Node.js Developer', 'Java Developer',
  'Python Developer', 'Data Analyst', 'Data Scientist', 'HR Interview'
];

const COMPANIES = [
  { name: 'Google', emoji: '🔵' }, { name: 'Amazon', emoji: '🟠' },
  { name: 'Microsoft', emoji: '🟦' }, { name: 'Meta', emoji: '🔵' },
  { name: 'Netflix', emoji: '🔴' }, { name: 'Flipkart', emoji: '🟡' },
  { name: 'TCS', emoji: '🔷' }, { name: 'Infosys', emoji: '🟢' },
  { name: 'Wipro', emoji: '🟣' }
];

const DIFFICULTIES = [
  { value: 'BEGINNER', label: 'Beginner', desc: 'Fundamentals & basics', color: '#10b981', bg: 'rgba(16,185,129,0.1)', emoji: '🌱' },
  { value: 'INTERMEDIATE', label: 'Intermediate', desc: 'Moderate challenges', color: '#f59e0b', bg: 'rgba(245,158,11,0.1)', emoji: '⚡' },
  { value: 'ADVANCED', label: 'Advanced', desc: 'Complex problems', color: '#ef4444', bg: 'rgba(239,68,68,0.1)', emoji: '🔥' }
];

const CATEGORIES = ['TECHNICAL', 'HR', 'BEHAVIORAL', 'DSA', 'SYSTEM_DESIGN', 'DATABASE'];
const CATEGORY_LABELS = {
  TECHNICAL: 'Technical', HR: 'HR', BEHAVIORAL: 'Behavioral',
  DSA: 'DSA', SYSTEM_DESIGN: 'System Design', DATABASE: 'Database'
};

const InterviewSetup = () => {
  const navigate = useNavigate();
  const [config, setConfig] = useState({
    role: '', difficulty: 'INTERMEDIATE', company: '',
    questionCount: 10, categories: ['TECHNICAL', 'HR', 'BEHAVIORAL'],
    useResume: true
  });
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState(1); // 1: Role, 2: Config, 3: Review

  const toggleCategory = (cat) => {
    setConfig(p => ({
      ...p,
      categories: p.categories.includes(cat)
        ? p.categories.filter(c => c !== cat)
        : [...p.categories, cat]
    }));
  };

  const handleStart = async () => {
    if (!config.role) { toast.error('Please select a role'); return; }
    if (config.categories.length === 0) { toast.error('Select at least one category'); return; }

    setLoading(true);
    try {
      const res = await interviewApi.create(config);
      const { interview } = res.data;
      toast.success('Interview created! Good luck 🎯');
      navigate(`/interview/${interview.id}`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create interview');
    } finally {
      setLoading(false);
    }
  };

  const steps = ['Choose Role', 'Configure', 'Review'];

  return (
    <div style={{ maxWidth: '800px', margin: '0 auto', padding: '32px 24px' }}>
      {/* Header */}
      <div style={{ textAlign: 'center', marginBottom: '40px' }}>
        <div style={{
          width: '64px', height: '64px', borderRadius: '18px',
          background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          margin: '0 auto 16px', boxShadow: '0 0 30px rgba(99,102,241,0.4)'
        }}>
          <Brain size={32} color="white" />
        </div>
        <h1 style={{ fontSize: '28px', fontWeight: '800', marginBottom: '8px' }}>Set Up Your Interview</h1>
        <p style={{ color: '#64748b' }}>Configure your AI mock interview session</p>
      </div>

      {/* Step Indicators */}
      <div style={{ display: 'flex', justifyContent: 'center', gap: '8px', marginBottom: '40px' }}>
        {steps.map((s, i) => (
          <div key={s} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <div style={{
              width: '32px', height: '32px', borderRadius: '50%', display: 'flex',
              alignItems: 'center', justifyContent: 'center', fontSize: '13px', fontWeight: '700',
              background: step > i + 1 ? 'linear-gradient(135deg, #10b981, #059669)' :
                         step === i + 1 ? 'linear-gradient(135deg, #6366f1, #8b5cf6)' :
                         'rgba(255,255,255,0.06)',
              color: step >= i + 1 ? 'white' : '#475569',
              transition: 'all 0.3s'
            }}>{step > i + 1 ? '✓' : i + 1}</div>
            <span style={{ fontSize: '13px', fontWeight: '600', color: step === i + 1 ? '#a5b4fc' : '#475569' }}>{s}</span>
            {i < steps.length - 1 && <div style={{ width: '40px', height: '2px', background: step > i + 1 ? '#10b981' : 'rgba(255,255,255,0.08)' }} />}
          </div>
        ))}
      </div>

      {/* Step 1: Role Selection */}
      {step === 1 && (
        <div className="animate-fadeIn">
          <h2 style={{ fontSize: '18px', fontWeight: '700', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Briefcase size={20} color="#6366f1" /> Select Role
          </h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: '12px', marginBottom: '32px' }}>
            {ROLES.map(role => (
              <button
                key={role}
                id={`role-${role.replace(/\s+/g, '-').toLowerCase()}`}
                onClick={() => setConfig(p => ({ ...p, role }))}
                className="glass-card"
                style={{
                  padding: '16px', cursor: 'pointer', border: 'none', textAlign: 'center',
                  borderColor: config.role === role ? 'rgba(99,102,241,0.6)' : 'rgba(255,255,255,0.06)',
                  background: config.role === role ? 'rgba(99,102,241,0.15)' : 'rgba(255,255,255,0.03)',
                  color: config.role === role ? '#a5b4fc' : '#94a3b8',
                  fontSize: '13px', fontWeight: '600', transition: 'all 0.2s'
                }}
              >
                {role}
              </button>
            ))}
          </div>

          <h2 style={{ fontSize: '18px', fontWeight: '700', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Building2 size={20} color="#6366f1" /> Company (Optional)
          </h2>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', marginBottom: '32px' }}>
            {COMPANIES.map(({ name, emoji }) => (
              <button
                key={name}
                id={`company-${name.toLowerCase()}`}
                onClick={() => setConfig(p => ({ ...p, company: p.company === name ? '' : name }))}
                style={{
                  padding: '8px 16px', borderRadius: '24px', cursor: 'pointer',
                  background: config.company === name ? 'rgba(99,102,241,0.2)' : 'rgba(255,255,255,0.04)',
                  border: config.company === name ? '1px solid rgba(99,102,241,0.5)' : '1px solid rgba(255,255,255,0.06)',
                  color: config.company === name ? '#a5b4fc' : '#64748b',
                  fontSize: '13px', fontWeight: '600', transition: 'all 0.2s'
                }}
              >
                {emoji} {name}
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button
              id="step1-next"
              className="btn btn-primary btn-lg"
              onClick={() => { if (!config.role) { toast.error('Select a role first'); return; } setStep(2); }}
            >
              Next <ChevronRight size={18} />
            </button>
          </div>
        </div>
      )}

      {/* Step 2: Configure */}
      {step === 2 && (
        <div className="animate-fadeIn">
          <h2 style={{ fontSize: '18px', fontWeight: '700', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Target size={20} color="#6366f1" /> Difficulty Level
          </h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '12px', marginBottom: '32px' }}>
            {DIFFICULTIES.map(({ value, label, desc, color, bg, emoji }) => (
              <button
                key={value}
                id={`difficulty-${value.toLowerCase()}`}
                onClick={() => setConfig(p => ({ ...p, difficulty: value }))}
                style={{
                  padding: '20px 16px', borderRadius: '12px', cursor: 'pointer',
                  background: config.difficulty === value ? bg : 'rgba(255,255,255,0.03)',
                  border: config.difficulty === value ? `1px solid ${color}50` : '1px solid rgba(255,255,255,0.06)',
                  textAlign: 'center', transition: 'all 0.2s'
                }}
              >
                <div style={{ fontSize: '28px', marginBottom: '8px' }}>{emoji}</div>
                <div style={{ fontSize: '15px', fontWeight: '700', color: config.difficulty === value ? color : '#f1f5f9' }}>{label}</div>
                <div style={{ fontSize: '12px', color: '#64748b', marginTop: '4px' }}>{desc}</div>
              </button>
            ))}
          </div>

          <h2 style={{ fontSize: '18px', fontWeight: '700', marginBottom: '16px' }}>
            Question Categories
          </h2>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', marginBottom: '32px' }}>
            {CATEGORIES.map(cat => (
              <button
                key={cat}
                onClick={() => toggleCategory(cat)}
                className={`tag tag-${cat.toLowerCase()}`}
                style={{
                  padding: '8px 16px', cursor: 'pointer', border: 'none',
                  opacity: config.categories.includes(cat) ? 1 : 0.4,
                  transform: config.categories.includes(cat) ? 'scale(1.05)' : 'scale(1)',
                  transition: 'all 0.2s', fontSize: '13px'
                }}
              >
                {config.categories.includes(cat) ? '✓ ' : ''}{CATEGORY_LABELS[cat]}
              </button>
            ))}
          </div>

          <h2 style={{ fontSize: '18px', fontWeight: '700', marginBottom: '16px' }}>
            Number of Questions: <span style={{ color: '#6366f1' }}>{config.questionCount}</span>
          </h2>
          <input
            type="range" min="5" max="20" value={config.questionCount}
            onChange={e => setConfig(p => ({ ...p, questionCount: parseInt(e.target.value) }))}
            style={{ width: '100%', accentColor: '#6366f1', marginBottom: '32px' }}
          />

          <div className="glass-card-static" style={{ padding: '16px', marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '12px' }}>
            <FileText size={20} color="#6366f1" />
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: '14px', fontWeight: '600' }}>Use Resume for Personalization</div>
              <div style={{ fontSize: '12px', color: '#64748b' }}>Generate questions based on your uploaded resume</div>
            </div>
            <button
              onClick={() => setConfig(p => ({ ...p, useResume: !p.useResume }))}
              style={{
                width: '48px', height: '26px', borderRadius: '13px', cursor: 'pointer', border: 'none',
                background: config.useResume ? 'linear-gradient(135deg, #6366f1, #8b5cf6)' : 'rgba(255,255,255,0.1)',
                position: 'relative', transition: 'all 0.3s'
              }}
            >
              <div style={{
                position: 'absolute', width: '20px', height: '20px', borderRadius: '50%', background: 'white',
                top: '3px', left: config.useResume ? '25px' : '3px', transition: 'all 0.3s'
              }} />
            </button>
          </div>

          <div style={{ display: 'flex', gap: '12px', justifyContent: 'space-between' }}>
            <button className="btn btn-secondary btn-lg" onClick={() => setStep(1)}>← Back</button>
            <button id="step2-next" className="btn btn-primary btn-lg" onClick={() => setStep(3)}>
              Review <ChevronRight size={18} />
            </button>
          </div>
        </div>
      )}

      {/* Step 3: Review */}
      {step === 3 && (
        <div className="animate-fadeIn">
          <h2 style={{ fontSize: '18px', fontWeight: '700', marginBottom: '24px' }}>📋 Interview Summary</h2>
          <div className="glass-card-static" style={{ padding: '24px', marginBottom: '24px' }}>
            {[
              { label: 'Role', value: config.role, color: '#a5b4fc' },
              { label: 'Company', value: config.company || 'General (No Company)', color: '#94a3b8' },
              { label: 'Difficulty', value: config.difficulty, color: DIFFICULTIES.find(d => d.value === config.difficulty)?.color },
              { label: 'Questions', value: `${config.questionCount} questions`, color: '#f1f5f9' },
              { label: 'Categories', value: config.categories.map(c => CATEGORY_LABELS[c]).join(', '), color: '#94a3b8' },
              { label: 'Use Resume', value: config.useResume ? 'Yes — personalized questions' : 'No — generic questions', color: config.useResume ? '#10b981' : '#64748b' }
            ].map(({ label, value, color }) => (
              <div key={label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 0', borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                <span style={{ fontSize: '13px', color: '#64748b', fontWeight: '600' }}>{label}</span>
                <span style={{ fontSize: '14px', fontWeight: '700', color }}>{value}</span>
              </div>
            ))}
          </div>

          <div className="glass-card-static" style={{ padding: '16px', marginBottom: '24px', background: 'rgba(99,102,241,0.05)', borderColor: 'rgba(99,102,241,0.2)' }}>
            <p style={{ color: '#a5b4fc', fontSize: '13px', lineHeight: '1.6' }}>
              💡 <strong>Tip:</strong> You'll be able to answer by voice or text. After each answer, the AI may ask follow-up questions to assess your depth. Answer thoroughly for best results!
            </p>
          </div>

          <div style={{ display: 'flex', gap: '12px', justifyContent: 'space-between' }}>
            <button className="btn btn-secondary btn-lg" onClick={() => setStep(2)}>← Back</button>
            <button
              id="start-interview"
              className="btn btn-primary btn-xl"
              onClick={handleStart}
              disabled={loading}
              style={{ flex: 1, maxWidth: '300px' }}
            >
              {loading ? (
                <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <div style={{ width: '18px', height: '18px', border: '2px solid rgba(255,255,255,0.3)', borderTopColor: 'white', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
                  Generating Questions...
                </span>
              ) : '🚀 Start Interview'}
            </button>
          </div>
        </div>
      )}
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
};

export default InterviewSetup;
