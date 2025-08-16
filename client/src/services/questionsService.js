import api from './api.js';

export const questionsService = {
  // Get coding questions
  async getCodingQuestions(difficulty = 'medium', language = 'javascript', limit = 10) {
    const response = await api.get('/questions/coding', {
      params: { difficulty, language, limit }
    });
    return response.data;
  },

  // Get HR/behavioral questions
  async getHRQuestions(category = 'general', limit = 10) {
    const response = await api.get('/questions/hr', {
      params: { category, limit }
    });
    return response.data;
  },

  // Get a specific question by ID
  async getQuestionById(questionId) {
    const response = await api.get(`/questions/${questionId}`);
    return response.data;
  },

  // Get random question
  async getRandomQuestion(type = 'coding') {
    const response = await api.get('/questions/random', {
      params: { type }
    });
    return response.data;
  },

  // Get question categories
  async getCategories(type = 'coding') {
    const response = await api.get('/questions/categories', {
      params: { type }
    });
    return response.data;
  },

  // Get question difficulties
  async getDifficulties() {
    const response = await api.get('/questions/difficulties');
    return response.data;
  },

  // Get programming languages
  async getLanguages() {
    const response = await api.get('/questions/languages');
    return response.data;
  },

  // Search questions
  async searchQuestions(query, type = 'all', filters = {}) {
    const response = await api.get('/questions/search', {
      params: { q: query, type, ...filters }
    });
    return response.data;
  }
}; 