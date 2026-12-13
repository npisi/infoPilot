import { BrowserRouter, Route, Routes } from 'react-router-dom'
import Landing from './pages/Landing'
import Login from './pages/Login'
import Register from './pages/Register'
import TeacherDashboard from './pages/TeacherDashboard'
import DocumentAnalysis from './pages/DocumentAnalysis'

function App() {
    return (
        <BrowserRouter>
            <Routes>
                <Route path='/' element={<Landing />} />
                <Route path='/login' element={<Login />} />
                <Route path='/register' element={<Register />} />
                <Route path='/teacher/dashboard' element={<TeacherDashboard />} />
                <Route path='/teacher/analyze/:id' element={<DocumentAnalysis />} />
            </Routes>
        </BrowserRouter>
    )
}

export default App