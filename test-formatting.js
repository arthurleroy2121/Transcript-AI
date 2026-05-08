// Script de diagnostic pour tester le service de formatage
// Lancer avec : node test-formatting.js

require('dotenv').config({ path: './. env' });
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const GROQ_CHAT_URL = 'https://api.groq.com/openai/v1/chat/completions';
const GROQ_MODELS_URL = 'https://api.groq.com/openai/v1/models';

async function main() {
  const apiKey = process.env.GROQ_API_KEY;

  if (!apiKey) {
    console.error('❌ GROQ_API_KEY introuvable dans .env');
    process.exit(1);
  }

  console.log(`✅ Clé API trouvée : ${apiKey.slice(0, 8)}...`);

  // 1. Lister les modèles disponibles
  console.log('\n--- Modèles Groq disponibles ---');
  try {
    const res = await fetch(GROQ_MODELS_URL, {
      headers: { 'Authorization': `Bearer ${apiKey}` }
    });
    const data = await res.json();
    if (data.data) {
      const chatModels = data.data.filter(m => !m.id.includes('whisper'));
      chatModels.forEach(m => console.log(' -', m.id));
    } else {
      console.log('Réponse:', JSON.stringify(data, null, 2));
    }
  } catch (err) {
    console.error('Erreur liste modèles:', err.message);
  }

  // 2. Tester le formatage
  console.log('\n--- Test de formatage ---');
  const testText = 'Bonjour virgule ça va point';
  const model = process.env.FORMATTING_MODEL || 'llama-3.3-70b-versatile';
  console.log(`Texte brut : "${testText}"`);
  console.log(`Modèle     : ${model}`);

  try {
    const res = await fetch(GROQ_CHAT_URL, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: 'system', content: 'Tu es un formateur de texte dicté. Remplace les mots de ponctuation par les symboles correspondants (virgule → , point → .). Retourne UNIQUEMENT le texte formaté.' },
          { role: 'user', content: testText },
        ],
        temperature: 0,
        max_tokens: 100,
      }),
    });

    const body = await res.text();
    console.log(`\nHTTP ${res.status}`);
    if (res.ok) {
      const data = JSON.parse(body);
      const result = data.choices?.[0]?.message?.content;
      console.log(`✅ Résultat : "${result}"`);
    } else {
      console.log(`❌ Erreur API : ${body}`);
    }
  } catch (err) {
    console.error('❌ Exception:', err.message);
  }
}

main();
