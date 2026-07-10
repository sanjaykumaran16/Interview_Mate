import React from 'react';
import { Link } from 'react-router-dom';
import { Brain, Mic, FileText, BarChart3, Zap, Shield, Star, ChevronRight, Play } from 'lucide-react';

const features = [
  { icon: Brain, title: 'AI-Powered Questions', desc: 'AI generates personalized questions based on your resume, role, and experience level.', color: '#6366f1' },
  { icon: Mic, title: 'Voice Interview Mode', desc: 'Answer by speaking naturally. AI listens, transcribes, and evaluates your verbal communication.', color: '#10b981' },
  { icon: Zap, title: 'Adaptive Follow-ups', desc: 'AI asks intelligent follow-up questions to probe deeper into your knowledge gaps.', color: '#f59e0b' },
  { icon: FileText, title: 'Resume Analysis', desc: 'Upload your PDF resume and get AI-extracted skills, experience, and personalized roadmap.', color: '#06b6d4' },
  { icon: BarChart3, title: 'Performance Analytics', desc: 'Track scores, skill heatmaps, speech analytics, and improvement trends over time.', color: '#8b5cf6' },
  { icon: Shield, title: 'STAR Method Analysis', desc: 'AI evaluates HR answers using the STAR framework and highlights missing components.', color: '#ef4444' }
];

const companies = ['Google', 'Amazon', 'Microsoft', 'Meta', 'Netflix', 'Flipkart', 'TCS', 'Infosys', 'Wipro'];

const Landing = () => (
  <div style={{ minHeight: '100vh' }}>
    {/* Hero */}
    <section style={{ padding: '100px 24px 80px', textAlign: 'center', maxWidth: '900px', margin: '0 auto' }}>
      <div style={{
        display: 'inline-flex', alignItems: 'center', gap: '8px',
        background: 'rgba(99,102,241,0.1)', border: '1px solid rgba(99,102,241,0.3)',
        borderRadius: '24px', padding: '6px 16px', marginBottom: '32px'
      }}>
        <Zap size={14} color="#6366f1" />
        <span style={{ fontSize: '13px', color: '#a5b4fc', fontWeight: '600' }}>Powered by Advanced AI</span>
      </div>

      <h1 style={{ fontSize: '64px', fontWeight: '900', lineHeight: '1.1', marginBottom: '24px' }}>
        Ace Every Interview
        <br />
        <span className="gradient-text">with AI Practice</span>
      </h1>
      <p style={{ fontSize: '20px', color: '#64748b', lineHeight: '1.7', marginBottom: '40px', maxWidth: '600px', margin: '0 auto 40px' }}>
        Practice technical & HR interviews with AI-generated questions, voice mode, adaptive follow-ups, and real-time performance analytics.
      </p>

      <div style={{ display: 'flex', gap: '16px', justifyContent: 'center', flexWrap: 'wrap' }}>
        <Link to="/signup" className="btn btn-primary btn-xl">
          🚀 Start Free Practice
        </Link>
        <Link to="/login" className="btn btn-secondary btn-xl">
          Sign In <ChevronRight size={18} />
        </Link>
      </div>

      {/* Stats */}
      <div style={{ display: 'flex', gap: '40px', justifyContent: 'center', marginTop: '64px', flexWrap: 'wrap' }}>
        {[
          { value: '10+', label: 'Job Roles' },
          { value: '9', label: 'Companies' },
          { value: 'AI', label: 'Powered' },
          { value: '100%', label: 'Free to Start' }
        ].map(({ value, label }) => (
          <div key={label} style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '32px', fontWeight: '900', color: '#6366f1', marginBottom: '4px' }}>{value}</div>
            <div style={{ fontSize: '13px', color: '#475569' }}>{label}</div>
          </div>
        ))}
      </div>
    </section>

    {/* Features */}
    <section style={{ padding: '80px 24px', maxWidth: '1100px', margin: '0 auto' }}>
      <div style={{ textAlign: 'center', marginBottom: '56px' }}>
        <h2 style={{ fontSize: '40px', fontWeight: '800', marginBottom: '16px' }}>Everything You Need to</h2>
        <h2 style={{ fontSize: '40px', fontWeight: '800' }}><span className="gradient-text">Land Your Dream Job</span></h2>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '20px' }}>
        {features.map(({ icon: Icon, title, desc, color }) => (
          <div key={title} className="glass-card" style={{ padding: '28px' }}>
            <div style={{ width: '52px', height: '52px', borderRadius: '14px', background: `${color}15`, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '16px', border: `1px solid ${color}30` }}>
              <Icon size={24} color={color} />
            </div>
            <h3 style={{ fontSize: '17px', fontWeight: '700', marginBottom: '8px' }}>{title}</h3>
            <p style={{ color: '#64748b', fontSize: '14px', lineHeight: '1.6' }}>{desc}</p>
          </div>
        ))}
      </div>
    </section>

    {/* Companies */}
    <section style={{ padding: '60px 24px', textAlign: 'center' }}>
      <p style={{ color: '#475569', fontSize: '14px', marginBottom: '24px', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '1px' }}>
        Interview Prep for Top Companies
      </p>
      <div style={{ display: 'flex', gap: '16px', justifyContent: 'center', flexWrap: 'wrap' }}>
        {companies.map(c => (
          <span key={c} style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '24px', padding: '8px 20px', fontSize: '14px', color: '#64748b', fontWeight: '600' }}>
            {c}
          </span>
        ))}
      </div>
    </section>

    {/* Gamification */}
    <section style={{ padding: '80px 24px', maxWidth: '900px', margin: '0 auto', textAlign: 'center' }}>
      <h2 style={{ fontSize: '36px', fontWeight: '800', marginBottom: '16px' }}>Level Up as You Practice 🎮</h2>
      <p style={{ color: '#64748b', marginBottom: '48px' }}>Earn XP, unlock badges, maintain streaks, and climb through levels</p>
      <div style={{ display: 'flex', gap: '16px', justifyContent: 'center', flexWrap: 'wrap' }}>
        {[
          { level: 1, name: 'Interview Rookie', xp: '0 XP', emoji: '🌱', color: '#10b981' },
          { level: 2, name: 'Rising Candidate', xp: '500 XP', emoji: '⚡', color: '#6366f1' },
          { level: 3, name: 'Interview Pro', xp: '1500 XP', emoji: '⭐', color: '#f59e0b' },
          { level: 4, name: 'Interview Master', xp: '4000 XP', emoji: '🏆', color: '#ef4444' }
        ].map(({ level, name, xp, emoji, color }) => (
          <div key={level} className="glass-card" style={{ padding: '24px 20px', textAlign: 'center', minWidth: '160px', borderColor: `${color}30` }}>
            <div style={{ fontSize: '32px', marginBottom: '8px' }}>{emoji}</div>
            <div style={{ fontSize: '24px', fontWeight: '900', color, marginBottom: '4px' }}>Lv.{level}</div>
            <div style={{ fontSize: '13px', fontWeight: '700', color: '#f1f5f9', marginBottom: '4px' }}>{name}</div>
            <div style={{ fontSize: '12px', color: '#475569' }}>{xp}</div>
          </div>
        ))}
      </div>
    </section>

    {/* CTA */}
    <section style={{ padding: '80px 24px', textAlign: 'center' }}>
      <div className="glass-card-static" style={{ maxWidth: '700px', margin: '0 auto', padding: '60px 40px', background: 'linear-gradient(135deg, rgba(99,102,241,0.1), rgba(139,92,246,0.05))', borderColor: 'rgba(99,102,241,0.2)' }}>
        <div style={{ fontSize: '56px', marginBottom: '20px' }}>🎯</div>
        <h2 style={{ fontSize: '36px', fontWeight: '800', marginBottom: '16px' }}>Ready to Start?</h2>
        <p style={{ color: '#64748b', marginBottom: '32px', fontSize: '16px' }}>
          Join thousands of candidates preparing smarter with AI-powered mock interviews.
        </p>
        <Link to="/signup" className="btn btn-primary btn-xl">
          Create Free Account 🚀
        </Link>
      </div>
    </section>

    {/* Footer */}
    <footer style={{ padding: '40px 24px', textAlign: 'center', borderTop: '1px solid rgba(255,255,255,0.06)' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px', marginBottom: '12px' }}>
        <div style={{ width: '28px', height: '28px', borderRadius: '8px', background: 'linear-gradient(135deg, #6366f1, #8b5cf6)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Brain size={16} color="white" />
        </div>
        <span style={{ fontWeight: '800', fontSize: '16px' }}>Interview<span style={{ color: '#6366f1' }}>Mate</span></span>
      </div>
      <p style={{ color: '#475569', fontSize: '13px' }}>AI-powered mock interview platform · Powered by Advanced AI</p>
    </footer>
  </div>
);

export default Landing;