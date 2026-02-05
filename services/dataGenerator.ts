import { DataField, FieldType } from '../types';
import * as XLSX from 'xlsx';

const FIRST_NAMES = [
  'Ava', 'Mia', 'Sophia', 'Liam', 'Noah', 'Ethan', 'Amelia', 'Lucas', 'Olivia', 'Isabella',
  'James', 'Benjamin', 'Charlotte', 'Henry', 'Harper', 'Mateo', 'Evelyn', 'Daniel', 'Elijah', 'Chloe'
];
const LAST_NAMES = [
  'Johnson', 'Williams', 'Brown', 'Jones', 'Garcia', 'Miller', 'Davis', 'Rodriguez', 'Martinez', 'Hernandez',
  'Lopez', 'Gonzalez', 'Wilson', 'Anderson', 'Thomas', 'Taylor', 'Moore', 'Jackson', 'Martin', 'Lee'
];
const DOMAINS = ['example.com', 'mail.com', 'outlook.com', 'gmail.com', 'yahoo.com'];
const STREET_NAMES = ['Oak', 'Maple', 'Pine', 'Cedar', 'Elm', 'Sunset', 'Park', 'Hill', 'Lake', 'Ridge'];
const STREET_TYPES = ['St', 'Ave', 'Blvd', 'Rd', 'Ln', 'Way', 'Dr'];
const CITIES = ['New York', 'Los Angeles', 'Chicago', 'Austin', 'Seattle', 'Denver', 'Miami', 'Boston', 'Phoenix', 'Atlanta'];
const STATES = ['CA', 'NY', 'TX', 'FL', 'IL', 'WA', 'CO', 'MA', 'AZ', 'GA'];
const COUNTRIES = ['United States', 'Canada', 'United Kingdom', 'Germany', 'Australia'];
const COMPANIES = ['NovaTech', 'Brightline', 'CloudForge', 'Pioneer Labs', 'SummitWorks', 'Vertex AI', 'BlueSky Co', 'AnchorPoint', 'Pulse Analytics', 'Evergreen'];
const JOB_TITLES = ['Product Manager', 'Data Analyst', 'Software Engineer', 'UX Designer', 'Marketing Lead', 'Sales Associate', 'Operations Manager', 'Customer Success', 'HR Specialist', 'Finance Analyst'];
const CATEGORIES = ['Alpha', 'Beta', 'Gamma', 'Delta', 'Omega'];

const randomFrom = <T,>(items: T[]): T => items[Math.floor(Math.random() * items.length)];
const randomInt = (min: number, max: number): number => Math.floor(Math.random() * (max - min + 1)) + min;

const pad = (value: number) => value.toString().padStart(2, '0');

const formatDate = (date: Date) => {
  const year = date.getFullYear();
  const month = pad(date.getMonth() + 1);
  const day = pad(date.getDate());
  return `${year}-${month}-${day}`;
};

const createUuid = () => {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (char) => {
    const rand = Math.random() * 16 | 0;
    const value = char === 'x' ? rand : (rand & 0x3) | 0x8;
    return value.toString(16);
  });
};

const buildEmail = (firstName: string, lastName: string) => {
  const handle = `${firstName}.${lastName}`.toLowerCase();
  return `${handle}@${randomFrom(DOMAINS)}`;
};

const buildPhone = () => {
  const area = randomInt(200, 999);
  const prefix = randomInt(200, 999);
  const line = randomInt(1000, 9999);
  return `(${area}) ${prefix}-${line}`;
};

const buildAddress = () => {
  const number = randomInt(100, 9999);
  const street = randomFrom(STREET_NAMES);
  const type = randomFrom(STREET_TYPES);
  return `${number} ${street} ${type}`;
};

const buildNumber = () => randomInt(1, 10000);

const buildBoolean = () => (Math.random() > 0.5 ? 'TRUE' : 'FALSE');

const buildDate = () => {
  const now = new Date();
  const past = new Date();
  past.setDate(now.getDate() - randomInt(0, 365 * 5));
  return formatDate(past);
};

const generateValue = (field: DataField) => {
  const firstName = randomFrom(FIRST_NAMES);
  const lastName = randomFrom(LAST_NAMES);

  switch (field.type) {
    case FieldType.UUID:
      return createUuid();
    case FieldType.NAME:
      return `${firstName} ${lastName}`;
    case FieldType.FIRST_NAME:
      return firstName;
    case FieldType.LAST_NAME:
      return lastName;
    case FieldType.EMAIL:
      return buildEmail(firstName, lastName);
    case FieldType.PHONE:
      return buildPhone();
    case FieldType.ADDRESS:
      return buildAddress();
    case FieldType.CITY:
      return randomFrom(CITIES);
    case FieldType.STATE:
      return randomFrom(STATES);
    case FieldType.ZIP:
      return randomInt(10000, 99999).toString();
    case FieldType.COUNTRY:
      return randomFrom(COUNTRIES);
    case FieldType.COMPANY:
      return randomFrom(COMPANIES);
    case FieldType.JOB_TITLE:
      return randomFrom(JOB_TITLES);
    case FieldType.DATE:
      return buildDate();
    case FieldType.NUMBER:
      return buildNumber().toString();
    case FieldType.BOOLEAN:
      return buildBoolean();
    case FieldType.CATEGORY:
    default:
      return randomFrom(CATEGORIES);
  }
};

const escapeCsv = (value: string) => {
  const needsQuotes = /[",\n]/.test(value);
  const escaped = value.replace(/"/g, '""');
  return needsQuotes ? `"${escaped}"` : escaped;
};

export const bulkGenerate = async (
  fields: DataField[],
  rowCount: number,
  onProgress: (current: number) => void,
  format: 'csv' | 'xlsx' = 'csv'
) => {
  const header = fields.map((field) => field.name);
  if (format === 'xlsx') {
    const sheetData: (string | number)[][] = [header];
    for (let i = 0; i < rowCount; i += 1) {
      const row = fields.map((field) => generateValue(field));
      sheetData.push(row);
      if (i % 1000 === 0) {
        onProgress(i + 1);
        await new Promise((resolve) => setTimeout(resolve, 0));
      }
    }
    onProgress(rowCount);
    const worksheet = XLSX.utils.aoa_to_sheet(sheetData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Data');
    const arrayBuffer = XLSX.write(workbook, { type: 'array', bookType: 'xlsx' });
    return new Blob([arrayBuffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  }

  const lines: string[] = [header.map(escapeCsv).join(',')];
  for (let i = 0; i < rowCount; i += 1) {
    const row = fields.map((field) => escapeCsv(generateValue(field)));
    lines.push(row.join(','));
    if (i % 1000 === 0) {
      onProgress(i + 1);
      await new Promise((resolve) => setTimeout(resolve, 0));
    }
  }
  onProgress(rowCount);
  return new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
};
