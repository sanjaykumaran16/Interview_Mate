import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { interviewApi } from '../services/api';
import {
  LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer,
  RadarChart, PolarGrid, PolarAngleAxis, Radar
} from 'recharts';
import { Trophy, Download, ChevronDown, ChevronUp, Brain, Mic, Clock, MessageSquare } from 'lucide-react';

const InterviewResults = () => {
  const { id } = useParams();
  const [interview, setInterview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [expandedQ, setExpandedQ] = useState(null);

  useEffect(() => {
    interviewApi.get(id)
      .then(res => setInterview(res.data.interview))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [id]);

  const handleDownloadTranscript = async () => {
    try {
      const res = await interviewApi.getTranscript(id);
      const blob = new Blob([res.data], { type: 'text/plain' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `interview-${id}.txt`;
      a.click();
    } catch {
      alert('Failed to download transcript');
    }
  };

  if (loading) return (
    <div style={{ minHeight: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ width: '40px', height: '40px', border: '3px solid rgba(99,102,241,0.2)', borderTopColor: '#6366f1', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );

  if (!interview) return (
    <div style={{ textAlign: 'center', padding: '60px', color: '#64748b' }}>
      Interview not found. <Link to="/history" style={{ color: '#6366f1' }}>View History</Link>
    </div>
  );

  const totalScore = interview.totalScore;
  const responses = interview.responses || [];
  const questions = interview.questions || [];
  const speechAnalytics = interview.speechAnalytics || {};
  const categoryScores = interview.categoryScores || {};

  const scoreColor = totalScore >= 80 ? '#10b981' : totalScore >= 60 ? '#f59e0b' : '#ef4444';

  // Radar chart data for category scores
  const radarData = Object.entries(categoryScores).map(([cat, score]) => ({
    subject: cat.replace('_', ' '),
    score: Math.round(score),
    fullMark: 100
  }));

  const questionsWithResponses = questions.map(q => ({
    ...q,
    response: responses.find(r => r.questionId === q.id)
  }));

  return (
    <div style={{ maxWidth: '1000px', margin: '0 auto', padding: '32px 24px' }}>
      {/* Header */}
      <div className="animate-fadeInUp" style={{ textAlign: 'center', marginBottom: '40px' }}>
        <div style={{ fontSize: '56px', marginBottom: '16px' }}>
          {totalScore >= 80 ? '🏆' : totalScore >= 60 ? '⭐' : '📚'}
        </div>
        <h1 style={{ fontSize: '28px', fontWeight: '800', marginBottom: '8px' }}>Interview Complete!</h1>
        <p style={{ color: '#64748b', marginBottom: '24px' }}>{interview.title}</p>

        {/* Overall Score */}
        <div style={{
          display: 'inline-flex', alignItems: 'center', gap: '12px',
          background: `${scoreColor}15`, border: `2px solid ${scoreColor}50`,
          borderRadius: '20px', padding: '16px 32px'
        }}>
          <span style={{ fontSize: '48px', fontWeight: '900', color: scoreColor }}>
            {totalScore != null ? Math.round(totalScore) : 'N/A'}
          </span>
          <div style={{ textAlign: 'left' }}>
            <div style={{ fontSize: '14px', color: '#94a3b8' }}>Overall Score</div>
            <div style={{ fontSize: '16px', fontWeight: '700', color: scoreColor }}>
              {totalScore >= 80 ? 'Excellent' : totalScore >= 60 ? 'Good' : 'Needs Work'}
            </div>
          </div>
        </div>
      </div>

      {/* Stats Row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '16px', marginBottom: '32px' }}>
        {[
          { icon: '❓', label: 'Questions', value: questions.length },
          { icon: '✅', label: 'Answered', value: responses.length },
          { icon: '⏱️', label: 'Duration', value: interview.duration ? `${Math.round(interview.duration / 60)}m` : 'N/A' },
          { icon: '🎤', label: 'Speech WPM', value: speechAnalytics.avgWpm || 'N/A' },
          { icon: '💬', label: 'Filler Words', value: speechAnalytics.totalFillerWords || 0 },
          { icon: '🧠', label: 'Confidence', value: speechAnalytics.avgSpeechScore ? `${speechAnalytics.avgSpeechScore}%` : 'N/A' }
        ].map(({ icon, label, value }) => (
          <div key={label} className="glass-card" style={{ padding: '16px', textAlign: 'center' }}>
            <div style={{ fontSize: '24px', marginBottom: '8px' }}>{icon}</div>
            <div style={{ fontSize: '20px', fontWeight: '800', color: '#f1f5f9', marginBottom: '4px' }}>{value}</div>
            <div style={{ fontSize: '11px', color: '#64748b' }}>{label}</div>
          </div>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px', marginBottom: '32px' }}>
        {/* Category Scores */}
        {radarData.length > 0 && (
          <div className="glass-card-static" style={{ padding: '24px' }}>
            <h3 style={{ fontSize: '16px', fontWeight: '700', marginBottom: '20px' }}>Category Performance</h3>
            <ResponsiveContainer width="100%" height={200}>
              <RadarChart data={radarData}>
                <PolarGrid stroke="rgba(255,255,255,0.06)" />
                <PolarAngleAxis dataKey="subject" tick={{ fill: '#64748b', fontSize: 11 }} />
                <Radar name="Score" dataKey="score" stroke="#6366f1" fill="#6366f1" fillOpacity={0.2} />
                <Tooltip
                  contentStyle={{ background: 'rgba(13,21,38,0.95)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '10px' }}
                  labelStyle={{ color: '#f1f5f9' }}
                  itemStyle={{ color: '#a5b4fc' }}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        )}

        {/* Speech Analytics */}
        {speechAnalytics.avgWpm > 0 && (
          <div className="glass-card-static" style={{ padding: '24px' }}>
            <h3 style={{ fontSize: '16px', fontWeight: '700', marginBottom: '20px' }}>🎤 Speech Analytics</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {[
                { label: 'Speaking Speed', value: `${speechAnalytics.avgWpm} WPM`, ideal: '120-180 WPM', color: speechAnalytics.avgWpm >= 120 && speechAnalytics.avgWpm <= 180 ? '#10b981' : '#f59e0b' },
                { label: 'Filler Words', value: speechAnalytics.totalFillerWords || 0, ideal: 'Aim for < 5', color: (speechAnalytics.totalFillerWords || 0) <= 5 ? '#10b981' : '#ef4444' },
                { label: 'Confidence Score', value: `${speechAnalytics.avgSpeechScore || 0}%`, ideal: 'Target: 80%+', color: (speechAnalytics.avgSpeechScore || 0) >= 80 ? '#10b981' : '#f59e0b' }
              ].map(({ label, value, ideal, color }) => (
                <div key={label}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                    <span style={{ fontSize: '13px', color: '#94a3b8' }}>{label}</span>
                    <span style={{ fontSize: '13px', fontWeight: '700', color }}>{value}</span>
                  </div>
                  <div style={{ fontSize: '11px', color: '#475569' }}>{ideal}</div>
                </div>
              ))}
              {speechAnalytics.fillerWordList?.length > 0 && (
                <div>
                  <div style={{ fontSize: '12px', color: '#64748b', marginBottom: '8px' }}>Detected filler words:</div>
                  <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                    {[...new Set(speechAnalytics.fillerWordList)].map(word => (
                      <span key={word} style={{ background: 'rgba(239,68,68,0.1)', color: '#fca5a5', padding: '2px 8px', borderRadius: '12px', fontSize: '12px' }}>
                        "{word}"
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Q&A Breakdown */}
      <div style={{ marginBottom: '32px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <h2 style={{ fontSize: '20px', fontWeight: '700' }}>Question-by-Question Breakdown</h2>
          <button onClick={handleDownloadTranscript} className="btn btn-secondary btn-sm" style={{ gap: '6px' }}>
            <Download size={14} /> Download Transcript
          </button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {questionsWithResponses.map((q, idx) => {
            const resp = q.response;
            const score = resp?.score;
            const isExpanded = expandedQ === idx;

            return (
              <div key={q.id} className="glass-card-static" style={{ overflow: 'hidden' }}>
                <button
                  id={`question-${idx}`}
                  onClick={() => setExpandedQ(isExpanded ? null : idx)}
                  style={{
                    width: '100%', padding: '20px', display: 'flex', alignItems: 'center',
                    gap: '14px', background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left'
                  }}
                >
                  <div style={{
                    width: '32px', height: '32px', borderRadius: '50%', display: 'flex',
                    alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                    background: score != null
                      ? `${score >= 80 ? 'rgba(16,185,129,0.2)' : score >= 60 ? 'rgba(245,158,11,0.2)' : 'rgba(239,68,68,0.2)'}`
                      : 'rgba(255,255,255,0.05)',
                    fontSize: '13px', fontWeight: '800',
                    color: score != null ? (score >= 80 ? '#10b981' : score >= 60 ? '#f59e0b' : '#ef4444') : '#475569'
                  }}>
                    {score != null ? Math.round(score) : '—'}
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', gap: '8px', alignItems: 'center', marginBottom: '4px', flexWrap: 'wrap' }}>
                      <span style={{ fontSize: '12px', color: '#64748b' }}>Q{idx + 1}</span>
                      <span className={`tag tag-${q.category?.toLowerCase()}`}>{q.category?.replace('_', ' ')}</span>
                      {q.isFollowUp && <span style={{ fontSize: '10px', color: '#f59e0b', background: 'rgba(245,158,11,0.1)', padding: '1px 6px', borderRadius: '8px' }}>Follow-up</span>}
                    </div>
                    <p style={{ fontSize: '14px', color: '#f1f5f9', fontWeight: '500', lineHeight: '1.4' }}>
                      {q.text.substring(0, 100)}{q.text.length > 100 ? '...' : ''}
                    </p>
                  </div>
                  {isExpanded ? <ChevronUp size={16} color="#475569" /> : <ChevronDown size={16} color="#475569" />}
                </button>

                {isExpanded && resp && (
                  <div style={{ padding: '0 20px 20px', borderTop: '1px solid rgba(255,255,255,0.04)' }}>
                    {/* Score breakdown */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '10px', margin: '16px 0' }}>
                      {[
                        { label: 'Accuracy', val: resp.accuracy },
                        { label: 'Clarity', val: resp.clarity },
                        { label: 'Depth', val: resp.technicalDepth },
                        { label: 'Communication', val: resp.communication }
                      ].map(({ label, val }) => (
                        <div key={label} style={{ background: 'rgba(255,255,255,0.03)', borderRadius: '8px', padding: '10px', textAlign: 'center' }}>
                          <div style={{ fontSize: '16px', fontWeight: '800', color: val >= 80 ? '#10b981' : val >= 60 ? '#f59e0b' : '#ef4444' }}>{Math.round(val || 0)}</div>
                          <div style={{ fontSize: '10px', color: '#64748b' }}>{label}</div>
                        </div>
                      ))}
                    </div>

                    {/* Answer */}
                    {resp.answerText && (
                      <div style={{ marginBottom: '16px' }}>
                        <div style={{ fontSize: '11px', color: '#6366f1', fontWeight: '700', marginBottom: '6px' }}>YOUR ANSWER</div>
                        <p style={{ color: '#94a3b8', fontSize: '13px', lineHeight: '1.6', background: 'rgba(255,255,255,0.02)', padding: '12px', borderRadius: '8px' }}>
                          {resp.answerText}
                        </p>
                      </div>
                    )}

                    {/* AI Comments */}
                    {resp.aiComments && (
                      <div style={{ marginBottom: '16px' }}>
                        <div style={{ fontSize: '11px', color: '#10b981', fontWeight: '700', marginBottom: '6px' }}>AI FEEDBACK</div>
                        <p style={{ color: '#94a3b8', fontSize: '13px', lineHeight: '1.6' }}>{resp.aiComments}</p>
                      </div>
                    )}

                    {/* Improvements */}
                    {resp.improvements?.length > 0 && (
                      <div style={{ marginBottom: '16px', background: 'rgba(245,158,11,0.05)', borderRadius: '10px', padding: '14px' }}>
                        <div style={{ fontSize: '11px', color: '#f59e0b', fontWeight: '700', marginBottom: '8px' }}>💡 IMPROVEMENTS</div>
                        {resp.improvements.map((imp, i) => (
                          <div key={i} style={{ fontSize: '13px', color: '#94a3b8', padding: '2px 0' }}>• {imp}</div>
                        ))}
                      </div>
                    )}

                    {/* STAR Analysis */}
                    {resp.starAnalysis && (
                      <div style={{ background: 'rgba(99,102,241,0.05)', borderRadius: '10px', padding: '16px' }}>
                        <div style={{ fontSize: '11px', color: '#6366f1', fontWeight: '700', marginBottom: '12px' }}>⭐ STAR METHOD ANALYSIS</div>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '10px' }}>
                          {['situation', 'task', 'action', 'result'].map(part => {
                            const analysis = resp.starAnalysis[part];
                            return (
                              <div key={part} style={{ background: 'rgba(255,255,255,0.03)', borderRadius: '8px', padding: '10px' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px' }}>
                                  <span style={{ fontSize: '14px', fontWeight: '800', color: analysis?.present ? '#10b981' : '#ef4444' }}>
                                    {analysis?.present ? '✓' : '✗'}
                                  </span>
                                  <span style={{ fontSize: '12px', fontWeight: '700', textTransform: 'uppercase', color: '#94a3b8' }}>{part}</span>
                                </div>
                                <p style={{ fontSize: '11px', color: '#64748b' }}>{analysis?.feedback}</p>
                              </div>
                            );
                          })}
                        </div>
                        {resp.starAnalysis.suggestion && (
                          <p style={{ marginTop: '12px', fontSize: '12px', color: '#a5b4fc', fontStyle: 'italic' }}>
                            💡 {resp.starAnalysis.suggestion}
                          </p>
                        )}
                      </div>
                    )}

                    {/* Model Answer */}
                    {resp.modelAnswer && (
                      <div style={{ marginTop: '16px', background: 'rgba(16,185,129,0.05)', borderRadius: '10px', padding: '14px' }}>
                        <div style={{ fontSize: '11px', color: '#10b981', fontWeight: '700', marginBottom: '8px' }}>📝 MODEL ANSWER</div>
                        <p style={{ color: '#94a3b8', fontSize: '13px', lineHeight: '1.6' }}>{resp.modelAnswer}</p>
                      </div>
                    )}
                  </div>
                )}

                {isExpanded && !resp && (
                  <div style={{ padding: '16px 20px 20px', color: '#475569', fontSize: '13px', borderTop: '1px solid rgba(255,255,255,0.04)' }}>
                    This question was not answered.
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Actions */}
      <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap' }}>
        <Link to="/interview/setup" className="btn btn-primary btn-lg">
          🔄 Practice Again
        </Link>
        <Link to="/dashboard" className="btn btn-secondary btn-lg">
          📊 Dashboard
        </Link>
        <Link to="/learning-path" className="btn btn-secondary btn-lg">
          📚 Learning Path
        </Link>
      </div>
    </div>
  );
};

export default InterviewResults;
