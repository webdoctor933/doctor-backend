import { GoogleSpreadsheet } from 'google-spreadsheet';
import { JWT } from 'google-auth-library';
import type { Appointment } from './types';

function getServiceAccountAuth() {
    const CLIENT_EMAIL = process.env.GOOGLE_CLIENT_EMAIL;
    const PRIVATE_KEY = process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, '\n');
    
    if (!CLIENT_EMAIL || !PRIVATE_KEY) {
      return { error: 'Google Sheets client email or private key are not set in environment variables.' };
    }

    return { 
        auth: new JWT({
            email: CLIENT_EMAIL,
            key: PRIVATE_KEY,
            scopes: ['https://www.googleapis.com/auth/spreadsheets'],
        })
    };
}


async function getSheet() {
  const SHEET_ID = process.env.GOOGLE_SHEET_ID;
  if (!SHEET_ID) {
    throw new Error('Google Sheets ID is not set in environment variables.');
  }

  const authResult = getServiceAccountAuth();
  if ('error' in authResult) {
    throw new Error(authResult.error);
  }

  const doc = new GoogleSpreadsheet(SHEET_ID, authResult.auth);
  await doc.loadInfo();
  let sheet = doc.sheetsByIndex[0];
  if (!sheet) {
    sheet = await doc.addSheet({ title: 'Appointments' });
  }

  const headers = [
    'appointment_id',
    'created_at',
    'name',
    'phone',
    'email',
    'preferred_date',
    'appointment_type',
    'notes',
    'diagnosed',
  ];
  
  const currentHeaders = sheet.headerValues || [];
  if (JSON.stringify(currentHeaders) !== JSON.stringify(headers)) {
      await sheet.setHeaderRow(headers);
  }


  return sheet;
}

export async function getAppointments(): Promise<Appointment[]> {
  const sheet = await getSheet();
  const rows = await sheet.getRows();
  return rows.map(row => {
    const rowData = row.toObject();
    return {
      appointment_id: rowData.appointment_id,
      created_at: rowData.created_at,
      name: rowData.name,
      phone: rowData.phone,
      email: rowData.email,
      preferred_date: rowData.preferred_date,
      appointment_type: rowData.appointment_type,
      notes: rowData.notes,
      diagnosed: String(rowData.diagnosed).toLowerCase() === 'true',
    } as Appointment;
  });
}

export async function addAppointment(data: Omit<Appointment, 'appointment_id' | 'created_at' | 'diagnosed'> & {diagnosed?: boolean}) {
  const sheet = await getSheet();
  const newId = crypto.randomUUID();
  const newAppointment = {
    appointment_id: newId,
    created_at: new Date().toISOString(),
    ...data,
    diagnosed: data.diagnosed ?? false,
  };
  await sheet.addRow(newAppointment as any);
  return newAppointment;
}

export async function updateAppointmentStatus(appointment_id: string, diagnosed: boolean): Promise<{ success: boolean; message?: string }> {
  const sheet = await getSheet();
  const rows = await sheet.getRows();
  const rowToUpdate = rows.find(row => row.get('appointment_id') === appointment_id);

  if (!rowToUpdate) {
    return { success: false, message: 'Appointment not found.' };
  }

  rowToUpdate.set('diagnosed', diagnosed);
  await rowToUpdate.save();
  return { success: true };
}
