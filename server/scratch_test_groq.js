import dotenv from 'dotenv';
dotenv.config();

async function testGroq() {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    console.error('No GROQ_API_KEY found');
    process.exit(1);
  }
  
  console.log('Testing Groq connection...');
  try {
    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: 'llama-3.3-70b-versatile',
        messages: [
          { role: 'user', content: 'Say hello and confirm you are online!' }
        ]
      })
    });
    
    const data = await response.json();
    console.log('Groq Response status:', response.status);
    console.log('Groq Response body:', JSON.stringify(data, null, 2));
    process.exit(0);
  } catch (err) {
    console.error('Groq test failed:', err);
    process.exit(1);
  }
}

testGroq();
