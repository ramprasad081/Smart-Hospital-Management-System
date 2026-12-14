import { createBrowserRouter } from 'react-router'
import AppLayout from '../layouts/AppLayout'
import HomePage from '../pages/HomePage'
import LoginPage from '../pages/LoginPage'
import NetworkErrorPage from '../pages/NetworkErrorPage'
import RegisterPage from '../pages/RegisterPage'
import UnauthorizedPage from '../pages/UnauthorizedPage'
import PatientDashboard from '../pages/PatientDashboard'
import MedicalRecordsPage from '../pages/MedicalRecordsPage'
import DoctorDashboard from '../pages/DoctorDashboard'
import AdminDashboard from '../pages/AdminDashboard'
import DoctorDirectoryPage from '../pages/DoctorDirectoryPage'
import AppointmentPage from '../pages/AppointmentPage'
import NotificationsPage from '../pages/NotificationsPage'
import ProtectedRoute from '../components/auth/ProtectedRoute'

export const appRouter = createBrowserRouter(
  [
    {
      element: <AppLayout />,
      children: [
        { path: '/', element: <HomePage /> },
        { path: '/login', element: <LoginPage /> },
        { path: '/network-error', element: <NetworkErrorPage /> },
        { path: '/register', element: <RegisterPage /> },
        { path: '/unauthorized', element: <UnauthorizedPage /> },

        // Protected: Notifications Center (Patient, Doctor, Admin)
        {
          path: '/notifications',
          element: (
            <ProtectedRoute allowedRoles={['patient', 'doctor', 'admin']}>
              <NotificationsPage />
            </ProtectedRoute>
          ),
        },

        // Protected: Smart Appointment Scheduling (Patient, Doctor, Admin)
        {
          path: '/appointments',
          element: (
            <ProtectedRoute allowedRoles={['patient', 'doctor', 'admin']}>
              <AppointmentPage />
            </ProtectedRoute>
          ),
        },

        // Protected: Doctor Directory (Patient, Doctor, Admin)
        {
          path: '/doctors',
          element: (
            <ProtectedRoute allowedRoles={['patient', 'doctor', 'admin']}>
              <DoctorDirectoryPage />
            </ProtectedRoute>
          ),
        },

        // Protected: Patient Portal (Patient only)
        {
          path: '/patient/dashboard',
          element: (
            <ProtectedRoute allowedRoles={['patient']}>
              <PatientDashboard />
            </ProtectedRoute>
          ),
        },

        // Protected: Medical Records (Patient only)
        {
          path: '/patient/medical-records',
          element: (
            <ProtectedRoute allowedRoles={['patient']}>
              <MedicalRecordsPage />
            </ProtectedRoute>
          ),
        },

        // Protected: Doctor Workspace (Doctor only)
        {
          path: '/doctor/dashboard',
          element: (
            <ProtectedRoute allowedRoles={['doctor']}>
              <DoctorDashboard />
            </ProtectedRoute>
          ),
        },

        // Protected: Administration Console (Admin only)
        {
          path: '/admin/dashboard',
          element: (
            <ProtectedRoute allowedRoles={['admin']}>
              <AdminDashboard />
            </ProtectedRoute>
          ),
        },

        // Fallback route for unmatched paths
        { path: '*', element: <HomePage /> },
      ],
    },
  ],
  {
    basename: import.meta.env.BASE_URL,
  },
)
