import { DataField, FieldType } from '../types';

const createField = (name: string, type: FieldType): DataField => ({
  id: crypto.randomUUID(),
  name,
  type,
});

const PEOPLE_TEMPLATE: DataField[] = [
  createField('Customer ID', FieldType.UUID),
  createField('First Name', FieldType.FIRST_NAME),
  createField('Last Name', FieldType.LAST_NAME),
  createField('Email', FieldType.EMAIL),
  createField('Phone', FieldType.PHONE),
  createField('Job Title', FieldType.JOB_TITLE),
  createField('Company', FieldType.COMPANY),
  createField('Address', FieldType.ADDRESS),
  createField('City', FieldType.CITY),
  createField('State', FieldType.STATE),
  createField('Zip Code', FieldType.ZIP),
  createField('Country', FieldType.COUNTRY),
  createField('Created At', FieldType.DATE),
];

const DEFAULT_TEMPLATE: DataField[] = [
  createField('ID', FieldType.UUID),
  createField('Full Name', FieldType.NAME),
  createField('Email', FieldType.EMAIL),
  createField('Created At', FieldType.DATE),
];

export const suggestSchema = async (prompt: string): Promise<DataField[]> => {
  const normalized = prompt.toLowerCase();
  if (/(customer|people|person|employee|contact|lead)/.test(normalized)) {
    return PEOPLE_TEMPLATE.map((field) => ({ ...field, id: crypto.randomUUID() }));
  }

  return DEFAULT_TEMPLATE.map((field) => ({ ...field, id: crypto.randomUUID() }));
};
