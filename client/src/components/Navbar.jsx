import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import {
  Brain, LayoutDashboard, FileText, BarChart3, History,
  User, BookOpen, LogOut, Menu, X, Zap, ChevronDown
} from 'lucide-react';

import { calculateLevelFromXp } from '../utils/gamification';

const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const navLinks = [
    { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
    { to: '/interview/setup', icon: Brain, label: 'Practice' },
    { to: '/resume', icon: FileText, label: 'Resume' },
    { to: '/analytics', icon: BarChart3, label: 'Analytics' },
    { to: '/history', icon: History, label: 'History' },
    { to: '/learning-path', icon: BookOpen, label: 'Learn' }
  ];

  const isActive = (path) => location.pathname === path || location.pathname.startsWith(path + '/');

  if (!user && location.pathname === '/') {
    return (
      <nav style={{
        position: 'fixed', top: 0, left: 0, right: 0, zIndex: 50, height: '64px',
        background: 'rgba(10,15,30,0.8)', backdropFilter: 'blur(20px)',
        borderBottom: '1px solid rgba(255,255,255,0.06)',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '0 24px'
      }}>
        <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: '10px', textDecoration: 'none' }}>
          <div style={{
            width: '36px', height: '36px', borderRadius: '10px',
            background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
            display: 'flex', alignItems: 'center', justifyContent: 'center'
          }}>
            <Brain size={20} color="white" />
          </div>
          <span style={{ fontSize: '18px', fontWeight: '800', color: '#f1f5f9' }}>
            Interview<span style={{ color: '#6366f1' }}>Mate</span>
          </span>
        </Link>
        <div style={{ display: 'flex', gap: '12px' }}>
          <Link to="/login" className="btn btn-ghost btn-sm">Log In</Link>
          <Link to="/signup" className="btn btn-primary btn-sm">Get Started</Link>
        </div>
      </nav>
    );
  }

  if (!user) return null;

  return (
    <nav style={{
      position: 'fixed', top: 0, left: 0, right: 0, zIndex: 50, height: '64px',
      background: 'rgba(10,15,30,0.9)', backdropFilter: 'blur(20px)',
      borderBottom: '1px solid rgba(255,255,255,0.06)'
    }}>
      <div style={{ maxWidth: '1400px', margin: '0 auto', height: '100%', padding: '0 24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        {/* Logo */}
        <Link to="/dashboard" style={{ display: 'flex', alignItems: 'center', gap: '10px', textDecoration: 'none' }}>
          <div style={{
            width: '32px', height: '32px', borderRadius: '8px',
            background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
            display: 'flex', alignItems: 'center', justifyContent: 'center'
          }}>
            <Brain size={18} color="white" />
          </div>
          <span style={{ fontSize: '16px', fontWeight: '800', color: '#f1f5f9' }}>
            Interview<span style={{ color: '#6366f1' }}>Mate</span>
          </span>
        </Link>

        {/* Nav Links */}
        <div style={{ display: 'flex', gap: '4px', alignItems: 'center' }}>
          {navLinks.map(({ to, icon: Icon, label }) => (
            <Link
              key={to}
              to={to}
              style={{
                display: 'flex', alignItems: 'center', gap: '6px',
                padding: '6px 12px', borderRadius: '8px', textDecoration: 'none',
                fontSize: '13px', fontWeight: '600',
                color: isActive(to) ? '#a5b4fc' : '#64748b',
                background: isActive(to) ? 'rgba(99,102,241,0.15)' : 'transparent',
                transition: 'all 0.2s'
              }}
            >
              <Icon size={15} />
              <span className="hidden md:inline">{label}</span>
            </Link>
          ))}
        </div>

        {/* User Menu */}
        <div style={{ position: 'relative' }}>
          <button
            onClick={() => setProfileOpen(!profileOpen)}
            style={{
              display: 'flex', alignItems: 'center', gap: '8px',
              background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)',
              borderRadius: '10px', padding: '6px 12px', cursor: 'pointer', color: '#f1f5f9'
            }}
          >
            <div style={{
              width: '28px', height: '28px', borderRadius: '50%',
              background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: '12px', fontWeight: '700', color: 'white'
            }}>
              {user.name?.[0]?.toUpperCase()}
            </div>
            <div style={{ textAlign: 'left' }}>
              <div style={{ fontSize: '12px', fontWeight: '600' }}>{user.name?.split(' ')[0]}</div>
              <div style={{ fontSize: '10px', color: '#6366f1', fontWeight: '600' }}>
                ⚡ {user.xp || 0} XP · Lv.{calculateLevelFromXp(user.xp || 0)}
              </div>
            </div>
            <ChevronDown size={14} color="#64748b" />
          </button>

          {profileOpen && (
            <div style={{
              position: 'absolute', right: 0, top: '110%',
              background: 'rgba(13,21,38,0.98)', border: '1px solid rgba(255,255,255,0.08)',
              borderRadius: '12px', padding: '8px', minWidth: '180px',
              backdropFilter: 'blur(20px)', zIndex: 100,
              boxShadow: '0 20px 40px rgba(0,0,0,0.5)'
            }}>
              <Link
                to="/profile"
                onClick={() => setProfileOpen(false)}
                style={{
                  display: 'flex', alignItems: 'center', gap: '10px',
                  padding: '10px 12px', borderRadius: '8px', textDecoration: 'none',
                  color: '#94a3b8', fontSize: '13px', fontWeight: '500',
                  transition: 'all 0.2s'
                }}
                onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.05)'}
                onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
              >
                <User size={15} /> Profile
              </Link>
              <div style={{ height: '1px', background: 'rgba(255,255,255,0.06)', margin: '4px 0' }} />
              <button
                onClick={() => { handleLogout(); setProfileOpen(false); }}
                style={{
                  display: 'flex', alignItems: 'center', gap: '10px',
                  padding: '10px 12px', borderRadius: '8px', width: '100%', textAlign: 'left',
                  background: 'transparent', border: 'none', cursor: 'pointer',
                  color: '#ef4444', fontSize: '13px', fontWeight: '500', transition: 'all 0.2s'
                }}
                onMouseEnter={e => e.currentTarget.style.background = 'rgba(239,68,68,0.1)'}
                onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
              >
                <LogOut size={15} /> Log Out
              </button>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
};

export default Navbar;