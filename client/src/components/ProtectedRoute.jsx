import { Navigate } from "react-router-dom";

// Role-Based Route Wrapper
const ProtectedRoute = ({ allowedRoles, children }) => {
    let user = null;
    try {
        const raw = localStorage.getItem("user");
        user = raw ? JSON.parse(raw) : null;
    } catch {
        user = null;
    }

    if (!user || !user.role) {
        return <Navigate to="/login" replace />;
    }

    if (allowedRoles && !allowedRoles.includes(user.role)) {
        const fallback =
            user.role === "faculty" || user.role === "admin"
                ? "/teacher/dashboard"
                : "/student/dashboard";
        return <Navigate to={fallback} replace />;
    }

    return children;
};

export default ProtectedRoute;
