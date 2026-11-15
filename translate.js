import fs from 'fs';
import path from 'path';
import translate from 'translate';

// Configure the translate package
translate.engine = 'google';

// Update these paths to match where your 'en' and 'ht' folders live
const EN_DIR = path.resolve('./public/locales/en');
const HT_DIR = path.resolve('./public/locales/ht');

// Small pause between requests to keep rate limits happy
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Translates a single string using the `translate` package while protecting
 * i18next {{variable}} placeholders so variable names stay intact.
 */
async function translateStringSafely(text) {
  if (!text || typeof text !== 'string' || text.trim() === '') return text;

  const placeholders = [];
  // Mask {{variable}} tokens before translating
  const maskedText = text.replace(/\{\{(.*?)\}\}/g, (match) => {
    const token = `__VAR_${placeholders.length}__`;
    placeholders.push(match);
    return token;
  });

  try {
    await delay(100);
    let translated = await translate(maskedText, { from: 'en', to: 'ht' });

    // Restore original {{variable}} placeholders
    placeholders.forEach((original, idx) => {
      const tokenRegex = new RegExp(`__\\s*VAR_${idx}\\s*__`, 'gi');
      translated = translated.replace(tokenRegex, original);
    });

    return translated;
  } catch (err) {
    console.error(`⚠️ Failed to translate "${text}":`, err.message);
    return text; // Fallback to English string if an error occurs
  }
}

/**
 * Recursively traverses nested JSON objects and arrays,
 * preserving all keys and translating only string values.
 */
async function translateObject(node) {
  if (typeof node === 'string') {
    return await translateStringSafely(node);
  }

  if (Array.isArray(node)) {
    const result = [];
    for (const item of node) {
      result.push(await translateObject(item));
    }
    return result;
  }

  if (typeof node === 'object' && node !== null) {
    const result = {};
    for (const [key, value] of Object.entries(node)) {
      result[key] = await translateObject(value);
    }
    return result;
  }

  return node;
}

async function run() {
  if (!fs.existsSync(EN_DIR)) {
    console.error(`❌ Source directory not found: ${EN_DIR}`);
    process.exit(1);
  }

  if (!fs.existsSync(HT_DIR)) {
    fs.mkdirSync(HT_DIR, { recursive: true });
  }

  const files = fs.readdirSync(EN_DIR).filter((file) => file.endsWith('.json'));
  console.log(`Found ${files.length} JSON files to translate...\n`);

  for (const file of files) {
    const srcPath = path.join(EN_DIR, file);
    const destPath = path.join(HT_DIR, file);

    console.log(`🔄 Translating ${file}...`);
    const rawData = fs.readFileSync(srcPath, 'utf-8');
    const jsonData = JSON.parse(rawData);

    const translatedData = await translateObject(jsonData);

    fs.writeFileSync(destPath, JSON.stringify(translatedData, null, 2), 'utf-8');
    console.log(`✅ Saved ${destPath}\n`);
  }

  console.log('All Haitian Creole UI files generated!');
}

run();