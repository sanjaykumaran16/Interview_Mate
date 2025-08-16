import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { ArrowLeft, Mic, MicOff, Send, RotateCcw, Play, Pause, Volume2, CheckCircle, AlertCircle } from 'lucide-react';
import QuestionCard from '../components/QuestionCard';
import api from '../services/api';
import { normalizeQuestion } from '../utils/questionUtils';

const HRPractice = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [currentQuestion, setCurrentQuestion] = useState(null);
  const [difficulty, setDifficulty] = useState('medium');
  const [answer, setAnswer] = useState('');
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [error, setError] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [audioBlob, setAudioBlob] = useState(null);
  const [audioUrl, setAudioUrl] = useState('');
  
  const mediaRecorderRef = useRef(null);
  const audioRef = useRef(null);

  const difficulties = [
    { value: 'easy', label: 'Easy', color: 'text-green-600' },
    { value: 'medium', label: 'Medium', color: 'text-yellow-600' },
    { value: 'hard', label: 'Hard', color: 'text-red-600' }
  ];

  useEffect(() => {
    getNewQuestion();
    return () => {
      if (audioUrl) {
        URL.revokeObjectURL(audioUrl);
      }
    };
  }, []);

  const getNewQuestion = async () => {
    setLoading(true);
    setError('');
    setFeedback(null);
    setAnswer('');
    setAudioBlob(null);
    setAudioUrl('');
    
    try {
      const response = await api.get('/questions', {
        params: {
          type: 'hr',
          difficulty,
          ai: 'true'
        }
      });
      
      const normalized = normalizeQuestion(response.data.question, 'hr');
      console.log('Original question:', response.data.question);
      console.log('Normalized question:', normalized);
      setCurrentQuestion(normalized);
    } catch (err) {
      setError('Failed to load question. Please try again.');
      console.error('Error loading question:', err);
    } finally {
      setLoading(false);
    }
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaRecorderRef.current = new MediaRecorder(stream);
      const chunks = [];

      mediaRecorderRef.current.ondataavailable = (event) => {
        chunks.push(event.data);
      };

      mediaRecorderRef.current.onstop = () => {
        const blob = new Blob(chunks, { type: 'audio/wav' });
        setAudioBlob(blob);
        const url = URL.createObjectURL(blob);
        setAudioUrl(url);
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorderRef.current.start();
      setIsRecording(true);
    } catch (err) {
      setError('Failed to access microphone. Please check permissions.');
      console.error('Recording error:', err);
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const playAudio = () => {
    if (audioRef.current) {
      audioRef.current.play();
      setIsPlaying(true);
    }
  };

  const pauseAudio = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      setIsPlaying(false);
    }
  };

  const handleSubmit = async () => {
    if (!answer.trim() && !audioBlob) {
      setError('Please provide an answer (text or voice recording) before submitting.');
      return;
    }

    setSubmitting(true);
    setError('');
    
    try {
      console.log('Submitting with question:', currentQuestion);
      console.log('Question ID:', currentQuestion.id);
      
      const formData = new FormData();
      formData.append('questionId', currentQuestion.id);
      formData.append('questionType', 'hr'); // Fixed: was 'type', should be 'questionType'
      formData.append('answer', answer);
      formData.append('difficulty', difficulty);
      
      if (audioBlob) {
        formData.append('audio', audioBlob, 'recording.wav');
      }

      const response = await api.post('/submissions', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      
      setFeedback(response.data.feedback);
      
      // Save to local storage for history
      const submissions = JSON.parse(localStorage.getItem('hrSubmissions') || '[]');
      submissions.unshift({
        id: response.data.submission.id,
        question: currentQuestion.text,
        answer,
        difficulty,
        feedback: response.data.feedback,
        timestamp: new Date().toISOString()
      });
      localStorage.setItem('hrSubmissions', JSON.stringify(submissions.slice(0, 50)));
      
    } catch (err) {
      console.error('Submission error:', err);
      if (err.response?.data?.message) {
        setError(err.response.data.message);
      } else {
        setError('Failed to submit answer. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading your HR question...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <button
              onClick={() => navigate('/dashboard')}
              className="flex items-center space-x-2 text-gray-600 hover:text-gray-900 transition-colors"
            >
              <ArrowLeft className="w-5 h-5" />
              <span>Back to Dashboard</span>
            </button>
            
            <div className="flex items-center space-x-4">
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
              >
                {difficulties.map(diff => (
                  <option key={diff.value} value={diff.value} className={diff.color}>
                    {diff.label}
                  </option>
                ))}
              </select>
              
              <button
                onClick={getNewQuestion}
                className="flex items-center space-x-2 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
              >
                <RotateCcw className="w-4 h-4" />
                <span>New Question</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="space-y-6">
          {/* Question Panel */}
          <div className="bg-white rounded-lg shadow-sm border p-6">
            <div className="flex items-center justify-between mb-4">
              <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                difficulty === 'easy' ? 'bg-green-100 text-green-800' :
                difficulty === 'medium' ? 'bg-yellow-100 text-yellow-800' :
                'bg-red-100 text-red-800'
              }`}>
                {difficulty.toUpperCase()}
              </span>
            </div>
            
            <QuestionCard question={currentQuestion} type="hr" difficulty={difficulty} />
          </div>

          {/* Answer Input Panel */}
          <div className="bg-white rounded-lg shadow-sm border p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Your Answer</h3>
            
            {/* Voice Recording */}
            <div className="mb-6">
              <div className="flex items-center space-x-4 mb-4">
                <button
                  onClick={isRecording ? stopRecording : startRecording}
                  className={`flex items-center space-x-2 px-4 py-2 rounded-lg transition-colors ${
                    isRecording
                      ? 'bg-red-100 text-red-700 hover:bg-red-200 border border-red-300'
                      : 'bg-green-100 text-green-700 hover:bg-green-200 border border-green-300'
                  }`}
                >
                  {isRecording ? (
                    <>
                      <MicOff className="w-4 h-4" />
                      <span>Stop Recording</span>
                    </>
                  ) : (
                    <>
                      <Mic className="w-4 h-4" />
                      <span>Start Recording</span>
                    </>
                  )}
                </button>
                
                {audioBlob && (
                  <div className="flex items-center space-x-2">
                    <button
                      onClick={isPlaying ? pauseAudio : playAudio}
                      className="flex items-center space-x-2 px-3 py-2 bg-blue-100 text-blue-700 rounded-lg hover:bg-blue-200 transition-colors border border-blue-300"
                    >
                      {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                      <span>{isPlaying ? 'Pause' : 'Play'}</span>
                    </button>
                    <Volume2 className="w-4 h-4 text-gray-400" />
                    <span className="text-sm text-gray-600">Voice recording ready</span>
                  </div>
                )}
              </div>
              
              {audioBlob && (
                <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
                  <div className="flex items-center space-x-2 mb-2">
                    <CheckCircle className="w-4 h-4 text-green-600" />
                    <span className="text-sm font-medium text-green-800">Voice recording captured successfully!</span>
                  </div>
                  <audio
                    ref={audioRef}
                    src={audioUrl}
                    onEnded={() => setIsPlaying(false)}
                    onPause={() => setIsPlaying(false)}
                    className="w-full"
                    controls
                  />
                  <p className="text-sm text-green-700 mt-2">
                    You can play it back above or add additional text below. Both will be submitted together.
                  </p>
                </div>
              )}
              
              {!audioBlob && (
                <div className="p-3 bg-gray-50 border border-gray-200 rounded-lg">
                  <p className="text-sm text-gray-600">
                    Click "Start Recording" to record your voice answer, or type your answer below.
                  </p>
                </div>
              )}
            </div>

            {/* Text Input */}
            <div className="mb-6">
              <label htmlFor="answer" className="block text-sm font-medium text-gray-700 mb-2">
                Additional Text Answer (Optional)
              </label>
              <textarea
                id="answer"
                value={answer}
                onChange={(e) => setAnswer(e.target.value)}
                placeholder="Type your answer here, or use voice recording above..."
                rows={6}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent resize-none"
              />
            </div>

            {/* Submit Button */}
            <button
              onClick={handleSubmit}
              disabled={(!answer.trim() && !audioBlob) || submitting}
              className={`w-full flex items-center justify-center space-x-2 px-6 py-3 rounded-lg transition-colors ${
                (!answer.trim() && !audioBlob) || submitting
                  ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                  : 'bg-green-600 text-white hover:bg-green-700'
              }`}
            >
              {submitting ? (
                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
              ) : (
                <Send className="w-5 h-5" />
              )}
              <span>
                {submitting 
                  ? 'Submitting...' 
                  : (!answer.trim() && !audioBlob) 
                    ? 'Provide answer or voice recording to submit' 
                    : 'Submit Answer'
                }
              </span>
            </button>
            
            {/* Submission Status */}
            {(!answer.trim() && !audioBlob) && (
              <div className="mt-2 text-center">
                <p className="text-sm text-gray-500">
                  Please provide either a text answer or voice recording to submit
                </p>
              </div>
            )}
          </div>

          {/* Error Display */}
          {error && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4">
              <div className="flex items-center space-x-2">
                <AlertCircle className="w-5 h-5 text-red-500" />
                <span className="text-red-700">{error}</span>
              </div>
            </div>
          )}

          {/* Feedback Display */}
          {feedback && (
            <div className="bg-white rounded-lg shadow-sm border p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-gray-900">AI Feedback</h3>
                <div className="flex items-center space-x-2">
                  <span className="text-sm text-gray-500">Score:</span>
                  <span className={`text-lg font-bold ${
                    feedback.score >= 80 ? 'text-green-600' :
                    feedback.score >= 60 ? 'text-yellow-600' :
                    'text-red-600'
                  }`}>
                    {feedback.score}/100
                  </span>
                </div>
              </div>
              
              <div className="space-y-4">
                <div>
                  <h4 className="text-sm font-semibold text-gray-700 mb-2">Overall Comments</h4>
                  <p className="text-gray-600">{feedback.comments}</p>
                </div>
                
                {feedback.strengths && feedback.strengths.length > 0 && (
                  <div>
                    <h4 className="text-sm font-semibold text-gray-700 mb-2">Strengths</h4>
                    <ul className="space-y-1">
                      {feedback.strengths.map((strength, index) => (
                        <li key={index} className="flex items-center space-x-2 text-sm text-gray-600">
                          <CheckCircle className="w-4 h-4 text-green-500" />
                          <span>{strength}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                
                {feedback.improvements && feedback.improvements.length > 0 && (
                  <div>
                    <h4 className="text-sm font-semibold text-gray-700 mb-2">Areas for Improvement</h4>
                    <ul className="space-y-1">
                      {feedback.improvements.map((improvement, index) => (
                        <li key={index} className="flex items-center space-x-2 text-sm text-gray-600">
                          <AlertCircle className="w-4 h-4 text-yellow-500" />
                          <span>{improvement}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                
                {feedback.behavioralAnalysis && (
                  <div>
                    <h4 className="text-sm font-semibold text-gray-700 mb-2">Behavioral Analysis</h4>
                    <p className="text-gray-600">{feedback.behavioralAnalysis}</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Tips Section */}
          <div className="bg-gradient-to-r from-green-50 to-blue-50 rounded-xl p-6 border border-green-100">
            <h3 className="text-lg font-semibold text-green-900 mb-3">💡 Interview Tips</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-green-800">
              <div className="flex items-start space-x-2">
                <div className="w-2 h-2 bg-green-400 rounded-full mt-2 flex-shrink-0"></div>
                <p>Use the STAR method: Situation, Task, Action, Result</p>
              </div>
              <div className="flex items-start space-x-2">
                <div className="w-2 h-2 bg-green-400 rounded-full mt-2 flex-shrink-0"></div>
                <p>Provide specific examples and quantifiable results</p>
              </div>
              <div className="flex items-start space-x-2">
                <div className="w-2 h-2 bg-green-400 rounded-full mt-2 flex-shrink-0"></div>
                <p>Be authentic and honest about challenges faced</p>
              </div>
              <div className="flex items-start space-x-2">
                <div className="w-2 h-2 bg-green-400 rounded-full mt-2 flex-shrink-0"></div>
                <p>Practice active listening and ask clarifying questions</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default HRPractice; 