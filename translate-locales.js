import fs from 'fs';
import xlsx from 'xlsx';
import translate from 'translate';

// --- CONFIGURATION ---
translate.engine = 'google'; 

const EXCEL_FILE = 'MCoCo_db_12012026.xlsx';
const OUTPUT_JSON = 'organizations.json';
const OUTPUT_EXCEL = 'clean_organizations_translated.xlsx';
const START_ID = 101;
const SOURCE_LANG = 'en';
// [ Spanish, Portuguese, Simplified Chinese, Haitian Creole ]
const TARGET_LANGS = ['es', 'pt', 'zh', 'ht'];
// ---------------------

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Normalizes phone numbers into a clean format.
 */
function cleanPhoneNumber(phoneStr) {
  if (!phoneStr) return null;
  
  const parts = phoneStr.split(/,|\/|&|\band\b/i).map(p => p.trim()).filter(Boolean);
  
  const cleanedParts = parts.map(part => {
    const digits = part.replace(/\D/g, '');
    if (digits.length === 10) {
      return `${digits.slice(0, 3)}-${digits.slice(3, 6)}-${digits.slice(6)}`;
    }
    if (digits.length === 11 && digits.startsWith('1')) {
      return `${digits.slice(1, 4)}-${digits.slice(4, 7)}-${digits.slice(7)}`;
    }
    return part;
  });

  return cleanedParts.length > 1 ? cleanedParts : (cleanedParts[0] || null);
}

/**
 * Splits strings containing commas, slashes, or 'and' into an array of items.
 */
function parseMultiValue(value) {
  if (!value) return [];
  
  const stringVal = String(value).trim();
  const splitItems = stringVal
    .split(/,|\/|&|\band\b/i)
    .map(item => item.trim())
    .filter(Boolean);

  return splitItems;
}

/**
 * Parses POC strings, handling "Name: Title" pairs separated by commas.
 */
function parsePocField(value) {
  if (!value) return [];
  
  const stringVal = String(value).trim();
  const parts = stringVal.split(',').map(p => p.trim()).filter(Boolean);
  
  const pocs = parts.map(part => {
    if (part.includes(':')) {
      const [name, title] = part.split(':').map(s => s.trim());
      return { name, title: title || null };
    }
    return part; 
  });

  return pocs;
}

async function run() {
  if (!fs.existsSync(EXCEL_FILE)) {
    console.error(`❌ Excel file not found at: ${EXCEL_FILE}`);
    process.exit(1);
  }

  console.log(`Reading Excel file: ${EXCEL_FILE}...`);
  const workbook = xlsx.readFile(EXCEL_FILE, { cellDates: true });
  const sheetName = workbook.SheetNames[0];
  const sheet = workbook.Sheets[sheetName];

  const rawRows = xlsx.utils.sheet_to_json(sheet);
  const formattedRecords = [];

  console.log(`Found ${rawRows.length} records. Starting processing & translation (ES, PT, ZH, HT)...\n`);

  for (let i = 0; i < rawRows.length; i++) {
    const row = rawRows[i];
    const orgName = row['Organization Name'];

    if (!orgName) continue;

    const descEn = (row['What They Do'] || '').trim();
    console.log(`[${String(formattedRecords.length + 1).padStart(2, '0')}/${rawRows.length}] Processing: ${orgName}`);

    // Process fields
    const emails = parseMultiValue(row['Email']);
    const pocs = parsePocField(row['Best Contact Person']);
    const categories = parseMultiValue(row['Category']);
    const phones = cleanPhoneNumber(row['Phone Number']);

    // Build base record
    const record = {
      id: START_ID + formattedRecords.length,
      name: orgName.trim(),
      poc: pocs.length > 1 ? pocs : (pocs[0] || null),
      email: emails.length > 1 ? emails : (emails[0] || null),
      phone: phones,
      website: (row['Website'] || '').trim() || null,
      location: (row['Meeting Place'] || '').trim() || null,
      meeting_time: (row['Meeting Time'] || '').trim() || null,
      category: categories.length > 1 ? categories : (categories[0] || null),
      desc_en: descEn,
    };

    // Translate description into target languages sequentially
    for (const lang of TARGET_LANGS) {
      if (!descEn) {
        record[`desc_${lang}`] = '';
        continue;
      }

      let translatedText = descEn;
      let success = false;
      let retries = 3;

      while (retries > 0 && !success) {
        try {
          await sleep(400);
          translatedText = await translate(descEn, { from: SOURCE_LANG, to: lang });
          success = true;
        } catch (err) {
          retries--;
          console.warn(`  ⚠️ Rate limit hit for [${lang}]. Retrying in 3s... (${retries} left)`);
          await sleep(3000);
        }
      }

      record[`desc_${lang}`] = translatedText;
    }

    // Format last updated date
    const rawDate = row['Last Upated'];
    let formattedDate = null;
    if (rawDate instanceof Date && !isNaN(rawDate)) {
      formattedDate = rawDate.toISOString().split('T')[0];
    } else if (rawDate) {
      formattedDate = String(rawDate).trim();
    }

    record['last_updated'] = formattedDate;
    formattedRecords.push(record);
  }

  // 1. Write JSON file
  fs.writeFileSync(OUTPUT_JSON, JSON.stringify(formattedRecords, null, 4), 'utf8');
  console.log(`\n✅ Saved JSON output to ${OUTPUT_JSON}`);

  // 2. Prepare data for Excel export
  const excelExportRows = formattedRecords.map(r => {
    let formattedPoc = '';
    if (Array.isArray(r.poc)) {
      formattedPoc = r.poc.map(p => typeof p === 'object' ? `${p.name}: ${p.title}` : p).join(', ');
    } else if (typeof r.poc === 'object' && r.poc !== null) {
      formattedPoc = `${r.poc.name}: ${r.poc.title}`;
    } else {
      formattedPoc = r.poc || '';
    }

    return {
      'ID': r.id,
      'Organization Name': r.name,
      'Best Contact Person': formattedPoc,
      'Email': Array.isArray(r.email) ? r.email.join(', ') : (r.email || ''),
      'Phone Number': Array.isArray(r.phone) ? r.phone.join(', ') : (r.phone || ''),
      'Website': r.website || '',
      'Location': r.location || '',
      'Meeting Time': r.meeting_time || '',
      'Category': Array.isArray(r.category) ? r.category.join(', ') : (r.category || ''),
      'What They Do (EN)': r.desc_en || '',
      'What They Do (ES)': r.desc_es || '',
      'What They Do (PT)': r.desc_pt || '',
      'What They Do (ZH)': r.desc_zh || '',
      'What They Do (HT)': r.desc_ht || '',
      'Last Updated': r.last_updated || ''
    };
  });

  const newSheet = xlsx.utils.json_to_sheet(excelExportRows);
  const newWorkbook = xlsx.utils.book_new();
  xlsx.utils.book_append_sheet(newWorkbook, newSheet, 'Cleaned Organizations');
  xlsx.writeFile(newWorkbook, OUTPUT_EXCEL);

  console.log(`✅ Saved clean Excel output to ${OUTPUT_EXCEL}`);
}

run();