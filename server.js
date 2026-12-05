require('dotenv').config();
const express = require('express');
const path = require('path');
const fetch = require('node-fetch');

const app = express();
app.use(express.json());

// 🌟 මෙතන තමයි වෙනස: ෆයිල්ස් හොයාගන්න තැන් දෙකක් දුන්නා
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.static(path.join(__dirname))); 

// 🌟 API Proxy Endpoint
app.post('/api/chat', async (req, res) => {
  const { model, messages, systemPrompt } = req.body;
  
  try {
    let apiReply = "";

    if (model === 'deepseek') {
      const response = await fetch('https://api.deepseek.com/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${process.env.DEEPSEEK_API_KEY}` },
        body: JSON.stringify({ model: "deepseek-chat", messages: messages, max_tokens: 400 })
      });
      const data = await response.json();
      if (data.error) throw new Error(data.error.message);
      apiReply = data.choices[0].message.content;

    } else if (model === 'gemini') {
      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${process.env.GEMINI_API_KEY}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contents: [{ parts: [{ text: messages[messages.length-1].content }] }] })
      });
      const data = await response.json();
      if (data.error) throw new Error(data.error.message);
      apiReply = data.candidates[0].content.parts[0].text;

    } else if (model === 'groq') {
      const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${process.env.GROQ_API_KEY}` },
        body: JSON.stringify({ model: "llama-3.3-70b-versatile", messages: messages })
      });
      const data = await response.json();
      if (data.error) throw new Error(data.error.message);
      apiReply = data.choices[0].message.content;

    } else if (model === 'openrouter') {
      const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json', 
          'Authorization': `Bearer ${process.env.OPENROUTER_API_KEY}`,
          'HTTP-Referer': 'https://hydrogen.ai', 
          'X-Title': 'HydroGen AI'
        },
        body: JSON.stringify({ model: "openrouter/auto:free", messages: messages })
      });
      const data = await response.json();
      if (data.error) throw new Error(data.error.message);
      apiReply = data.choices[0].message.content;

    } else if (model === 'chatgpt') {
      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${process.env.CHATGPT_API_KEY}` },
        body: JSON.stringify({ model: "gpt-3.5-turbo", messages: messages })
      });
      const data = await response.json();
      if (data.error) throw new Error(data.error.message);
      apiReply = data.choices[0].message.content;

    } else if (model === 'mistral') {
      const response = await fetch('https://api.mistral.ai/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${process.env.MISTRAL_API_KEY}` },
        body: JSON.stringify({ model: "mistral-small-latest", messages: messages })
      });
      const data = await response.json();
      if (data.error) throw new Error(data.error.message);
      apiReply = data.choices[0].message.content;
    }

    res.json({ reply: apiReply });

  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
});

// 🌟 Frontend එකට යන්න දෙනවා (404 එරර් එක නවත්තන්න)
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running on ${PORT}`));