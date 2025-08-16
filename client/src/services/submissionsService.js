import api from './api.js';

export const submissionsService = {
  // Submit a coding solution
  async submitCodingSolution(questionId, solution, language, executionTime) {
    const response = await api.post('/submissions/coding', {
      questionId,
      solution,
      language,
      executionTime
    });
    return response.data;
  },

  // Submit an HR interview response
  async submitHRResponse(questionId, response, audioUrl = null) {
    const responseData = await api.post('/submissions/hr', {
      questionId,
      response,
      audioUrl
    });
    return responseData.data;
  },

  // Get user's submission history
  async getSubmissions(userId, type = 'all', limit = 20, page = 1) {
    const response = await api.get(`/submissions/user/${userId}`, {
      params: { type, limit, page }
    });
    return response.data;
  },

  // Get a specific submission
  async getSubmission(submissionId) {
    const response = await api.get(`/submissions/${submissionId}`);
    return response.data;
  },

  // Get submission statistics
  async getSubmissionStats(userId) {
    const response = await api.get(`/submissions/stats/${userId}`);
    return response.data;
  },

  // Update a submission (e.g., add notes)
  async updateSubmission(submissionId, updates) {
    const response = await api.put(`/submissions/${submissionId}`, updates);
    return response.data;
  },

  // Delete a submission
  async deleteSubmission(submissionId) {
    const response = await api.delete(`/submissions/${submissionId}`);
    return response.data;
  },

  // Get AI feedback for a submission
  async getAIFeedback(submissionId) {
    const response = await api.get(`/submissions/${submissionId}/feedback`);
    return response.data;
  },

  // Get submission analytics
  async getAnalytics(userId, timeframe = '30d') {
    const response = await api.get(`/submissions/analytics/${userId}`, {
      params: { timeframe }
    });
    return response.data;
  },

  // Export submissions
  async exportSubmissions(userId, format = 'json', dateRange = null) {
    const response = await api.get(`/submissions/export/${userId}`, {
      params: { format, dateRange }
    });
    return response.data;
  }
}; 