import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { onAuthStateChanged } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { auth, db } from "../firebase";

interface RoleProtectedRouteProps {
  children: React.ReactNode;
  allowedRoles: string[];
  redirectTo?: string;
}

/**
 * RoleProtectedRoute Component
 *
 * Restricts access to routes based on user roles stored in Firestore.
 * Shows a loading skeleton while checking authentication and role permissions.
 * Redirects unauthorized users to the specified route.
 *
 * Usage Examples:
 *
 * // Allow only patients
 * <RoleProtectedRoute allowedRoles={["patient"]}>
 *   <PatientDashboard />
 * </RoleProtectedRoute>
 *
 * // Allow both patients and doctors
 * <RoleProtectedRoute allowedRoles={["patient", "doctor"]}>
 *   <SharedDashboard />
 * </RoleProtectedRoute>
 *
 * // Allow admins and doctors with custom redirect
 * <RoleProtectedRoute allowedRoles={["admin", "doctor"]} redirectTo="/unauthorized">
 *   <ManagementPanel />
 * </RoleProtectedRoute>
 *
 * Props:
 * - children: React components to render if access is granted
 * - allowedRoles: Array of role strings that are permitted access
 * - redirectTo: Path to redirect unauthorized users (default: "/")
 */

export default function RoleProtectedRoute({
  children,
  allowedRoles,
  redirectTo = "/"
}: RoleProtectedRouteProps) {
  const navigate = useNavigate();
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [userRole, setUserRole] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        try {
          const snap = await getDoc(doc(db, "users", user.uid));
          if (snap.exists()) {
            const role = snap.data().role;
            setIsAuthenticated(true);
            setUserRole(role);

            // Check if user's role is in the allowed roles array
            if (!allowedRoles.includes(role)) {
              navigate(redirectTo, { replace: true });
              return;
            }
          } else {
            // User document doesn't exist, redirect
            setIsAuthenticated(false);
            setUserRole(null);
            navigate(redirectTo, { replace: true });
          }
        } catch (error) {
          console.error("Error fetching user role:", error);
          setIsAuthenticated(false);
          setUserRole(null);
          navigate(redirectTo, { replace: true });
        }
      } else {
        // User not authenticated, redirect to login
        setIsAuthenticated(false);
        setUserRole(null);
        navigate(redirectTo, { replace: true });
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, [navigate, allowedRoles, redirectTo]);

  // Show loading skeleton while checking authentication and role
  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50 dark:from-gray-900 dark:via-gray-900 dark:to-gray-800 p-4 md:p-6 transition-colors duration-200">
        <div className="max-w-7xl mx-auto">
          {/* Header skeleton */}
          <div className="mb-8">
            <div className="h-12 bg-gray-200 dark:bg-gray-700 rounded-lg animate-pulse mb-2"></div>
            <div className="h-6 bg-gray-200 dark:bg-gray-700 rounded animate-pulse w-1/2"></div>
          </div>

          {/* Content skeleton */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Main content skeleton */}
            <div className="lg:col-span-2 space-y-6">
              <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg border border-gray-100 dark:border-gray-700 p-6">
                <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded animate-pulse mb-4"></div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <div key={i} className="h-20 bg-gray-200 dark:bg-gray-700 rounded-xl animate-pulse"></div>
                  ))}
                </div>
              </div>

              <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg border border-gray-100 dark:border-gray-700 p-6">
                <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded animate-pulse mb-4"></div>
                <div className="h-64 bg-gray-200 dark:bg-gray-700 rounded animate-pulse"></div>
              </div>
            </div>

            {/* Sidebar skeleton */}
            <div className="space-y-6">
              <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg border border-gray-100 dark:border-gray-700 p-6">
                <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded animate-pulse mb-4"></div>
                <div className="space-y-3">
                  {Array.from({ length: 3 }).map((_, i) => (
                    <div key={i} className="h-16 bg-gray-200 dark:bg-gray-700 rounded-lg animate-pulse"></div>
                  ))}
                </div>
              </div>

              <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg border border-gray-100 dark:border-gray-700 p-6">
                <div className="h-6 bg-gray-200 dark:bg-gray-700 rounded animate-pulse mb-4"></div>
                <div className="space-y-3">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <div key={i} className="h-8 bg-gray-200 dark:bg-gray-700 rounded animate-pulse"></div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // If user is authenticated and has an allowed role, show children
  if (isAuthenticated && userRole && allowedRoles.includes(userRole)) {
    return <>{children}</>;
  }

  // If user doesn't have access, show access denied (this shouldn't normally be reached due to redirect)
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 via-white to-indigo-50 dark:from-gray-900 dark:via-gray-900 dark:to-gray-800 transition-colors duration-200">
      <div className="text-center max-w-md mx-auto p-6 bg-white dark:bg-gray-800 rounded-2xl shadow-lg border border-gray-100 dark:border-gray-700">
        <div className="mb-6">
          <svg className="mx-auto h-16 w-16 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z" />
          </svg>
        </div>
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Access Denied</h2>
        <p className="text-gray-600 dark:text-gray-300 mb-6">
          You don't have permission to access this page. Required roles: {allowedRoles.join(", ")}
        </p>
        <button
          onClick={() => navigate(redirectTo, { replace: true })}
          className="bg-blue-600 hover:bg-blue-700 dark:bg-blue-700 dark:hover:bg-blue-800 text-white px-6 py-2 rounded-lg font-medium transition duration-200"
        >
          Go to Login
        </button>
      </div>
    </div>
  );
}