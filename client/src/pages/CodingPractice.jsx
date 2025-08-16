import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { ArrowLeft, Play, RotateCcw, Send, CheckCircle, AlertCircle } from 'lucide-react';
import QuestionCard from '../components/QuestionCard';
import Editor from '@monaco-editor/react';
import api from '../services/api';
import { normalizeQuestion } from '../utils/questionUtils';

const CodingPractice = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [currentQuestion, setCurrentQuestion] = useState(null);
  const [code, setCode] = useState('');
  const [language, setLanguage] = useState('javascript');
  const [difficulty, setDifficulty] = useState('medium');
  const [category, setCategory] = useState('general');
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [error, setError] = useState('');

  const languages = [
    { value: 'javascript', label: 'JavaScript' },
    { value: 'python', label: 'Python' },
    { value: 'java', label: 'Java' },
    { value: 'cpp', label: 'C++' },
    { value: 'csharp', label: 'C#' }
  ];

  const difficulties = [
    { value: 'easy', label: 'Easy', color: 'text-green-600' },
    { value: 'medium', label: 'Medium', color: 'text-yellow-600' },
    { value: 'hard', label: 'Hard', color: 'text-red-600' }
  ];

  const categories = [
    { value: 'general', label: 'General' },
    { value: 'arrays', label: 'Arrays & Strings' },
    { value: 'linkedlists', label: 'Linked Lists' },
    { value: 'trees', label: 'Trees & Graphs' },
    { value: 'dynamic', label: 'Dynamic Programming' },
    { value: 'algorithms', label: 'Algorithms' }
  ];

  useEffect(() => {
    getNewQuestion();
  }, []);

  const getNewQuestion = async () => {
    setLoading(true);
    setError('');
    setFeedback(null);
    setCode('');
    
    try {
      const response = await api.get('/questions', {
        params: {
          type: 'coding',
          difficulty,
          category: category === 'general' ? null : category,
          ai: 'true'
        }
      });
      
      const normalized = normalizeQuestion(response.data.question, 'coding');
      setCurrentQuestion(normalized);
      
      // Set default code template based on language
      setCode(getCodeTemplate(normalized, language));
    } catch (err) {
      setError('Failed to load question. Please try again.');
      console.error('Error loading question:', err);
    } finally {
      setLoading(false);
    }
  };

  const getCodeTemplate = (question, lang) => {
    const templates = {
      javascript: `// ${question?.text || 'Coding Question'}
// Difficulty: ${difficulty}
// Category: ${category}

function solution(input) {
    // Your solution here
    // Example: return input * 2;
    return input;
}

// Test cases
console.log(solution(5)); // Test with input 5`,
      python: `# ${question?.text || 'Coding Question'}
# Difficulty: ${difficulty}
# Category: ${category}

def solution(input):
    # Your solution here
    # Example: return input * 2
    return input

# Test cases
print(solution(5))  # Test with input 5`,
      java: `// ${question?.text || 'Coding Question'}
// Difficulty: ${difficulty}
// Category: ${category}

public class Solution {
    public static int solution(int input) {
        // Your solution here
        // Example: return input * 2;
        return input;
    }
    
    public static void main(String[] args) {
        // Test cases
        System.out.println(solution(5)); // Test with input 5
    }
}`,
      cpp: `// ${question?.text || 'Coding Question'}
// Difficulty: ${difficulty}
// Category: ${category}

#include <iostream>
using namespace std;

int solution(int input) {
    // Your solution here
    // Example: return input * 2;
    return input;
}

int main() {
    // Test cases
    cout << solution(5) << endl; // Test with input 5
    return 0;
}`,
      csharp: `// ${question?.text || 'Coding Question'}
// Difficulty: ${difficulty}
// Category: ${category}

using System;

class Solution {
    static int solution(int input) {
        // Your solution here
        // Example: return input * 2;
        return input;
    }
    
    static void Main(string[] args) {
        // Test cases
        Console.WriteLine(solution(5)); // Test with input 5
    }
}`
    };
    
    return templates[lang] || templates.javascript;
  };

  const handleLanguageChange = (newLanguage) => {
    setLanguage(newLanguage);
    if (currentQuestion) {
      setCode(getCodeTemplate(currentQuestion, newLanguage));
    }
  };

  const handleSubmit = async () => {
    if (!code.trim()) {
      setError('Please write some code before submitting.');
      return;
    }

    setSubmitting(true);
    setError('');
    
    try {
      const response = await api.post('/submissions', {
        questionId: currentQuestion.id,
        questionType: 'coding', // Fixed: was 'type', should be 'questionType'
        code,
        language,
        difficulty,
        category
      });
      
      setFeedback(response.data.feedback);
      
      // Save to local storage for history
      const submissions = JSON.parse(localStorage.getItem('codingSubmissions') || '[]');
      submissions.unshift({
        id: response.data.submission.id,
        question: currentQuestion.text,
        code,
        language,
        difficulty,
        category,
        feedback: response.data.feedback,
        timestamp: new Date().toISOString()
      });
      localStorage.setItem('codingSubmissions', JSON.stringify(submissions.slice(0, 50)));
      
    } catch (err) {
      console.error('Submission error:', err);
      if (err.response?.data?.message) {
        setError(err.response.data.message);
      } else {
        setError('Failed to submit solution. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleRunCode = () => {
    // Simple code execution for JavaScript (client-side only)
    if (language === 'javascript') {
      try {
        // Create a safe execution environment
        const safeEval = new Function('console', code);
        const mockConsole = {
          log: (msg) => console.log('Output:', msg),
          error: (msg) => console.error('Error:', msg)
        };
        safeEval(mockConsole);
      } catch (err) {
        setError(`Runtime error: ${err.message}`);
      }
    } else {
      setError('Code execution is only available for JavaScript in the browser. Use the submit button for AI feedback on other languages.');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading your coding question...</p>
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
                className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {difficulties.map(diff => (
                  <option key={diff.value} value={diff.value} className={diff.color}>
                    {diff.label}
                  </option>
                ))}
              </select>
              
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {categories.map(cat => (
                  <option key={cat.value} value={cat.value}>
                    {cat.label}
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

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Question Panel */}
          <div className="space-y-6">
            <div className="bg-white rounded-lg shadow-sm border p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center space-x-2">
                  <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                    difficulty === 'easy' ? 'bg-green-100 text-green-800' :
                    difficulty === 'medium' ? 'bg-yellow-100 text-yellow-800' :
                    'bg-red-100 text-red-800'
                  }`}>
                    {difficulty.toUpperCase()}
                  </span>
                  <span className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-xs font-medium">
                    {category.toUpperCase()}
                  </span>
                </div>
              </div>
              
              {/* Pretty Question Card */}
              <QuestionCard question={currentQuestion} type="coding" difficulty={difficulty} category={category} />
            </div>

            {/* Language Selection */}
            <div className="bg-white rounded-lg shadow-sm border p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Programming Language</h3>
              <div className="grid grid-cols-2 gap-3">
                {languages.map(lang => (
                  <button
                    key={lang.value}
                    onClick={() => handleLanguageChange(lang.value)}
                    className={`p-3 rounded-lg border transition-all ${
                      language === lang.value
                        ? 'border-blue-500 bg-blue-50 text-blue-700'
                        : 'border-gray-200 hover:border-gray-300 text-gray-700'
                    }`}
                  >
                    {lang.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Code Editor Panel */}
          <div className="space-y-6">
            <div className="bg-white rounded-lg shadow-sm border">
              <div className="flex items-center justify-between p-4 border-b">
                <h3 className="text-lg font-semibold text-gray-900">Code Editor</h3>
                <div className="flex items-center space-x-3">
                  <div className="text-sm text-gray-500">
                    Language: <span className="font-medium text-gray-700">{language}</span>
                  </div>
                  <button
                    onClick={handleRunCode}
                    disabled={!code.trim()}
                    className="flex items-center space-x-2 px-4 py-2 bg-green-100 text-green-700 rounded-lg hover:bg-green-200 transition-colors disabled:opacity-50 disabled:cursor-not-allowed border border-green-300"
                  >
                    <Play className="w-4 h-4" />
                    <span>Run</span>
                  </button>
                  <button
                    onClick={handleSubmit}
                    disabled={!code.trim() || submitting}
                    className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {submitting ? (
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                    ) : (
                      <Send className="w-4 h-4" />
                    )}
                    <span>{submitting ? 'Submitting...' : 'Submit'}</span>
                  </button>
                </div>
              </div>
              
              <div className="h-96">
                <Editor
                  height="100%"
                  language={language}
                  value={code}
                  onChange={setCode}
                  theme="vs-light"
                  options={{
                    minimap: { enabled: false },
                    fontSize: 16,
                    lineNumbers: 'on',
                    roundedSelection: false,
                    scrollBeyondLastLine: false,
                    automaticLayout: true,
                    wordWrap: 'on',
                    lineHeight: 24,
                    padding: { top: 16, bottom: 16 },
                    fontFamily: 'Consolas, "Courier New", monospace',
                    tabSize: 2,
                    insertSpaces: true,
                    detectIndentation: true,
                    folding: true,
                    showFoldingControls: 'always',
                    bracketPairColorization: { enabled: true },
                    guides: {
                      bracketPairs: true,
                      indentation: true
                    }
                  }}
                />
              </div>
              
              {/* Editor Status */}
              <div className="px-4 py-2 bg-gray-50 border-t text-sm text-gray-600">
                <span>Lines: {code.split('\n').length}</span>
                <span className="mx-4">Characters: {code.length}</span>
                <span>Language: {language}</span>
              </div>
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
                  
                  {feedback.technicalAnalysis && (
                    <div>
                      <h4 className="text-sm font-semibold text-gray-700 mb-2">Technical Analysis</h4>
                      <p className="text-gray-600">{feedback.technicalAnalysis}</p>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default CodingPractice; 