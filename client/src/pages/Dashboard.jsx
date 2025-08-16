import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { Code, Users, TrendingUp, Clock, CheckCircle, Play, BookOpen } from 'lucide-react';

const Dashboard = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState({
    totalPractice: 0,
    codingSessions: 0,
    hrSessions: 0,
    lastPractice: null
  });

  useEffect(() => {
    // TODO: Fetch user stats from API
    // For now, using mock data
    setStats({
      totalPractice: 12,
      codingSessions: 8,
      hrSessions: 4,
      lastPractice: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000) // 2 days ago
    });
  }, []);

  const formatDate = (date) => {
    if (!date) return 'Never';
    const now = new Date();
    const diffTime = Math.abs(now - date);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays} days ago`;
    return date.toLocaleDateString();
  };

  const practiceOptions = [
    {
      id: 'coding',
      title: 'Coding Practice',
      description: 'Practice coding questions with AI-generated problems',
      icon: Code,
      color: 'from-blue-500 to-blue-600',
      bgColor: 'bg-blue-50',
      borderColor: 'border-blue-200',
      features: ['Monaco Editor', 'AI Feedback', 'Multiple Languages', 'Progress Tracking']
    },
    {
      id: 'hr',
      title: 'HR Interview Simulator',
      description: 'Practice behavioral questions with AI-powered interviews',
      icon: Users,
      color: 'from-green-500 to-green-600',
      bgColor: 'bg-green-50',
      borderColor: 'border-green-200',
      features: ['Voice Input', 'AI Questions', 'Behavioral Focus', 'Real-time Feedback']
    }
  ];

  const quickActions = [
    {
      title: 'Resume Practice',
      description: 'Continue from where you left off',
      icon: Play,
      action: () => console.log('Resume practice'),
      disabled: stats.totalPractice === 0
    },
    {
      title: 'View History',
      description: 'Review your past practice sessions',
      icon: BookOpen,
      action: () => console.log('View history'),
      disabled: false
    }
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">
                Welcome back, {user?.name || 'User'}! 👋
              </h1>
              <p className="mt-2 text-gray-600">
                Ready to ace your next interview? Choose your practice mode below.
              </p>
            </div>
            <div className="flex items-center space-x-4">
              <div className="text-right">
                <p className="text-sm text-gray-500">Last practice</p>
                <p className="text-lg font-semibold text-gray-900">
                  {formatDate(stats.lastPractice)}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-white rounded-lg shadow-sm border p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
                  <TrendingUp className="w-5 h-5 text-blue-600" />
                </div>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-500">Total Practice Sessions</p>
                <p className="text-2xl font-bold text-gray-900">{stats.totalPractice}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-sm border p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="w-8 h-8 bg-green-100 rounded-lg flex items-center justify-center">
                  <Code className="w-5 h-5 text-green-600" />
                </div>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-500">Coding Sessions</p>
                <p className="text-2xl font-bold text-gray-900">{stats.codingSessions}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-sm border p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="w-8 h-8 bg-purple-100 rounded-lg flex items-center justify-center">
                  <Users className="w-5 h-5 text-purple-600" />
                </div>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-500">HR Sessions</p>
                <p className="text-2xl font-bold text-gray-900">{stats.hrSessions}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Practice Options */}
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">Choose Your Practice Mode</h2>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {practiceOptions.map((option) => (
              <div
                key={option.id}
                className={`${option.bgColor} ${option.borderColor} border rounded-xl p-6 hover:shadow-lg transition-all duration-200 cursor-pointer group`}
                onClick={() => {
                  if (option.id === 'coding') {
                    window.location.href = '/coding-practice';
                  } else if (option.id === 'hr') {
                    window.location.href = '/hr-practice';
                  }
                }}
              >
                <div className="flex items-start space-x-4">
                  <div className={`w-12 h-12 bg-gradient-to-r ${option.color} rounded-lg flex items-center justify-center group-hover:scale-110 transition-transform duration-200`}>
                    <option.icon className="w-6 h-6 text-white" />
                  </div>
                  <div className="flex-1">
                    <h3 className="text-xl font-bold text-gray-900 mb-2">{option.title}</h3>
                    <p className="text-gray-600 mb-4">{option.description}</p>
                    <div className="space-y-2">
                      {option.features.map((feature, index) => (
                        <div key={index} className="flex items-center space-x-2">
                          <CheckCircle className="w-4 h-4 text-green-500" />
                          <span className="text-sm text-gray-700">{feature}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
                <div className="mt-6">
                  <button className={`w-full py-3 px-4 bg-gradient-to-r ${option.color} text-white font-medium rounded-lg hover:shadow-md transition-all duration-200 transform hover:scale-105`}>
                    Start {option.title}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Quick Actions */}
        <div>
          <h2 className="text-2xl font-bold text-gray-900 mb-6">Quick Actions</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {quickActions.map((action, index) => (
              <div
                key={index}
                className={`bg-white rounded-lg shadow-sm border p-6 hover:shadow-md transition-shadow duration-200 ${
                  action.disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
                }`}
                onClick={action.disabled ? undefined : action.action}
              >
                <div className="flex items-center space-x-4">
                  <div className="w-10 h-10 bg-gray-100 rounded-lg flex items-center justify-center">
                    <action.icon className="w-5 h-5 text-gray-600" />
                  </div>
                  <div className="flex-1">
                    <h3 className="text-lg font-semibold text-gray-900">{action.title}</h3>
                    <p className="text-gray-600">{action.description}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Tips Section */}
        <div className="mt-12 bg-gradient-to-r from-indigo-50 to-purple-50 rounded-xl p-6 border border-indigo-100">
          <h3 className="text-lg font-semibold text-indigo-900 mb-3">💡 Pro Tips</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-indigo-800">
            <div className="flex items-start space-x-2">
              <div className="w-2 h-2 bg-indigo-400 rounded-full mt-2 flex-shrink-0"></div>
              <p>Practice coding questions daily to improve problem-solving skills</p>
            </div>
            <div className="flex items-start space-x-2">
              <div className="w-2 h-2 bg-indigo-400 rounded-full mt-2 flex-shrink-0"></div>
              <p>Use the HR simulator to practice common behavioral questions</p>
            </div>
            <div className="flex items-start space-x-2">
              <div className="w-2 h-2 bg-indigo-400 rounded-full mt-2 flex-shrink-0"></div>
              <p>Review your submissions to identify areas for improvement</p>
            </div>
            <div className="flex items-start space-x-2">
              <div className="w-2 h-2 bg-indigo-400 rounded-full mt-2 flex-shrink-0"></div>
              <p>Set aside dedicated time each day for interview practice</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard; 