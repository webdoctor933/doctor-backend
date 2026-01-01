import type { Appointment } from '@/lib/types';
import AdminDashboard from '@/components/dashboard/AdminDashboard';
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { AlertCircle } from "lucide-react"

async function loadAppointments(): Promise<{ appointments?: Appointment[], error?: string }> {
  try {
    // Using http://localhost:9002 because this is a server component and needs the full URL
    const res = await fetch('http://localhost:9002/api/appointments', { cache: 'no-store' });
    if (!res.ok) {
      const errorData = await res.json();
      throw new Error(errorData.message || 'Failed to fetch appointments');
    }
    const appointments = await res.json();
    return { 
      appointments: appointments.sort((a: Appointment, b: Appointment) => new Date(b.preferred_date).getTime() - new Date(a.preferred_date).getTime()) 
    };
  } catch (error: any) {
    console.error("Error loading appointments:", error.message);
    if (error.message.includes('Google Sheets')) {
        return { error: `Google Sheets API credentials are not configured correctly. Please make sure the following environment variables are set: GOOGLE_SHEET_ID, GOOGLE_CLIENT_EMAIL, and GOOGLE_PRIVATE_KEY. Error: ${error.message}` };
    }
    return { error: `Could not connect to the database. Please check the server logs for more details. Error: ${error.message}` };
  }
}

export default async function AdminPage() {
  const { appointments, error } = await loadAppointments();

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-screen p-4">
          <Alert variant="destructive" className="max-w-2xl">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>Configuration Error</AlertTitle>
            <AlertDescription>
              {error}
            </AlertDescription>
          </Alert>
      </div>
    );
  }

  return <AdminDashboard initialAppointments={appointments || []} />;
}
