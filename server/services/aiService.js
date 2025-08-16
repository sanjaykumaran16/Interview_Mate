import fetch from 'node-fetch';

/**
 * Generate an interview question using Groq API
 * @param {string} type - 'coding' or 'hr'
 * @param {string} difficulty - 'easy', 'medium', or 'hard'
 * @param {string} category - Optional category for coding questions
 * @returns {Promise<Object>} Generated question object
 */
export async function generateQuestion(type, difficulty = 'medium', category = null) {
  try {
    let prompt;
    
    if (type === 'coding') {
      prompt = `Generate a ${difficulty} level coding interview question${category ? ` in ${category}` : ''}. 
      
      The response should be in this exact JSON format:
      {
        "text": "The actual question text here",
        "type": "coding",
        "difficulty": "${difficulty}",
        "category": "${category || 'general'}",
        "constraints": ["constraint 1", "constraint 2"],
        "examples": [
          {
            "input": "example input",
            "output": "expected output",
            "explanation": "brief explanation"
          }
        ],
        "tags": ["tag1", "tag2"]
      }
      
      Make it realistic and challenging for ${difficulty} level. Include clear constraints and helpful examples.`;
      
    } else if (type === 'hr') {
      prompt = `Generate a ${difficulty} level behavioral/HR interview question.
      
      The response should be in this exact JSON format:
      {
        "text": "The actual question text here",
        "type": "hr",
        "difficulty": "${difficulty}",
        "context": "Brief context or scenario for the question",
        "followUpQuestions": ["follow-up question 1", "follow-up question 2"],
        "tags": ["behavioral", "leadership", "teamwork"]
      }
      
      Make it a common behavioral question that interviewers actually ask. Include relevant follow-up questions.`;
    } else {
      throw new Error('Invalid question type. Must be "coding" or "hr"');
    }

    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${process.env.GROQ_API_KEY}`
      },
      body: JSON.stringify({
        model: "llama3-8b-8192",
        messages: [{ role: "user", content: prompt }],
        temperature: 0.7,
        max_tokens: 1000
      })
    });

    if (!response.ok) {
      throw new Error(`Groq API error: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    const content = data.choices[0].message.content;
    
    // Try to parse JSON response
    try {
      const parsedQuestion = JSON.parse(content);
      
      // Validate required fields
      if (!parsedQuestion.text || !parsedQuestion.type) {
        throw new Error('Invalid question format from AI');
      }
      
      return parsedQuestion;
    } catch (parseError) {
      // If JSON parsing fails, create a structured question from the text
      console.warn('Failed to parse AI response as JSON, creating structured question');
      return {
        text: content,
        type: type,
        difficulty: difficulty,
        category: category || 'general',
        constraints: type === 'coding' ? ['Complete the implementation', 'Handle edge cases'] : [],
        examples: type === 'coding' ? [] : [],
        tags: [type, difficulty]
      };
    }
    
  } catch (error) {
    console.error('Error generating question:', error);
    throw new Error(`Failed to generate ${type} question: ${error.message}`);
  }
}

/**
 * Generate AI feedback for a coding submission
 * @param {string} question - The original question text
 * @param {string} code - User's submitted code
 * @param {string} language - Programming language
 * @returns {Promise<Object>} Feedback object
 */
export async function generateCodingFeedback(question, code, language = 'javascript') {
  try {
    const prompt = `You are an expert coding interviewer. Review this code submission and provide constructive feedback.

Question: ${question}

Code (${language}):
\`\`\`${language}
${code}
\`\`\`

Provide feedback in this exact JSON format:
{
  "score": 85,
  "comments": "Overall good solution with room for improvement",
  "strengths": ["Good logic", "Clean structure"],
  "improvements": ["Add error handling", "Consider edge cases"],
  "technicalAnalysis": "Brief technical assessment"
}

Score should be 0-100. Be constructive and specific.`;

    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${process.env.GROQ_API_KEY}`
      },
      body: JSON.stringify({
        model: "llama3-8b-8192",
        messages: [{ role: "user", content: prompt }],
        temperature: 0.5,
        max_tokens: 800
      })
    });

    if (!response.ok) {
      throw new Error(`Groq API error: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    const content = data.choices[0].message.content;
    
    try {
      const feedback = JSON.parse(content);
      
      // Validate feedback structure
      if (typeof feedback.score !== 'number' || !feedback.comments) {
        throw new Error('Invalid feedback format from AI');
      }
      
      return {
        score: Math.max(0, Math.min(100, feedback.score)),
        comments: feedback.comments,
        strengths: feedback.strengths || [],
        improvements: feedback.improvements || [],
        technicalAnalysis: feedback.technicalAnalysis || ''
      };
    } catch (parseError) {
      // Fallback feedback if JSON parsing fails
      return {
        score: 70,
        comments: content || 'Code review completed. Consider adding comments and error handling.',
        strengths: ['Code submitted successfully'],
        improvements: ['Add documentation', 'Include test cases'],
        technicalAnalysis: 'Basic implementation provided'
      };
    }
    
  } catch (error) {
    console.error('Error generating coding feedback:', error);
    return {
      score: 60,
      comments: 'Unable to generate AI feedback at this time. Please review your code for clarity and completeness.',
      strengths: ['Code submitted successfully'],
      improvements: ['Add comments', 'Test edge cases'],
      technicalAnalysis: 'Manual review recommended'
    };
  }
}

/**
 * Generate AI feedback for an HR submission
 * @param {string} question - The original HR question
 * @param {string} answer - User's submitted answer
 * @returns {Promise<Object>} Feedback object
 */
export async function generateHRFeedback(question, answer) {
  try {
    const prompt = `You are an expert HR interviewer. Review this behavioral interview answer and provide constructive feedback.

Question: ${question}

Answer: ${answer}

Provide feedback in this exact JSON format:
{
  "score": 80,
  "comments": "Good answer with specific examples",
  "strengths": ["Used STAR method", "Provided concrete examples"],
  "improvements": ["Could be more concise", "Add quantifiable results"],
  "behavioralAnalysis": "Brief assessment of behavioral response"
}

Score should be 0-100. Focus on STAR method, specificity, and authenticity.`;

    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${process.env.GROQ_API_KEY}`
      },
      body: JSON.stringify({
        model: "llama3-8b-8192",
        messages: [{ role: "user", content: prompt }],
        temperature: 0.5,
        max_tokens: 800
      })
    });

    if (!response.ok) {
      throw new Error(`Groq API error: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    const content = data.choices[0].message.content;
    
    try {
      const feedback = JSON.parse(content);
      
      if (typeof feedback.score !== 'number' || !feedback.comments) {
        throw new Error('Invalid feedback format from AI');
      }
      
      return {
        score: Math.max(0, Math.min(100, feedback.score)),
        comments: feedback.comments,
        strengths: feedback.strengths || [],
        improvements: feedback.improvements || [],
        behavioralAnalysis: feedback.behavioralAnalysis || ''
      };
    } catch (parseError) {
      return {
        score: 70,
        comments: content || 'Answer provided. Consider using the STAR method with specific examples.',
        strengths: ['Answered the question'],
        improvements: ['Use STAR method', 'Add specific examples'],
        behavioralAnalysis: 'Basic response provided'
      };
    }
    
  } catch (error) {
    console.error('Error generating HR feedback:', error);
    return {
      score: 60,
      comments: 'Unable to generate AI feedback at this time. Focus on using the STAR method and providing specific examples.',
      strengths: ['Answered the question'],
      improvements: ['Use STAR method', 'Be more specific'],
      behavioralAnalysis: 'Manual review recommended'
    };
  }
}

/**
 * Generate follow-up questions for HR interviews
 * @param {string} context - Previous question and answer context
 * @returns {Promise<Array>} Array of follow-up questions
 */
export async function generateFollowUpQuestions(context) {
  try {
    const prompt = `Based on this interview context, generate 2-3 relevant follow-up questions:

Context: ${context}

Provide only the questions, one per line, no numbering or formatting.`;

    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${process.env.GROQ_API_KEY}`
      },
      body: JSON.stringify({
        model: "llama3-8b-8192",
        messages: [{ role: "user", content: prompt }],
        temperature: 0.7,
        max_tokens: 300
      })
    });

    if (!response.ok) {
      throw new Error(`Groq API error: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    const content = data.choices[0].message.content;
    
    // Split content into lines and clean up
    const questions = content
      .split('\n')
      .map(q => q.trim())
      .filter(q => q.length > 0 && !q.match(/^\d+\./))
      .slice(0, 3);
    
    return questions.length > 0 ? questions : [
      'Can you provide a specific example of that?',
      'What was the outcome of that situation?',
      'How would you handle it differently now?'
    ];
    
  } catch (error) {
    console.error('Error generating follow-up questions:', error);
    return [
      'Can you provide a specific example of that?',
      'What was the outcome of that situation?',
      'How would you handle it differently now?'
    ];
  }
} 