import { useEffect, useState } from "react";
import { auth, db } from "../firebase";
import { collection, getDocs, doc, getDoc, onSnapshot } from "firebase/firestore";
import { useNavigate } from "react-router-dom";
import { signOut } from "firebase/auth";
import { motion } from "framer-motion";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Area,
  AreaChart
} from "recharts";
import {
  Building2,
  Users,
  UserCheck,
  Calendar,
  TrendingUp,
  Activity,
  Shield,
  LogOut,
  RefreshCw
} from "lucide-react";
import AdminHospitals from "./AdminHospitals";
import ThemeToggle from "../components/ThemeToggle";

interface DashboardStats {
  totalHospitals: number;
  totalDoctors: number;
  totalPatients: number;
  totalAppointments: number;
  pendingAppointments: number;
  approvedAppointments: number;
  completedAppointments: number;
}

interface ChartData {
  name: string;
  value: number;
  color: string;
}

interface AppointmentTrend {
  date: string;
  appointments: number;
}

export default function AdminDashboard() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<DashboardStats>({
    totalHospitals: 0,
    totalDoctors: 0,
    totalPatients: 0,
    totalAppointments: 0,
    pendingAppointments: 0,
    approvedAppointments: 0,
    completedAppointments: 0,
  });
  const [statsLoading, setStatsLoading] = useState(true);
  const [chartData, setChartData] = useState<ChartData[]>([]);
  const [appointmentTrends, setAppointmentTrends] = useState<AppointmentTrend[]>([]);

  useEffect(() => {
    const checkAdmin = async () => {
      const user = auth.currentUser;

      if (!user) {
        navigate("/");
        return;
      }

      const userDoc = await getDoc(doc(db, "users", user.uid));

      if (!userDoc.exists() || userDoc.data().role !== "admin") {
        navigate("/");
        return;
      }

      setLoading(false);
    };

    checkAdmin();
  }, [navigate]);

  useEffect(() => {
    if (!loading) {
      // Set up real-time listeners
      const unsubscribeHospitals = onSnapshot(collection(db, "hospitals"), () => {
        fetchStats();
      });

      const unsubscribeUsers = onSnapshot(collection(db, "users"), () => {
        fetchStats();
      });

      const unsubscribeAppointments = onSnapshot(collection(db, "appointments"), () => {
        fetchStats();
      });

      return () => {
        unsubscribeHospitals();
        unsubscribeUsers();
        unsubscribeAppointments();
      };
    }
  }, [loading]);

  const fetchStats = async () => {
    try {
      setStatsLoading(true);

      // Fetch hospitals count
      const hospitalsSnapshot = await getDocs(collection(db, "hospitals"));
      const hospitalsCount = hospitalsSnapshot.size;

      // Fetch users and count by role
      const usersSnapshot = await getDocs(collection(db, "users"));
      let doctorsCount = 0;
      let patientsCount = 0;

      usersSnapshot.forEach((doc) => {
        const userData = doc.data();
        if (userData.role === "doctor") {
          doctorsCount++;
        } else if (userData.role === "patient") {
          patientsCount++;
        }
      });

      // Fetch appointments
      const appointmentsSnapshot = await getDocs(collection(db, "appointments"));
      let pendingCount = 0;
      let approvedCount = 0;
      let completedCount = 0;

      appointmentsSnapshot.forEach((doc) => {
        const appointmentData = doc.data();
        switch (appointmentData.status) {
          case "pending":
            pendingCount++;
            break;
          case "approved":
            approvedCount++;
            break;
          case "completed":
            completedCount++;
            break;
        }
      });

      const totalAppointments = appointmentsSnapshot.size;

      setStats({
        totalHospitals: hospitalsCount,
        totalDoctors: doctorsCount,
        totalPatients: patientsCount,
        totalAppointments,
        pendingAppointments: pendingCount,
        approvedAppointments: approvedCount,
        completedAppointments: completedCount,
      });

      // Prepare chart data
      setChartData([
        { name: "Hospitals", value: hospitalsCount, color: "#3B82F6" },
        { name: "Doctors", value: doctorsCount, color: "#10B981" },
        { name: "Patients", value: patientsCount, color: "#8B5CF6" },
        { name: "Appointments", value: totalAppointments, color: "#F59E0B" },
      ]);

      // Mock appointment trends data (in real app, you'd aggregate by date)
      setAppointmentTrends([
        { date: "Jan", appointments: 12 },
        { date: "Feb", appointments: 19 },
        { date: "Mar", appointments: 15 },
        { date: "Apr", appointments: 25 },
        { date: "May", appointments: 22 },
        { date: "Jun", appointments: 30 },
      ]);

    } catch (error) {
      console.error("Error fetching dashboard stats:", error);
    } finally {
      setStatsLoading(false);
    }
  };

  const logout = async () => {
    await signOut(auth);
    navigate("/");
  };

  const refreshData = () => {
    fetchStats();
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100">
        <motion.div
          initial={{ opacity: 0, scale: 0.5 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5 }}
          className="text-center"
        >
          <Shield className="w-16 h-16 text-blue-600 mx-auto mb-4" />
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-xl font-semibold text-gray-700">Verifying admin access...</p>
        </motion.div>
      </div>
    );
  }

  const cardVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0 }
  };

  const chartVariants = {
    hidden: { opacity: 0, scale: 0.95 },
    visible: { opacity: 1, scale: 1 }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50 dark:from-gray-900 dark:via-gray-900 dark:to-gray-800 p-4 md:p-6 transition-colors duration-200">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8"
        >
          <div>
            <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 dark:from-blue-400 dark:to-indigo-400 bg-clip-text text-transparent mb-2">
              Admin Dashboard
            </h1>
            <p className="text-gray-600 dark:text-gray-300 text-lg">Monitor system performance and manage healthcare resources</p>
          </div>
          <div className="flex gap-3 mt-4 sm:mt-0">
            <ThemeToggle />
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={refreshData}
              className="bg-blue-600 hover:bg-blue-700 dark:bg-blue-700 dark:hover:bg-blue-800 text-white px-4 py-2 rounded-lg font-medium transition duration-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 dark:focus:ring-offset-gray-900 flex items-center gap-2"
            >
              <RefreshCw className="w-4 h-4" />
              Refresh
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={logout}
              className="bg-red-600 hover:bg-red-700 dark:bg-red-700 dark:hover:bg-red-800 text-white px-4 py-2 rounded-lg font-medium transition duration-200 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 dark:focus:ring-offset-gray-900 flex items-center gap-2"
            >
              <LogOut className="w-4 h-4" />
              Logout
            </motion.button>
          </div>
        </motion.div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {/* Hospitals Card */}
          <motion.div
            variants={cardVariants}
            initial="hidden"
            animate="visible"
            transition={{ duration: 0.5, delay: 0.1 }}
            whileHover={{ y: -5, transition: { duration: 0.2 } }}
            className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-2xl p-6 text-white shadow-lg hover:shadow-xl transition-all duration-300"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-blue-100 text-sm font-medium">Total Hospitals</p>
                {statsLoading ? (
                  <div className="animate-pulse mt-2">
                    <div className="h-8 bg-blue-400 rounded w-16"></div>
                  </div>
                ) : (
                  <p className="text-3xl font-bold mt-1">{stats.totalHospitals}</p>
                )}
              </div>
              <div className="bg-white/20 p-3 rounded-xl">
                <Building2 className="w-8 h-8" />
              </div>
            </div>
            <div className="mt-4 flex items-center text-sm">
              <TrendingUp className="w-4 h-4 mr-1" />
              <span className="text-blue-100">Active healthcare facilities</span>
            </div>
          </motion.div>

          {/* Doctors Card */}
          <motion.div
            variants={cardVariants}
            initial="hidden"
            animate="visible"
            transition={{ duration: 0.5, delay: 0.2 }}
            whileHover={{ y: -5, transition: { duration: 0.2 } }}
            className="bg-gradient-to-br from-green-500 to-green-600 rounded-2xl p-6 text-white shadow-lg hover:shadow-xl transition-all duration-300"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-green-100 text-sm font-medium">Total Doctors</p>
                {statsLoading ? (
                  <div className="animate-pulse mt-2">
                    <div className="h-8 bg-green-400 rounded w-16"></div>
                  </div>
                ) : (
                  <p className="text-3xl font-bold mt-1">{stats.totalDoctors}</p>
                )}
              </div>
              <div className="bg-white/20 p-3 rounded-xl">
                <UserCheck className="w-8 h-8" />
              </div>
            </div>
            <div className="mt-4 flex items-center text-sm">
              <Activity className="w-4 h-4 mr-1" />
              <span className="text-green-100">Medical professionals</span>
            </div>
          </motion.div>

          {/* Patients Card */}
          <motion.div
            variants={cardVariants}
            initial="hidden"
            animate="visible"
            transition={{ duration: 0.5, delay: 0.3 }}
            whileHover={{ y: -5, transition: { duration: 0.2 } }}
            className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-2xl p-6 text-white shadow-lg hover:shadow-xl transition-all duration-300"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-purple-100 text-sm font-medium">Total Patients</p>
                {statsLoading ? (
                  <div className="animate-pulse mt-2">
                    <div className="h-8 bg-purple-400 rounded w-16"></div>
                  </div>
                ) : (
                  <p className="text-3xl font-bold mt-1">{stats.totalPatients}</p>
                )}
              </div>
              <div className="bg-white/20 p-3 rounded-xl">
                <Users className="w-8 h-8" />
              </div>
            </div>
            <div className="mt-4 flex items-center text-sm">
              <TrendingUp className="w-4 h-4 mr-1" />
              <span className="text-purple-100">Registered users</span>
            </div>
          </motion.div>

          {/* Appointments Card */}
          <motion.div
            variants={cardVariants}
            initial="hidden"
            animate="visible"
            transition={{ duration: 0.5, delay: 0.4 }}
            whileHover={{ y: -5, transition: { duration: 0.2 } }}
            className="bg-gradient-to-br from-orange-500 to-orange-600 rounded-2xl p-6 text-white shadow-lg hover:shadow-xl transition-all duration-300"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-orange-100 text-sm font-medium">Total Appointments</p>
                {statsLoading ? (
                  <div className="animate-pulse mt-2">
                    <div className="h-8 bg-orange-400 rounded w-16"></div>
                  </div>
                ) : (
                  <p className="text-3xl font-bold mt-1">{stats.totalAppointments}</p>
                )}
              </div>
              <div className="bg-white/20 p-3 rounded-xl">
                <Calendar className="w-8 h-8" />
              </div>
            </div>
            <div className="mt-4 flex items-center text-sm">
              <Activity className="w-4 h-4 mr-1" />
              <span className="text-orange-100">Scheduled visits</span>
            </div>
          </motion.div>
        </div>

        {/* Charts Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
          {/* Appointment Status Pie Chart */}
          <motion.div
            variants={chartVariants}
            initial="hidden"
            animate="visible"
            transition={{ duration: 0.6, delay: 0.5 }}
            className="bg-white rounded-2xl shadow-lg border border-gray-100 p-6"
          >
            <h3 className="text-xl font-bold text-gray-900 mb-6 flex items-center">
              <Activity className="w-6 h-6 mr-2 text-blue-600" />
              Appointment Status Distribution
            </h3>
            {statsLoading ? (
              <div className="animate-pulse">
                <div className="h-64 bg-gray-200 rounded"></div>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={[
                      { name: "Pending", value: stats.pendingAppointments, color: "#F59E0B" },
                      { name: "Approved", value: stats.approvedAppointments, color: "#10B981" },
                      { name: "Completed", value: stats.completedAppointments, color: "#3B82F6" },
                    ]}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={100}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {[
                      { name: "Pending", value: stats.pendingAppointments, color: "#F59E0B" },
                      { name: "Approved", value: stats.approvedAppointments, color: "#10B981" },
                      { name: "Completed", value: stats.completedAppointments, color: "#3B82F6" },
                    ].map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            )}
            <div className="flex justify-center gap-6 mt-4">
              <div className="flex items-center">
                <div className="w-3 h-3 bg-yellow-500 rounded-full mr-2"></div>
                <span className="text-sm text-gray-600">Pending: {stats.pendingAppointments}</span>
              </div>
              <div className="flex items-center">
                <div className="w-3 h-3 bg-green-500 rounded-full mr-2"></div>
                <span className="text-sm text-gray-600">Approved: {stats.approvedAppointments}</span>
              </div>
              <div className="flex items-center">
                <div className="w-3 h-3 bg-blue-500 rounded-full mr-2"></div>
                <span className="text-sm text-gray-600">Completed: {stats.completedAppointments}</span>
              </div>
            </div>
          </motion.div>

          {/* System Overview Bar Chart */}
          <motion.div
            variants={chartVariants}
            initial="hidden"
            animate="visible"
            transition={{ duration: 0.6, delay: 0.6 }}
            className="bg-white rounded-2xl shadow-lg border border-gray-100 p-6"
          >
            <h3 className="text-xl font-bold text-gray-900 mb-6 flex items-center">
              <TrendingUp className="w-6 h-6 mr-2 text-green-600" />
              System Overview
            </h3>
            {statsLoading ? (
              <div className="animate-pulse">
                <div className="h-64 bg-gray-200 rounded"></div>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="value" fill="#3B82F6" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </motion.div>
        </div>

        {/* Appointment Trends */}
        <motion.div
          variants={chartVariants}
          initial="hidden"
          animate="visible"
          transition={{ duration: 0.6, delay: 0.7 }}
          className="bg-white rounded-2xl shadow-lg border border-gray-100 p-6 mb-8"
        >
          <h3 className="text-xl font-bold text-gray-900 mb-6 flex items-center">
            <Calendar className="w-6 h-6 mr-2 text-purple-600" />
            Appointment Trends (Last 6 Months)
          </h3>
          {statsLoading ? (
            <div className="animate-pulse">
              <div className="h-64 bg-gray-200 rounded"></div>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={300}>
              <AreaChart data={appointmentTrends}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" />
                <YAxis />
                <Tooltip />
                <Area
                  type="monotone"
                  dataKey="appointments"
                  stroke="#8B5CF6"
                  fill="#8B5CF6"
                  fillOpacity={0.3}
                />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </motion.div>

        {/* Hospital Management Section */}
        <motion.div
          variants={chartVariants}
          initial="hidden"
          animate="visible"
          transition={{ duration: 0.6, delay: 0.8 }}
          className="bg-white rounded-2xl shadow-lg border border-gray-100 p-6"
        >
          <h2 className="text-2xl font-bold text-gray-900 mb-6 flex items-center">
            <Building2 className="w-7 h-7 mr-2 text-blue-600" />
            Hospital Management
          </h2>
          <AdminHospitals />
        </motion.div>
      </div>
    </div>
  );
}
