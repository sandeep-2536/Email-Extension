require('dotenv').config();
const express = require('express');
const cors = require('cors');
const fetch = (...args) => import('node-fetch').then(({default: fetch}) => fetch(...args));

const app = express();
app.use(cors());
app.use(express.json());

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
// Using the modern generateContent endpoint as per the curl example
const GEMINI_API_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-lite:generateContent';

if (!GEMINI_API_KEY) {
  console.error('GEMINI_API_KEY is not set. Please create a .env file.');
  process.exit(1);
}

app.post('/summarize', async (req, res) => {
  try {
    const { emailText } = req.body;
    if (!emailText) return res.status(400).json({ error: 'emailText is required in the request body.' });

    const combinedPrompt = 
      `You are an expert email summarization assistant. Your task is to provide a brief, actionable summary of the provided email.

      1. The summary must be a maximum of 3 concise bullet points.
      2. The final bullet point must explicitly state the main **Action Item** or **Next Step** required by the recipient, or state 'No action required' if none is clear.
      3.what is the probablity that the email must be spam or marketing 
      Summarize the following email:
      ---
      ${emailText}`;


    // --- CORRECTED PAYLOAD (Simplified for compatibility) ---
    const postData = JSON.stringify({
      
     
      generationConfig: {
        maxOutputTokens: 256,
        temperature: 0.1
      },
      
      // contents now sends the single, combined prompt
      contents: [
        {
          role: 'user',
          parts: [
            {
              text: combinedPrompt // Use the single combined prompt
            }
          ]
        }
      ]
    });

    // API Key passed as inline query parameter
    const url = new URL(GEMINI_API_URL);
    url.searchParams.append('key', GEMINI_API_KEY);

    const response = await fetch(url.toString(), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: postData,
    });

    const data = await response.json();

    if (!response.ok) {
      console.error('Gemini API error:', data);
      return res.status(response.status).json({ 
        error: data.error?.message || 'Unknown API error',
        details: data.error?.details
      });
    }

    // Extract summary
    const summary = data.candidates?.[0]?.content?.parts?.[0]?.text || 'No summary generated';
    res.json({ summary });

  } catch (error) {
    console.error('Error summarizing email:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
});

const PORT = process.env.PORT || 8080;
app.listen(PORT, () => {
  console.log(`Backend listening on port ${PORT}`);
});