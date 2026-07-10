import React, { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { resumeApi } from '../services/api';
import { Link } from 'react-router-dom';
import { Upload, CheckCircle, Brain } from 'lucide-react';
import toast from 'react-hot-toast';

const ResumePage = () => {
  const [resume, setResume] = useState(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [activeTab, setActiveTab] = useState('overview');

  React.useEffect(() => {
    resumeApi.get()
      .then(res => setResume(res.data.resume))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const onDrop = useCallback(async (acceptedFiles) => {
    const file = acceptedFiles[0];
    if (!file || file.type !== 'application/pdf') { toast.error('Only PDF files allowed'); return; }
    setUploading(true);
    const formData = new FormData();
    formData.append('resume', file);
    try {
      const res = await resumeApi.upload(formData);
      setResume(res.data.resume);
      toast.success('Resume analyzed! +200 XP 🎉');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to process resume');
    } finally { setUploading(false); }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop, accept: { 'application/pdf': ['.pdf'] }, maxFiles: 1, disabled: uploading
  });

  const roadmap = resume?.roadmap || {};
  const skillAssessment = resume?.skillAssessment || {};

  return (
    <div style={{ maxWidth: '1000px', margin: '0 auto', padding: '32px 24px' }}>
      <div style={{ marginBottom: '32px' }}>
        <h1 style={{ fontSize: '28px', fontWeight: '800', marginBottom: '8px' }}>📄 Resume Analysis</h1>
        <p style={{ color: '#64748b' }}>Upload your resume for personalized AI interview preparation</p>
      </div>

      <div {...getRootProps()} style={{
        border: `2px dashed ${isDragActive ? '#6366f1' : resume ? 'rgba(16,185,129,0.3)' : 'rgba(255,255,255,0.12)'}`,
        borderRadius: '16px', padding: '40px', textAlign: 'center',
        cursor: uploading ? 'not-allowed' : 'pointer',
        background: isDragActive ? 'rgba(99,102,241,0.08)' : resume ? 'rgba(16,185,129,0.05)' : 'rgba(255,255,255,0.02)',
        transition: 'all 0.3s', marginBottom: '32px'
      }}>
        <input {...getInputProps()} />
        {uploading ? (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '16px' }}>
            <div style={{ width: '48px', height: '48px', border: '3px solid rgba(99,102,241,0.2)', borderTopColor: '#6366f1', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
            <p style={{ color: '#6366f1', fontWeight: '600' }}>Analyzing with AI... (15-30 sec)</p>
          </div>
        ) : resume ? (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px' }}>
            <CheckCircle size={40} color="#10b981" />
            <p style={{ fontSize: '15px', fontWeight: '600', color: '#10b981' }}>{resume.filename}</p>
            <p style={{ color: '#64748b', fontSize: '13px' }}>Analyzed on {new Date(resume.parsedAt).toLocaleDateString()} · Drop new PDF to re-analyze</p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px' }}>
            <Upload size={40} color="#6366f1" />
            <p style={{ fontSize: '16px', fontWeight: '700' }}>{isDragActive ? 'Drop your PDF here' : 'Drag & drop your resume PDF'}</p>
            <p style={{ color: '#64748b', fontSize: '13px' }}>or click to browse · PDF only · Max 5MB</p>
            <button className="btn btn-primary">Choose File</button>
          </div>
        )}
      </div>

      {resume && !loading && (
        <div className="animate-fadeIn">
          <div style={{ display: 'flex', gap: '4px', background: 'rgba(255,255,255,0.04)', borderRadius: '12px', padding: '4px', marginBottom: '24px' }}>
            {['overview', 'roadmap', 'skills'].map(tab => (
              <button key={tab} onClick={() => setActiveTab(tab)} style={{
                flex: 1, padding: '10px', borderRadius: '10px', border: 'none', cursor: 'pointer',
                background: activeTab === tab ? 'linear-gradient(135deg, #6366f1, #8b5cf6)' : 'transparent',
                color: activeTab === tab ? 'white' : '#64748b', fontWeight: '600', fontSize: '14px', transition: 'all 0.2s'
              }}>
                {tab === 'overview' ? '📊 Overview' : tab === 'roadmap' ? '🗺️ Roadmap' : '🎯 Skills'}
              </button>
            ))}
          </div>

          {activeTab === 'overview' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <div className="glass-card-static" style={{ padding: '24px' }}>
                <h3 style={{ fontSize: '16px', fontWeight: '700', marginBottom: '16px' }}>🛠️ Detected Skills</h3>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                  {resume.skills?.map(skill => (
                    <span key={skill} style={{ background: 'rgba(99,102,241,0.15)', color: '#a5b4fc', border: '1px solid rgba(99,102,241,0.3)', padding: '4px 12px', borderRadius: '20px', fontSize: '13px', fontWeight: '600' }}>{skill}</span>
                  ))}
                </div>
              </div>

              {resume.experience?.length > 0 && (
                <div className="glass-card-static" style={{ padding: '24px' }}>
                  <h3 style={{ fontSize: '16px', fontWeight: '700', marginBottom: '16px' }}>💼 Experience</h3>
                  {resume.experience.map((exp, i) => (
                    <div key={i} style={{ padding: '16px', background: 'rgba(255,255,255,0.03)', borderRadius: '10px', borderLeft: '3px solid #6366f1', marginBottom: '12px' }}>
                      <div style={{ fontWeight: '700', fontSize: '15px' }}>{exp.role}</div>
                      <div style={{ color: '#6366f1', fontSize: '13px', margin: '4px 0' }}>{exp.company} · {exp.duration}</div>
                      <div style={{ color: '#64748b', fontSize: '13px' }}>{exp.description}</div>
                    </div>
                  ))}
                </div>
              )}

              {resume.projects?.length > 0 && (
                <div className="glass-card-static" style={{ padding: '24px' }}>
                  <h3 style={{ fontSize: '16px', fontWeight: '700', marginBottom: '16px' }}>🚀 Projects</h3>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '14px' }}>
                    {resume.projects.map((proj, i) => (
                      <div key={i} style={{ padding: '16px', background: 'rgba(255,255,255,0.03)', borderRadius: '10px' }}>
                        <div style={{ fontWeight: '700', fontSize: '14px', marginBottom: '6px' }}>{proj.name}</div>
                        <div style={{ color: '#64748b', fontSize: '12px', marginBottom: '10px' }}>{proj.description}</div>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                          {proj.technologies?.slice(0, 4).map(t => (
                            <span key={t} style={{ background: 'rgba(6,182,212,0.1)', color: '#67e8f9', padding: '2px 8px', borderRadius: '12px', fontSize: '11px' }}>{t}</span>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'roadmap' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              {roadmap.tracks?.length > 0 && (
                <div className="glass-card-static" style={{ padding: '24px' }}>
                  <h3 style={{ fontSize: '16px', fontWeight: '700', marginBottom: '16px' }}>🎯 Recommended Tracks</h3>
                  {roadmap.tracks.map((track, i) => (
                    <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '14px', padding: '16px', background: 'rgba(255,255,255,0.03)', borderRadius: '12px', marginBottom: '10px' }}>
                      <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: 'linear-gradient(135deg, #6366f1, #8b5cf6)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '16px', fontWeight: '800', color: 'white', flexShrink: 0 }}>{track.match}%</div>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontWeight: '700', fontSize: '15px', marginBottom: '4px' }}>{track.name}</div>
                        <div style={{ color: '#64748b', fontSize: '12px' }}>{track.description}</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
              {roadmap.recommendations?.length > 0 && (
                <div className="glass-card-static" style={{ padding: '20px' }}>
                  <h3 style={{ fontSize: '15px', fontWeight: '700', marginBottom: '14px' }}>💡 AI Recommendations</h3>
                  {roadmap.recommendations.map((rec, i) => (
                    <div key={i} style={{ display: 'flex', gap: '10px', padding: '8px 0', borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                      <span style={{ color: '#6366f1', fontWeight: '700' }}>{i + 1}.</span>
                      <span style={{ color: '#94a3b8', fontSize: '13px' }}>{rec}</span>
                    </div>
                  ))}
                </div>
              )}
              <div style={{ textAlign: 'center' }}>
                <Link to="/interview/setup" className="btn btn-primary btn-lg">🎯 Start Personalized Interview</Link>
              </div>
            </div>
          )}

          {activeTab === 'skills' && (
            <div className="glass-card-static" style={{ padding: '24px' }}>
              <h3 style={{ fontSize: '16px', fontWeight: '700', marginBottom: '20px' }}>📊 Skill Assessment</h3>
              {Object.entries(skillAssessment).length > 0 ? (
                Object.entries(skillAssessment).sort(([,a],[,b]) => b-a).map(([skill, score]) => (
                  <div key={skill} style={{ marginBottom: '14px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                      <span style={{ fontSize: '14px', color: '#94a3b8', fontWeight: '500' }}>{skill}</span>
                      <span style={{ fontSize: '14px', fontWeight: '700', color: score >= 80 ? '#10b981' : score >= 60 ? '#f59e0b' : '#ef4444' }}>{score}%</span>
                    </div>
                    <div className="progress-bar-container">
                      <div className="progress-bar" style={{ width: `${score}%`, background: score >= 80 ? 'linear-gradient(135deg, #10b981, #059669)' : score >= 60 ? 'linear-gradient(135deg, #f59e0b, #ef4444)' : 'linear-gradient(135deg, #ef4444, #dc2626)' }} />
                    </div>
                  </div>
                ))
              ) : (
                <div style={{ textAlign: 'center', color: '#475569', padding: '24px' }}>
                  <Brain size={32} style={{ marginBottom: '12px', opacity: 0.3 }} />
                  <p>No skill assessment available</p>
                </div>
              )}
            </div>
          )}
        </div>
      )}
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
};

export default ResumePage;
