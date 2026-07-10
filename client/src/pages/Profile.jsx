import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { analyticsApi, authApi } from '../services/api';
import toast from 'react-hot-toast';
import { User, Mail, Target, Lock, Save } from 'lucide-react';

import { getGamificationFromXp } from '../utils/gamification';

const Profile = () => {
  const { user, updateUser } = useAuth();
  const [achievements, setAchievements] = useState([]);
  const [gamification, setGamification] = useState(null);
  const [loading, setLoading] = useState(true);
  const [editMode, setEditMode] = useState(false);
  const [form, setForm] = useState({ name: '', bio: '', targetRole: '', experience: '' });
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '' });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (user) setForm({ name: user.name || '', bio: '', targetRole: '', experience: '' });
    analyticsApi.getAchievements()
      .then(res => {
        setAchievements(res.data.achievements || []);
        setGamification(res.data.gamification || null);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [user]);

  const handleSaveProfile = async () => {
    setSaving(true);
    try {
      await authApi.updateProfile(form);
      updateUser({ name: form.name });
      toast.success('Profile updated!');
      setEditMode(false);
    } catch { toast.error('Failed to update profile'); }
    finally { setSaving(false); }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (!pwForm.currentPassword || !pwForm.newPassword) { toast.error('Fill all fields'); return; }
    setSaving(true);
    try {
      await authApi.changePassword(pwForm);
      toast.success('Password changed!');
      setPwForm({ currentPassword: '', newPassword: '' });
    } catch (err) { toast.error(err.response?.data?.error || 'Failed to change password'); }
    finally { setSaving(false); }
  };

  const xp = gamification?.xp ?? user?.xp ?? 0;
  const derived = getGamificationFromXp(xp);
  const level = gamification?.level ?? derived.level;
  const progress = gamification?.progress ?? derived.progress;
  const nextLevelXP = gamification?.nextLevelXP ?? derived.nextLevelXP;
  const levelName = gamification?.levelName ?? derived.levelName;
  const isMaxLevel = gamification?.isMaxLevel ?? derived.isMaxLevel;
  const xpToNext = derived.xpNeededForNext - derived.xpInLevel;

  return (
    <div style={{ maxWidth: '900px', margin: '0 auto', padding: '32px 24px' }}>
      <h1 style={{ fontSize: '28px', fontWeight: '800', marginBottom: '32px' }}>👤 Profile</h1>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px', marginBottom: '24px' }}>
        {/* Profile Card */}
        <div className="glass-card-static" style={{ padding: '28px' }}>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '16px', marginBottom: '24px' }}>
            <div style={{
              width: '80px', height: '80px', borderRadius: '50%',
              background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: '32px', fontWeight: '800', color: 'white',
              boxShadow: '0 0 30px rgba(99,102,241,0.4)'
            }}>
              {user?.name?.[0]?.toUpperCase()}
            </div>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '20px', fontWeight: '800' }}>{user?.name}</div>
              <div style={{ color: '#64748b', fontSize: '14px' }}>{user?.email}</div>
              <div style={{ color: '#6366f1', fontSize: '13px', fontWeight: '600', marginTop: '4px' }}>
                Lv.{level} · {levelName}
              </div>
            </div>
          </div>

          {/* XP Progress */}
          <div style={{ marginBottom: '20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
              <span style={{ fontSize: '12px', color: '#64748b', fontWeight: '600' }}>XP Progress</span>
              <span style={{ fontSize: '12px', color: '#6366f1', fontWeight: '700' }}>
                {isMaxLevel ? `${xp} XP · Max Level` : `${xp} / ${nextLevelXP} XP`}
              </span>
            </div>
            <div className="progress-bar-container">
              <div className="progress-bar progress-primary" style={{ width: `${progress}%` }} />
            </div>
            <div style={{ fontSize: '11px', color: '#475569', marginTop: '6px', textAlign: 'right' }}>
              {isMaxLevel ? 'Maximum level reached' : `${xpToNext} XP to next level`}
            </div>
          </div>

          {/* Stats */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '12px' }}>
            {[
              { label: 'Interviews', value: user?.totalInterviews || 0 },
              { label: 'Avg Score', value: `${Math.round(user?.avgScore || 0)}` },
              { label: 'Streak', value: `${user?.streak || 0}d` }
            ].map(({ label, value }) => (
              <div key={label} style={{ background: 'rgba(255,255,255,0.04)', borderRadius: '10px', padding: '12px', textAlign: 'center' }}>
                <div style={{ fontSize: '18px', fontWeight: '800', color: '#f1f5f9' }}>{value}</div>
                <div style={{ fontSize: '10px', color: '#64748b' }}>{label}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Edit Profile */}
        <div className="glass-card-static" style={{ padding: '28px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
            <h3 style={{ fontSize: '16px', fontWeight: '700' }}>Edit Profile</h3>
            <button onClick={() => setEditMode(!editMode)} className="btn btn-ghost btn-sm">
              {editMode ? 'Cancel' : '✏️ Edit'}
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {[
              { label: 'Full Name', key: 'name', icon: User, type: 'text' },
              { label: 'Target Role', key: 'targetRole', icon: Target, type: 'text' },
              { label: 'Bio', key: 'bio', icon: Mail, type: 'textarea' }
            ].map(({ label, key, icon: Icon, type }) => (
              <div key={key} className="input-group">
                <label className="input-label">{label}</label>
                {type === 'textarea' ? (
                  <textarea
                    className="input" rows={3}
                    value={form[key] || ''}
                    onChange={e => setForm(p => ({ ...p, [key]: e.target.value }))}
                    disabled={!editMode}
                    style={{ resize: 'none' }}
                  />
                ) : (
                  <input
                    type="text" className="input"
                    value={form[key] || ''}
                    onChange={e => setForm(p => ({ ...p, [key]: e.target.value }))}
                    disabled={!editMode}
                  />
                )}
              </div>
            ))}

            {editMode && (
              <button className="btn btn-primary" onClick={handleSaveProfile} disabled={saving}>
                <Save size={16} /> {saving ? 'Saving...' : 'Save Changes'}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Achievements */}
      <div className="glass-card-static" style={{ padding: '24px', marginBottom: '24px' }}>
        <h3 style={{ fontSize: '16px', fontWeight: '700', marginBottom: '20px' }}>🏆 Achievements ({achievements.length})</h3>
        {loading ? (
          <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
            {Array.from({ length: 4 }).map((_, i) => <div key={i} className="skeleton" style={{ width: '80px', height: '80px', borderRadius: '12px' }} />)}
          </div>
        ) : achievements.length === 0 ? (
          <div style={{ textAlign: 'center', color: '#475569', padding: '24px' }}>
            Complete interviews to earn badges and achievements!
          </div>
        ) : (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
            {achievements.map(a => (
              <div key={a.id} style={{
                display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px',
                padding: '16px', background: 'rgba(255,255,255,0.04)', borderRadius: '12px',
                border: '1px solid rgba(255,255,255,0.06)', minWidth: '90px', textAlign: 'center'
              }}>
                <div style={{ fontSize: '32px' }}>{a.icon}</div>
                <div style={{ fontSize: '11px', fontWeight: '700', color: '#f1f5f9', lineHeight: '1.3' }}>{a.name}</div>
                <div style={{ fontSize: '10px', color: '#6366f1', fontWeight: '600' }}>+{a.xpAwarded} XP</div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Change Password */}
      <div className="glass-card-static" style={{ padding: '24px' }}>
        <h3 style={{ fontSize: '16px', fontWeight: '700', marginBottom: '20px' }}>🔒 Change Password</h3>
        <form onSubmit={handleChangePassword} style={{ display: 'flex', flexDirection: 'column', gap: '14px', maxWidth: '400px' }}>
          <div className="input-group">
            <label className="input-label">Current Password</label>
            <input type="password" className="input" value={pwForm.currentPassword}
              onChange={e => setPwForm(p => ({ ...p, currentPassword: e.target.value }))} />
          </div>
          <div className="input-group">
            <label className="input-label">New Password</label>
            <input type="password" className="input" value={pwForm.newPassword}
              onChange={e => setPwForm(p => ({ ...p, newPassword: e.target.value }))} />
          </div>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            <Lock size={16} /> {saving ? 'Changing...' : 'Change Password'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default Profile;
