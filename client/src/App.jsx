import { BrowserRouter, Route, Routes } from 'react-router-dom'
import Landing from './pages/Landing'
import Login from './pages/Login'
import Register from './pages/Register'
import TeacherDashboard from './pages/TeacherDashboard'
import DocumentAnalysis from './pages/DocumentAnalysis'
import StudentDashboard from './pages/StudentDashboard'
import ProtectedRoute from './components/ProtectedRoute'

function App() {
    return (
        <BrowserRouter>
            <Routes>
                {/* Public Routes */}
                <Route path='/' element={<Landing />} />
                <Route path='/login' element={<Login />} />
                <Route path='/register' element={<Register />} />
                {/* Faculty & Admin Routes */}
                <Route
                    path='/teacher/dashboard'
                    element={
                        <ProtectedRoute allowedRoles={['faculty', 'admin']}>
                            <TeacherDashboard />
                        </ProtectedRoute>
                    }
                />
                <Route
                    path='/teacher/analyze/:id'
                    element={
                        <ProtectedRoute allowedRoles={['faculty', 'admin']}>
                            <DocumentAnalysis />
                        </ProtectedRoute>
                    }
                />
                {/* Student Route */}
                <Route
                    path='/student/dashboard'
                    element={
                        <ProtectedRoute allowedRoles={['student']}>
                            <StudentDashboard />
                        </ProtectedRoute>
                    }
                />
            </Routes>
        </BrowserRouter>
    )
}

export default App