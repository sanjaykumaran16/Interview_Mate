import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { interviewApi } from '../services/api';
import {
  Mic, MicOff, Volume2, VolumeX, Play, Pause, Square,
  ChevronRight, Brain, Clock, Send, AlertCircle
} from 'lucide-react';
import toast from 'react-hot-toast';

const CATEGORY_COLORS = {
  TECHNICAL: '#6366f1', HR: '#10b981', BEHAVIORAL: '#f59e0b',
  DSA: '#ef4444', SYSTEM_DESIGN: '#06b6d4', DATABASE: '#8b5cf6'
};

const InterviewScreen = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [interview, setInterview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [currentQIndex, setCurrentQIndex] = useState(0);
  const [questions, setQuestions] = useState([]);
  const [answerText, setAnswerText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [evaluation, setEvaluation] = useState(null);
  const [followUp, setFollowUp] = useState(null);
  const [status, setStatus] = useState('ready'); // ready | recording | paused | done
  const [timer, setTimer] = useState(0);
  const [mode, setMode] = useState('text'); // 'text' | 'voice'
  const [voiceActive, setVoiceActive] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [aiSpeaking, setAiSpeaking] = useState(false);
  const [speechEnabled, setSpeechEnabled] = useState(true);
  const [answeredQIds, setAnsweredQIds] = useState(new Set());

  const recognitionRef = useRef(null);
  const timerRef = useRef(null);
  const startTimeRef = useRef(null);

  useEffect(() => {
    loadInterview();
    return () => {
      clearInterval(timerRef.current);
      if (recognitionRef.current) recognitionRef.current.abort();
      window.speechSynthesis?.cancel();
    };
  }, [id]);

  // Timer
  useEffect(() => {
    if (status === 'recording') {
      timerRef.current = setInterval(() => setTimer(t => t + 1), 1000);
    } else {
      clearInterval(timerRef.current);
    }
    return () => clearInterval(timerRef.current);
  }, [status]);

  const loadInterview = async () => {
    try {
      const res = await interviewApi.get(id);
      const iv = res.data.interview;
      setInterview(iv);
      setQuestions(iv.questions || []);

      if (iv.status === 'PENDING') {
        await interviewApi.start(id);
      } else if (iv.status === 'COMPLETED') {
        navigate(`/interview/${id}/results`);
        return;
      }

      // Speak first question
      setTimeout(() => speakText(iv.questions[0]?.text), 800);
    } catch (err) {
      toast.error('Failed to load interview');
      navigate('/dashboard');
    } finally {
      setLoading(false);
    }
  };

  const speakText = (text) => {
    if (!speechEnabled || !text || !window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 0.9;
    utterance.pitch = 1;
    const voices = window.speechSynthesis.getVoices();
    const preferred = voices.find(v => v.name.includes('Google') || v.name.includes('Premium') || v.lang === 'en-US');
    if (preferred) utterance.voice = preferred;
    utterance.onstart = () => setAiSpeaking(true);
    utterance.onend = () => setAiSpeaking(false);
    window.speechSynthesis.speak(utterance);
  };

  const startVoiceRecording = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      toast.error('Voice not supported in this browser. Use Chrome.');
      setMode('text');
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = 'en-US';

    recognition.onresult = (e) => {
      let finalTranscript = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        if (e.results[i].isFinal) finalTranscript += e.results[i][0].transcript + ' ';
      }
      if (finalTranscript) {
        setTranscript(prev => prev + finalTranscript);
        setAnswerText(prev => prev + finalTranscript);
      }
    };

    recognition.onerror = (e) => {
      if (e.error !== 'no-speech') toast.error('Voice recognition error');
      setVoiceActive(false);
    };

    recognitionRef.current = recognition;
    recognition.start();
    setVoiceActive(true);
    setStatus('recording');
    startTimeRef.current = Date.now();
    toast.success('Recording started 🎤');
  };

  const stopVoiceRecording = () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
      recognitionRef.current = null;
    }
    setVoiceActive(false);
    setStatus('ready');
  };

  const currentQuestion = questions[currentQIndex];

  const handleSubmitAnswer = async () => {
    if (!answerText.trim() && !transcript.trim()) {
      toast.error('Please provide an answer first');
      return;
    }
    if (!currentQuestion) return;

    stopVoiceRecording();
    setSubmitting(true);

    try {
      const duration = startTimeRef.current ? Math.round((Date.now() - startTimeRef.current) / 1000) : timer;
      const res = await interviewApi.submitAnswer(id, {
        questionId: currentQuestion.id,
        answerText: answerText.trim(),
        transcript: transcript.trim(),
        timeSpent: timer,
        speechDuration: duration
      });

      setEvaluation(res.data.evaluation);
      setSubmitted(true);
      setAnsweredQIds(prev => new Set([...prev, currentQuestion.id]));

      if (res.data.followUp) {
        setFollowUp(res.data.followUp);
        // Add follow-up to questions list
        setQuestions(prev => {
          const insertIdx = currentQIndex + 1;
          const newQuestions = [...prev];
          newQuestions.splice(insertIdx, 0, res.data.followUp);
          return newQuestions;
        });
        setTimeout(() => speakText(res.data.followUp.text), 1000);
      }

      toast.success(`Answer evaluated! Score: ${Math.round(res.data.evaluation?.score || 0)}/100`);
    } catch (err) {
      toast.error('Failed to submit answer');
    } finally {
      setSubmitting(false);
    }
  };

  const handleNext = () => {
    if (currentQIndex < questions.length - 1) {
      setCurrentQIndex(prev => prev + 1);
      setAnswerText('');
      setTranscript('');
      setSubmitted(false);
      setEvaluation(null);
      setFollowUp(null);
      setTimer(0);
      setStatus('ready');
      setTimeout(() => speakText(questions[currentQIndex + 1]?.text), 500);
    } else {
      handleFinishInterview();
    }
  };

  const handleFinishInterview = async () => {
    if (!window.confirm('Are you sure you want to finish the interview?')) return;
    try {
      await interviewApi.complete(id);
      navigate(`/interview/${id}/results`);
    } catch {
      navigate(`/interview/${id}/results`);
    }
  };

  const formatTime = (seconds) => {
    const m = Math.floor(seconds / 60).toString().padStart(2, '0');
    const s = (seconds % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  if (loading) {
    return (
      <div style={{ minHeight: '80vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '20px' }}>
        <div style={{ width: '64px', height: '64px', borderRadius: '50%', border: '3px solid rgba(99,102,241,0.2)', borderTopColor: '#6366f1', animation: 'spin 0.8s linear infinite' }} />
        <p style={{ color: '#94a3b8' }}>Preparing your interview...</p>
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  if (!currentQuestion) return null;

  const progress = ((currentQIndex) / questions.length) * 100;

  return (
    <div style={{ maxWidth: '900px', margin: '0 auto', padding: '24px' }}>
      {/* Top Bar */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h1 style={{ fontSize: '18px', fontWeight: '700', marginBottom: '4px' }}>{interview?.title}</h1>
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            <span style={{ fontSize: '12px', color: '#64748b' }}>Q {currentQIndex + 1} of {questions.length}</span>
            <span className={`tag tag-${currentQuestion.category?.toLowerCase()}`}>{currentQuestion.category?.replace('_', ' ')}</span>
            {currentQuestion.isFollowUp && <span style={{ fontSize: '11px', color: '#f59e0b', background: 'rgba(245,158,11,0.1)', padding: '2px 8px', borderRadius: '12px' }}>Follow-up</span>}
          </div>
        </div>
        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#64748b', fontSize: '14px' }}>
            <Clock size={14} />
            <span className="mono">{formatTime(timer)}</span>
          </div>
          <button
            onClick={() => { setSpeechEnabled(p => !p); window.speechSynthesis?.cancel(); }}
            className="btn btn-ghost btn-sm"
            title={speechEnabled ? 'Mute AI voice' : 'Enable AI voice'}
          >
            {speechEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
          </button>
          <button onClick={handleFinishInterview} className="btn btn-danger btn-sm">
            End Interview
          </button>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="progress-bar-container" style={{ marginBottom: '24px', height: '4px' }}>
        <div className="progress-bar progress-primary" style={{ width: `${progress}%` }} />
      </div>

      {/* AI Avatar + Question */}
      <div className="glass-card-static" style={{ padding: '32px', marginBottom: '20px' }}>
        <div style={{ display: 'flex', gap: '20px', alignItems: 'flex-start' }}>
          {/* AI Avatar */}
          <div style={{ flexShrink: 0 }}>
            <div
              style={{
                width: '60px', height: '60px', borderRadius: '50%',
                background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                boxShadow: aiSpeaking ? '0 0 0 0 rgba(99,102,241,0.4)' : 'none',
              }}
              className={aiSpeaking ? 'ai-avatar-speaking' : ''}
            >
              <Brain size={28} color="white" />
            </div>
            {aiSpeaking && (
              <div style={{ display: 'flex', gap: '3px', justifyContent: 'center', marginTop: '8px' }}>
                {Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="waveform-bar" style={{ animationDelay: `${i * 0.1}s` }} />
                ))}
              </div>
            )}
          </div>

          {/* Question */}
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: '11px', color: '#64748b', marginBottom: '8px', fontWeight: '600', textTransform: 'uppercase' }}>
              AI Interviewer
            </div>
            <p style={{ fontSize: '17px', lineHeight: '1.7', color: '#f1f5f9', fontWeight: '500' }}>
              {currentQuestion.text}
            </p>
            <button
              onClick={() => speakText(currentQuestion.text)}
              style={{ marginTop: '12px', background: 'none', border: 'none', cursor: 'pointer', color: '#6366f1', fontSize: '12px', display: 'flex', alignItems: 'center', gap: '6px' }}
            >
              <Volume2 size={14} /> Repeat question
            </button>
          </div>
        </div>
      </div>

      {/* Answer Section */}
      {!submitted ? (
        <div className="glass-card-static" style={{ padding: '24px', marginBottom: '20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <h3 style={{ fontSize: '15px', fontWeight: '700' }}>Your Answer</h3>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                onClick={() => setMode('text')}
                className={`btn btn-sm ${mode === 'text' ? 'btn-primary' : 'btn-secondary'}`}
              >
                ⌨️ Text
              </button>
              <button
                onClick={() => setMode('voice')}
                className={`btn btn-sm ${mode === 'voice' ? 'btn-primary' : 'btn-secondary'}`}
              >
                🎤 Voice
              </button>
            </div>
          </div>

          {mode === 'text' ? (
            <textarea
              id="answer-textarea"
              value={answerText}
              onChange={e => setAnswerText(e.target.value)}
              placeholder="Type your answer here... Be thorough and specific."
              rows={6}
              className="input"
              style={{ resize: 'vertical', fontFamily: 'Inter, sans-serif', lineHeight: '1.6' }}
            />
          ) : (
            <div>
              {/* Voice Recorder */}
              <div style={{ textAlign: 'center', padding: '24px' }}>
                <div style={{ marginBottom: '20px' }}>
                  {voiceActive && (
                    <div style={{ display: 'flex', gap: '4px', justifyContent: 'center', marginBottom: '16px', alignItems: 'flex-end', height: '32px' }}>
                      {Array.from({ length: 8 }).map((_, i) => (
                        <div key={i} className="waveform-bar" />
                      ))}
                    </div>
                  )}
                  <button
                    onClick={voiceActive ? stopVoiceRecording : startVoiceRecording}
                    style={{
                      width: '80px', height: '80px', borderRadius: '50%',
                      border: 'none', cursor: 'pointer',
                      background: voiceActive
                        ? 'linear-gradient(135deg, #ef4444, #dc2626)'
                        : 'linear-gradient(135deg, #6366f1, #8b5cf6)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      boxShadow: voiceActive ? '0 0 0 8px rgba(239,68,68,0.2)' : '0 0 20px rgba(99,102,241,0.3)',
                      transition: 'all 0.3s'
                    }}
                  >
                    {voiceActive ? <MicOff size={32} color="white" /> : <Mic size={32} color="white" />}
                  </button>
                </div>
                <p style={{ color: '#64748b', fontSize: '13px' }}>
                  {voiceActive ? '🔴 Recording... Click to stop' : 'Click to start voice recording'}
                </p>
              </div>

              {/* Transcript display */}
              {transcript && (
                <div style={{ background: 'rgba(255,255,255,0.03)', borderRadius: '10px', padding: '16px', marginTop: '12px' }}>
                  <div style={{ fontSize: '11px', color: '#6366f1', fontWeight: '600', marginBottom: '8px' }}>TRANSCRIPT</div>
                  <p style={{ color: '#94a3b8', fontSize: '14px', lineHeight: '1.6' }}>{transcript}</p>
                </div>
              )}

              {/* Allow editing transcript */}
              {transcript && (
                <textarea
                  value={answerText}
                  onChange={e => setAnswerText(e.target.value)}
                  placeholder="Edit your answer or add more details..."
                  rows={3}
                  className="input"
                  style={{ marginTop: '12px', resize: 'vertical' }}
                />
              )}
            </div>
          )}

          <div style={{ display: 'flex', gap: '12px', marginTop: '16px', justifyContent: 'flex-end' }}>
            <button
              id="submit-answer"
              className="btn btn-primary btn-lg"
              onClick={handleSubmitAnswer}
              disabled={submitting || (!answerText.trim() && !transcript.trim())}
            >
              {submitting ? (
                <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <div style={{ width: '16px', height: '16px', border: '2px solid rgba(255,255,255,0.3)', borderTopColor: 'white', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
                  Evaluating...
                </span>
              ) : (
                <><Send size={16} /> Submit Answer</>
              )}
            </button>
          </div>
        </div>
      ) : (
        /* Evaluation Result */
        <div className="animate-fadeIn">
          <div className="glass-card-static" style={{ padding: '24px', marginBottom: '16px', borderColor: 'rgba(16,185,129,0.2)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '20px', flexWrap: 'wrap', gap: '12px' }}>
              <div>
                <div style={{ fontSize: '12px', color: '#64748b', marginBottom: '4px' }}>AI EVALUATION</div>
                <h3 style={{ fontSize: '16px', fontWeight: '700' }}>Your Score</h3>
              </div>
              <div style={{
                width: '64px', height: '64px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center',
                background: evaluation?.score >= 80 ? 'rgba(16,185,129,0.15)' : evaluation?.score >= 60 ? 'rgba(245,158,11,0.15)' : 'rgba(239,68,68,0.15)',
                border: `2px solid ${evaluation?.score >= 80 ? '#10b981' : evaluation?.score >= 60 ? '#f59e0b' : '#ef4444'}`,
                fontSize: '20px', fontWeight: '800',
                color: evaluation?.score >= 80 ? '#10b981' : evaluation?.score >= 60 ? '#f59e0b' : '#ef4444'
              }}>
                {Math.round(evaluation?.score || 0)}
              </div>
            </div>

            {/* Score breakdown */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: '12px', marginBottom: '20px' }}>
              {[
                { label: 'Accuracy', val: evaluation?.accuracy },
                { label: 'Clarity', val: evaluation?.clarity },
                { label: 'Depth', val: evaluation?.technicalDepth },
                { label: 'Communication', val: evaluation?.communication }
              ].map(({ label, val }) => (
                <div key={label} style={{ background: 'rgba(255,255,255,0.03)', borderRadius: '10px', padding: '12px', textAlign: 'center' }}>
                  <div style={{ fontSize: '18px', fontWeight: '800', color: val >= 80 ? '#10b981' : val >= 60 ? '#f59e0b' : '#ef4444', marginBottom: '4px' }}>{Math.round(val || 0)}</div>
                  <div style={{ fontSize: '11px', color: '#64748b' }}>{label}</div>
                </div>
              ))}
            </div>

            <p style={{ color: '#94a3b8', fontSize: '14px', lineHeight: '1.6', marginBottom: '16px' }}>
              {evaluation?.aiComments}
            </p>

            {evaluation?.improvements?.length > 0 && (
              <div style={{ background: 'rgba(245,158,11,0.05)', borderRadius: '10px', padding: '14px' }}>
                <div style={{ fontSize: '12px', color: '#f59e0b', fontWeight: '700', marginBottom: '8px' }}>💡 IMPROVEMENTS</div>
                {evaluation.improvements.map((imp, i) => (
                  <div key={i} style={{ fontSize: '13px', color: '#94a3b8', padding: '3px 0' }}>• {imp}</div>
                ))}
              </div>
            )}

            {/* Follow-up notice */}
            {followUp && (
              <div style={{ background: 'rgba(99,102,241,0.1)', borderRadius: '10px', padding: '14px', marginTop: '16px', borderLeft: '3px solid #6366f1' }}>
                <div style={{ fontSize: '12px', color: '#6366f1', fontWeight: '700', marginBottom: '6px' }}>🔍 FOLLOW-UP QUESTION</div>
                <p style={{ color: '#a5b4fc', fontSize: '14px' }}>{followUp.text}</p>
              </div>
            )}
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
            {currentQIndex < questions.length - 1 ? (
              <button id="next-question" className="btn btn-primary btn-lg" onClick={handleNext}>
                {followUp ? '→ Answer Follow-up' : '→ Next Question'}
                <ChevronRight size={18} />
              </button>
            ) : (
              <button id="finish-interview" className="btn btn-success btn-lg" onClick={handleFinishInterview}>
                ✅ Finish & See Results
              </button>
            )}
          </div>
        </div>
      )}
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
};

export default InterviewScreen;
