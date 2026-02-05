export enum FieldType {
  UUID = 'UUID',
  NAME = 'Full Name',
  FIRST_NAME = 'First Name',
  LAST_NAME = 'Last Name',
  EMAIL = 'Email',
  PHONE = 'Phone',
  ADDRESS = 'Address',
  CITY = 'City',
  STATE = 'State',
  ZIP = 'Zip Code',
  COUNTRY = 'Country',
  COMPANY = 'Company',
  JOB_TITLE = 'Job Title',
  DATE = 'Date',
  NUMBER = 'Number',
  BOOLEAN = 'Boolean',
  CATEGORY = 'Category'
}

export type DataField = {
  id: string;
  name: string;
  type: FieldType;
};

export type GenerationProgress = {
  current: number;
  total: number;
  status: 'idle' | 'generating' | 'downloading' | 'completed' | 'error';
  errorMessage?: string;
};
