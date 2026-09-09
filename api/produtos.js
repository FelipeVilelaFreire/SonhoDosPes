import { google } from 'googleapis';
import XLSX from 'xlsx';

const SPREADSHEET_ID = process.env.SPREADSHEET_ID;
const SHEET_NAME = process.env.SHEET_NAME || 'Sheet1';
const APP_TOKEN = process.env.APP_TOKEN;

function getGoogleAuth() {
    const raw = process.env.GOOGLE_SERVICE_ACCOUNT_KEY;
    if (!raw) throw new Error('GOOGLE_SERVICE_ACCOUNT_KEY nao configurada');
    const credentials = JSON.parse(raw);
    return new google.auth.GoogleAuth({
        credentials,
        scopes: [
            'https://www.googleapis.com/auth/spreadsheets.readonly',
            'https://www.googleapis.com/auth/drive.readonly',
        ],
    });
}

function getSheets(auth) {
    return google.sheets({ version: 'v4', auth });
}

function getDrive(auth) {
    return google.drive({ version: 'v3', auth });
}

function isOfficeFileError(error) {
    return /office file|must not be an office file|not supported for this document/i.test(error?.message || '');
}

function toCSV(rows) {
    return rows.map(row =>
        row.map(cell => {
            const s = String(cell ?? '');
            return s.includes(',') || s.includes('"') || s.includes('\n')
                ? `"${s.replace(/"/g, '""')}"`
                : s;
        }).join(',')
    ).join('\n');
}

async function readGoogleSheetRows(auth) {
    const sheets = getSheets(auth);
    const { data } = await sheets.spreadsheets.values.get({
        spreadsheetId: SPREADSHEET_ID,
        range: SHEET_NAME,
    });
    return data.values || [];
}

async function readExcelRowsFromDrive(auth) {
    const drive = getDrive(auth);
    const response = await drive.files.get(
        { fileId: SPREADSHEET_ID, alt: 'media' },
        { responseType: 'arraybuffer' }
    );
    const workbook = XLSX.read(Buffer.from(response.data), { type: 'buffer' });
    const sheetName = workbook.SheetNames.find((name) => name === SHEET_NAME);
    if (!sheetName) {
        throw new Error(`Aba "${SHEET_NAME}" nao encontrada no arquivo Excel. Abas disponiveis: ${workbook.SheetNames.join(', ')}`);
    }
    return XLSX.utils.sheet_to_json(workbook.Sheets[sheetName], {
        header: 1,
        blankrows: false,
        defval: '',
    });
}

async function readRows(auth) {
    try {
        return await readGoogleSheetRows(auth);
    } catch (error) {
        if (!isOfficeFileError(error)) throw error;
        return readExcelRowsFromDrive(auth);
    }
}

export default async function handler(req, res) {
    if (req.method !== 'GET') return res.status(405).end();

    if (APP_TOKEN && req.headers['x-app-token'] !== APP_TOKEN) {
        return res.status(401).json({ error: 'Nao autorizado' });
    }

    if (!SPREADSHEET_ID) {
        return res.status(500).json({ error: 'SPREADSHEET_ID nao configurado no ambiente' });
    }

    try {
        const auth = getGoogleAuth();
        const rows = await readRows(auth);
        if (!rows || rows.length === 0) {
            return res.status(404).json({ error: 'Planilha vazia' });
        }

        const csv = toCSV(rows);
        res.setHeader('Content-Type', 'text/csv; charset=utf-8');
        res.setHeader('Cache-Control', 'no-store');
        return res.status(200).send(csv);
    } catch (error) {
        return res.status(500).json({ error: 'Erro ao ler planilha', detail: error.message });
    }
}
