import { useState, useEffect, useCallback } from "react";
import { db, auth } from "./firebase";
import {
  collection,
  addDoc,
  updateDoc,
  doc,
  Timestamp,
  onSnapshot,
  query,
  where,
  orderBy
} from "firebase/firestore";
import { motion, AnimatePresence } from "framer-motion";
import {
  Calendar,
  Clock,
  User,
  CheckCircle,
  XCircle,
  AlertCircle,
  Loader2,
  ChevronLeft,
  ChevronRight,
  X,
  Edit3,
  Trash2
} from "lucide-react";
import toast from "react-hot-toast";

interface Hospital {
  id: string;
  name: string;
  location: string;
  totalBeds: number;
  availableBeds: number;
  status: "active" | "inactive" | "verified";
}

interface Doctor {
  id: string;
  email: string;
  name?: string;
}

interface Appointment {
  id: string;
  patientId: string;
  patientEmail: string;
  hospitalId: string;
  doctorId: string;
  date: string;
  time: string;
  reason: string;
  status: "pending" | "approved" | "completed" | "cancelled";
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

interface TimeSlot {
  time: string;
  available: boolean;
  appointmentId?: string;
}

interface AppointmentForm {
  hospitalId: string;
  doctorId: string;
  date: string;
  time: string;
  reason: string;
}

export default function AppointmentBooking() {
  const [hospitals, setHospitals] = useState<Hospital[]>([]);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(false);
  const [fetchLoading, setFetchLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [selectedDoctor, setSelectedDoctor] = useState<Doctor | null>(null);
  const [timeSlots, setTimeSlots] = useState<TimeSlot[]>([]);
  const [showBookingModal, setShowBookingModal] = useState(false);
  const [showAppointmentDetails, setShowAppointmentDetails] = useState(false);
  const [selectedAppointment, setSelectedAppointment] = useState<Appointment | null>(null);
  const [formData, setFormData] = useState<AppointmentForm>({
    hospitalId: "",
    doctorId: "",
    date: "",
    time: "",
    reason: ""
  });

  // Generate time slots (9 AM to 5 PM, 30-minute intervals)
  const generateTimeSlots = () => {
    const slots: TimeSlot[] = [];
    for (let hour = 9; hour < 17; hour++) {
      for (let minute = 0; minute < 60; minute += 30) {
        const timeString = `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;
        slots.push({
          time: timeString,
          available: true
        });
      }
    }
    return slots;
  };

  // Fetch initial data
  useEffect(() => {
    fetchInitialData();
  }, []);

  const updateTimeSlots = useCallback(() => {
    if (!selectedDoctor || !selectedDate) return;

    const slots = generateTimeSlots();
    const dateString = selectedDate.toISOString().split('T')[0];

    // Mark slots as unavailable if they have appointments
    const doctorAppointments = appointments.filter(
      apt => apt.doctorId === selectedDoctor.id &&
             apt.date === dateString &&
             apt.status !== "cancelled"
    );

    slots.forEach(slot => {
      const hasAppointment = doctorAppointments.some(apt => apt.time === slot.time);
      slot.available = !hasAppointment;
      if (hasAppointment) {
        const appointment = doctorAppointments.find(apt => apt.time === slot.time);
        slot.appointmentId = appointment?.id;
      }
    });

    setTimeSlots(slots);
  }, [selectedDoctor, selectedDate, appointments]);

  // Update time slots when date or doctor changes
  useEffect(() => {
    if (selectedDoctor && selectedDate) {
      updateTimeSlots();
    }
  }, [selectedDoctor, selectedDate, appointments, updateTimeSlots]);

  // Set up real-time listeners
  useEffect(() => {
    if (!fetchLoading) {
      const unsubscribeHospitals = onSnapshot(collection(db, "hospitals"), (snapshot) => {
        const hospitalsData: Hospital[] = [];
        snapshot.forEach((doc) => {
          hospitalsData.push({ id: doc.id, ...doc.data() } as Hospital);
        });
        setHospitals(hospitalsData);
      });

      const unsubscribeUsers = onSnapshot(collection(db, "users"), (snapshot) => {
        const doctorsData: Doctor[] = [];
        snapshot.forEach((doc) => {
          const userData = doc.data();
          if (userData.role === "doctor") {
            doctorsData.push({
              id: doc.id,
              email: userData.email,
              name: userData.name || userData.email
            });
          }
        });
        setDoctors(doctorsData);
      });

      const unsubscribeAppointments = onSnapshot(
        query(
          collection(db, "appointments"),
          where("patientId", "==", auth.currentUser?.uid),
          orderBy("createdAt", "desc")
        ),
        (snapshot) => {
          const appointmentsData: Appointment[] = [];
          snapshot.forEach((doc) => {
            appointmentsData.push({ id: doc.id, ...doc.data() } as Appointment);
          });
          setAppointments(appointmentsData);
        }
      );

      return () => {
        unsubscribeHospitals();
        unsubscribeUsers();
        unsubscribeAppointments();
      };
    } else {
      setFetchLoading(false);
    }
  }, [fetchLoading]);

  const fetchInitialData = async () => {
  };

  const handleDateChange = (date: Date) => {
    setSelectedDate(date);
  };

  const handleDoctorSelect = (doctor: Doctor) => {
    setSelectedDoctor(doctor);
    setFormData(prev => ({ ...prev, doctorId: doctor.id }));
  };

  const handleTimeSlotSelect = (slot: TimeSlot) => {
    if (!slot.available) return;

    setFormData(prev => ({
      ...prev,
      date: selectedDate.toISOString().split('T')[0],
      time: slot.time
    }));
    setShowBookingModal(true);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.hospitalId || !formData.doctorId || !formData.date || !formData.time || !formData.reason) {
      toast.error("All fields are required");
      return;
    }

    // Validate date is not in the past
    const selectedDateTime = new Date(`${formData.date}T${formData.time}`);
    const now = new Date();
    if (selectedDateTime <= now) {
      toast.error("Please select a future date and time");
      return;
    }

    try {
      setLoading(true);

      const appointmentData = {
        patientId: auth.currentUser?.uid,
        patientEmail: auth.currentUser?.email,
        hospitalId: formData.hospitalId,
        doctorId: formData.doctorId,
        date: formData.date,
        time: formData.time,
        reason: formData.reason,
        status: "pending",
        createdAt: Timestamp.now(),
        updatedAt: Timestamp.now()
      };

      await addDoc(collection(db, "appointments"), appointmentData);

      toast.success("Appointment booked successfully! You will receive a confirmation soon.");

      // Reset form
      setFormData({
        hospitalId: "",
        doctorId: "",
        date: "",
        time: "",
        reason: ""
      });
      setShowBookingModal(false);
      setSelectedDoctor(null);
      setTimeSlots([]);

    } catch (error: unknown) {
      console.error("Error booking appointment:", error);
      toast.error(error instanceof Error ? error.message : "Failed to book appointment");
    } finally {
      setLoading(false);
    }
  };

  const handleCancelAppointment = async (appointmentId: string) => {
    if (!window.confirm("Are you sure you want to cancel this appointment?")) {
      return;
    }

    try {
      await updateDoc(doc(db, "appointments", appointmentId), {
        status: "cancelled",
        updatedAt: Timestamp.now()
      });
      toast.success("Appointment cancelled successfully");
    } catch (error: unknown) {
      console.error("Error cancelling appointment:", error);
      toast.error("Failed to cancel appointment");
    }
  };

  const handleRescheduleAppointment = (appointment: Appointment) => {
    setSelectedAppointment(appointment);
    setSelectedDoctor(doctors.find(d => d.id === appointment.doctorId) || null);
    setSelectedDate(new Date(appointment.date));
    setFormData({
      hospitalId: appointment.hospitalId,
      doctorId: appointment.doctorId,
      date: appointment.date,
      time: appointment.time,
      reason: appointment.reason
    });
    setShowAppointmentDetails(false);
    // Time slots will be updated via useEffect
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "pending":
        return <AlertCircle className="w-4 h-4 text-yellow-500" />;
      case "approved":
        return <CheckCircle className="w-4 h-4 text-green-500" />;
      case "completed":
        return <CheckCircle className="w-4 h-4 text-blue-500" />;
      case "cancelled":
        return <XCircle className="w-4 h-4 text-red-500" />;
      default:
        return <AlertCircle className="w-4 h-4 text-gray-500" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "pending":
        return "bg-yellow-100 text-yellow-800 border-yellow-200";
      case "approved":
        return "bg-green-100 text-green-800 border-green-200";
      case "completed":
        return "bg-blue-100 text-blue-800 border-blue-200";
      case "cancelled":
        return "bg-red-100 text-red-800 border-red-200";
      default:
        return "bg-gray-100 text-gray-800 border-gray-200";
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const formatTime = (timeString: string) => {
    const [hours, minutes] = timeString.split(':');
    const hour = parseInt(hours);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const hour12 = hour % 12 || 12;
    return `${hour12}:${minutes} ${ampm}`;
  };

  if (fetchLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <motion.div
          initial={{ opacity: 0, scale: 0.5 }}
          animate={{ opacity: 1, scale: 1 }}
          className="text-center"
        >
          <Loader2 className="w-16 h-16 text-blue-600 animate-spin mx-auto mb-4" />
          <p className="text-xl font-semibold text-gray-700">Loading appointment system...</p>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50 dark:from-gray-900 dark:via-gray-900 dark:to-gray-800 p-4 md:p-6 transition-colors duration-200">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 dark:from-blue-400 dark:to-indigo-400 bg-clip-text text-transparent mb-2">
            Book Appointment
          </h1>
          <p className="text-gray-600 dark:text-gray-300 text-lg">Schedule your healthcare appointments with ease</p>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Calendar and Doctor Selection */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.1 }}
            className="lg:col-span-2 space-y-6"
          >
            {/* Doctor Selection */}
            <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg border border-gray-100 dark:border-gray-700 p-6">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4 flex items-center">
                <User className="w-6 h-6 mr-2 text-blue-600 dark:text-blue-400" />
                Select Doctor
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {doctors.map((doctor) => (
                  <motion.button
                    key={doctor.id}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => handleDoctorSelect(doctor)}
                    className={`p-4 rounded-xl border-2 transition-all ${
                      selectedDoctor?.id === doctor.id
                        ? "border-blue-500 bg-blue-50 dark:bg-blue-900/20"
                        : "border-gray-200 dark:border-gray-600 hover:border-blue-300 dark:hover:border-blue-500"
                    }`}
                  >
                    <div className="flex items-center space-x-3">
                      <div className="w-10 h-10 bg-blue-100 dark:bg-blue-900/50 rounded-full flex items-center justify-center">
                        <User className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                      </div>
                      <div className="text-left">
                        <p className="font-medium text-gray-900 dark:text-white">{doctor.name || doctor.email}</p>
                        <p className="text-sm text-gray-500 dark:text-gray-400">Healthcare Professional</p>
                      </div>
                    </div>
                  </motion.button>
                ))}
              </div>
            </div>

            {/* Calendar */}
            {selectedDoctor && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg border border-gray-100 dark:border-gray-700 p-6"
              >
                <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4 flex items-center">
                  <Calendar className="w-6 h-6 mr-2 text-green-600 dark:text-green-400" />
                  Select Date
                </h2>

                {/* Simple Calendar */}
                <div className="mb-4">
                  <div className="flex items-center justify-between mb-4">
                    <button
                      onClick={() => handleDateChange(new Date(selectedDate.getTime() - 7 * 24 * 60 * 60 * 1000))}
                      className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors text-gray-600 dark:text-gray-300"
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </button>
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                      {selectedDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
                    </h3>
                    <button
                      onClick={() => handleDateChange(new Date(selectedDate.getTime() + 7 * 24 * 60 * 60 * 1000))}
                      className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors text-gray-600 dark:text-gray-300"
                    >
                      <ChevronRight className="w-5 h-5" />
                    </button>
                  </div>

                  <div className="grid grid-cols-7 gap-2 mb-2">
                    {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
                      <div key={day} className="text-center text-sm font-medium text-gray-500 dark:text-gray-400 py-2">
                        {day}
                      </div>
                    ))}
                  </div>

                  <div className="grid grid-cols-7 gap-2">
                    {Array.from({ length: 35 }, (_, i) => {
                      const date = new Date(selectedDate);
                      date.setDate(date.getDate() - date.getDay() + i);
                      const isToday = date.toDateString() === new Date().toDateString();
                      const isSelected = date.toDateString() === selectedDate.toDateString();
                      const isPast = date < new Date(new Date().setHours(0, 0, 0, 0));

                      return (
                        <button
                          key={i}
                          onClick={() => !isPast && handleDateChange(date)}
                          disabled={isPast}
                          className={`h-10 w-10 rounded-lg text-sm font-medium transition-all ${
                            isSelected
                              ? "bg-blue-600 text-white"
                              : isToday
                              ? "bg-blue-100 dark:bg-blue-900/50 text-blue-600 dark:text-blue-400"
                              : isPast
                              ? "text-gray-300 dark:text-gray-600 cursor-not-allowed"
                              : "hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-900 dark:text-white"
                          }`}
                        >
                          {date.getDate()}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Time Slots */}
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center">
                    <Clock className="w-5 h-5 mr-2 text-purple-600 dark:text-purple-400" />
                    Available Times - {formatDate(selectedDate.toISOString().split('T')[0])}
                  </h3>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                    {timeSlots.map((slot, index) => (
                      <motion.button
                        key={index}
                        whileHover={slot.available ? { scale: 1.05 } : {}}
                        whileTap={slot.available ? { scale: 0.95 } : {}}
                        onClick={() => handleTimeSlotSelect(slot)}
                        disabled={!slot.available}
                        className={`p-3 rounded-lg border-2 text-sm font-medium transition-all ${
                          slot.available
                            ? "border-green-200 dark:border-green-700 bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-400 hover:border-green-300 dark:hover:border-green-600 hover:bg-green-100 dark:hover:bg-green-900/30"
                            : "border-red-200 dark:border-red-700 bg-red-50 dark:bg-red-900/20 text-red-500 dark:text-red-400 cursor-not-allowed"
                        }`}
                      >
                        <div className="flex items-center justify-center">
                          <Clock className="w-4 h-4 mr-1" />
                          {formatTime(slot.time)}
                        </div>
                        {!slot.available && (
                          <div className="text-xs mt-1 opacity-75">Booked</div>
                        )}
                      </motion.button>
                    ))}
                  </div>
                </div>
              </motion.div>
            )}
          </motion.div>

          {/* Appointments Sidebar */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 }}
            className="space-y-6"
          >
            {/* My Appointments */}
            <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg border border-gray-100 dark:border-gray-700 p-6">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4 flex items-center">
                <Calendar className="w-6 h-6 mr-2 text-indigo-600 dark:text-indigo-400" />
                My Appointments
              </h2>

              <div className="space-y-3 max-h-96 overflow-y-auto">
                {appointments.length === 0 ? (
                  <div className="text-center py-8 text-gray-500 dark:text-gray-400">
                    <Calendar className="w-12 h-12 mx-auto mb-3 text-gray-300 dark:text-gray-600" />
                    <p>No appointments scheduled</p>
                  </div>
                ) : (
                  appointments.map((appointment) => (
                    <motion.div
                      key={appointment.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="p-4 border border-gray-200 dark:border-gray-600 rounded-lg hover:border-blue-300 dark:hover:border-blue-500 transition-colors cursor-pointer bg-white dark:bg-gray-700"
                      onClick={() => {
                        setSelectedAppointment(appointment);
                        setShowAppointmentDetails(true);
                      }}
                    >
                      <div className="flex items-start justify-between mb-2">
                        <div className="flex items-center space-x-2">
                          {getStatusIcon(appointment.status)}
                          <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(appointment.status)}`}>
                            {appointment.status.charAt(0).toUpperCase() + appointment.status.slice(1)}
                          </span>
                        </div>
                      </div>
                      <p className="text-sm font-medium text-gray-900 dark:text-white mb-1">
                        {formatDate(appointment.date)} at {formatTime(appointment.time)}
                      </p>
                      <p className="text-sm text-gray-600 dark:text-gray-300 truncate">
                        {doctors.find(d => d.id === appointment.doctorId)?.name || "Doctor"}
                      </p>
                      <p className="text-sm text-gray-600 dark:text-gray-300 truncate">
                        {hospitals.find(h => h.id === appointment.hospitalId)?.name || "Hospital"}
                      </p>
                    </motion.div>
                  ))
                )}
              </div>
            </div>

            {/* Quick Stats */}
            <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg border border-gray-100 dark:border-gray-700 p-6">
              <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4">Quick Stats</h3>
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600 dark:text-gray-300">Total Appointments</span>
                  <span className="font-semibold text-gray-900 dark:text-white">{appointments.length}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600 dark:text-gray-300">Pending</span>
                  <span className="font-semibold text-yellow-600 dark:text-yellow-400">
                    {appointments.filter(a => a.status === "pending").length}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600 dark:text-gray-300">Approved</span>
                  <span className="font-semibold text-green-600 dark:text-green-400">
                    {appointments.filter(a => a.status === "approved").length}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600 dark:text-gray-300">Completed</span>
                  <span className="font-semibold text-blue-600 dark:text-blue-400">
                    {appointments.filter(a => a.status === "completed").length}
                  </span>
                </div>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Booking Modal */}
        <AnimatePresence>
          {showBookingModal && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
              onClick={() => setShowBookingModal(false)}
            >
              <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
                className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl max-w-md w-full max-h-[90vh] overflow-y-auto"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="p-6">
                  <div className="flex items-center justify-between mb-6">
                    <h3 className="text-xl font-bold text-gray-900 dark:text-white flex items-center">
                      <Calendar className="w-6 h-6 mr-2" />
                      Book Appointment
                    </h3>
                    <button
                      onClick={() => setShowBookingModal(false)}
                      className="text-gray-400 hover:text-gray-600 dark:text-gray-500 dark:hover:text-gray-300 transition-colors"
                    >
                      <X className="w-6 h-6" />
                    </button>
                  </div>

                  <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Hospital *
                      </label>
                      <select
                        name="hospitalId"
                        value={formData.hospitalId}
                        onChange={handleInputChange}
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                        required
                      >
                        <option value="">Select hospital</option>
                        {hospitals.filter(h => h.status === "active").map((hospital) => (
                          <option key={hospital.id} value={hospital.id}>
                            {hospital.name} - {hospital.location}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                          Date
                        </label>
                        <input
                          type="text"
                          value={formatDate(formData.date)}
                          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-600 text-gray-900 dark:text-white"
                          readOnly
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                          Time
                        </label>
                        <input
                          type="text"
                          value={formatTime(formData.time)}
                          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-600 text-gray-900 dark:text-white"
                          readOnly
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Reason for Visit *
                      </label>
                      <textarea
                        name="reason"
                        value={formData.reason}
                        onChange={handleInputChange}
                        rows={3}
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                        placeholder="Please describe your symptoms or reason for the appointment"
                        required
                      />
                    </div>

                    <div className="flex justify-end space-x-3 mt-6">
                      <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        type="button"
                        onClick={() => setShowBookingModal(false)}
                        className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-gray-600 border border-gray-300 dark:border-gray-500 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-500 transition-colors"
                      >
                        Cancel
                      </motion.button>
                      <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        type="submit"
                        disabled={loading}
                        className="px-4 py-2 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-lg hover:bg-blue-700 disabled:bg-blue-400 disabled:cursor-not-allowed transition-colors flex items-center"
                      >
                        {loading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                        {loading ? "Booking..." : "Book Appointment"}
                      </motion.button>
                    </div>
                  </form>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Appointment Details Modal */}
        <AnimatePresence>
          {showAppointmentDetails && selectedAppointment && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
              onClick={() => setShowAppointmentDetails(false)}
            >
              <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
                className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="p-6">
                  <div className="flex items-center justify-between mb-6">
                    <h3 className="text-xl font-bold text-gray-900 dark:text-white flex items-center">
                      <Calendar className="w-6 h-6 mr-2" />
                      Appointment Details
                    </h3>
                    <button
                      onClick={() => setShowAppointmentDetails(false)}
                      className="text-gray-400 hover:text-gray-600 dark:text-gray-500 dark:hover:text-gray-300 transition-colors"
                    >
                      <X className="w-6 h-6" />
                    </button>
                  </div>

                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-600 dark:text-gray-300">Status</span>
                      <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(selectedAppointment.status)}`}>
                        {selectedAppointment.status.charAt(0).toUpperCase() + selectedAppointment.status.slice(1)}
                      </span>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-600 dark:text-gray-300">Date & Time</span>
                      <span className="text-sm font-medium text-gray-900 dark:text-white">
                        {formatDate(selectedAppointment.date)} at {formatTime(selectedAppointment.time)}
                      </span>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-600 dark:text-gray-300">Doctor</span>
                      <span className="text-sm font-medium text-gray-900 dark:text-white">
                        {doctors.find(d => d.id === selectedAppointment.doctorId)?.name || "Doctor"}
                      </span>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-sm text-gray-600 dark:text-gray-300">Hospital</span>
                      <span className="text-sm font-medium text-gray-900 dark:text-white">
                        {hospitals.find(h => h.id === selectedAppointment.hospitalId)?.name || "Hospital"}
                      </span>
                    </div>

                    <div>
                      <span className="text-sm text-gray-600 dark:text-gray-300 block mb-2">Reason</span>
                      <p className="text-sm text-gray-900 dark:text-white bg-gray-50 dark:bg-gray-700 p-3 rounded-lg">
                        {selectedAppointment.reason}
                      </p>
                    </div>

                    {/* Status Timeline */}
                    <div className="mt-6">
                      <h4 className="text-sm font-medium text-gray-900 dark:text-white mb-4">Appointment Timeline</h4>
                      <div className="space-y-3">
                        <div className="flex items-center space-x-3">
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                            ['pending', 'approved', 'completed'].includes(selectedAppointment.status)
                              ? 'bg-blue-100 dark:bg-blue-900/50 text-blue-600 dark:text-blue-400'
                              : 'bg-gray-100 dark:bg-gray-700 text-gray-400 dark:text-gray-500'
                          }`}>
                            <CheckCircle className="w-4 h-4" />
                          </div>
                          <div>
                            <p className="text-sm font-medium text-gray-900 dark:text-white">Appointment Created</p>
                            <p className="text-xs text-gray-500 dark:text-gray-400">
                              {selectedAppointment.createdAt.toDate().toLocaleDateString()}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center space-x-3">
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                            ['approved', 'completed'].includes(selectedAppointment.status)
                              ? 'bg-green-100 dark:bg-green-900/50 text-green-600 dark:text-green-400'
                              : 'bg-gray-100 dark:bg-gray-700 text-gray-400 dark:text-gray-500'
                          }`}>
                            <CheckCircle className="w-4 h-4" />
                          </div>
                          <div>
                            <p className="text-sm font-medium text-gray-900 dark:text-white">Appointment Approved</p>
                            <p className="text-xs text-gray-500 dark:text-gray-400">Pending approval</p>
                          </div>
                        </div>

                        <div className="flex items-center space-x-3">
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                            selectedAppointment.status === 'completed'
                              ? 'bg-blue-100 dark:bg-blue-900/50 text-blue-600 dark:text-blue-400'
                              : 'bg-gray-100 dark:bg-gray-700 text-gray-400 dark:text-gray-500'
                          }`}>
                            <CheckCircle className="w-4 h-4" />
                          </div>
                          <div>
                            <p className="text-sm font-medium text-gray-900 dark:text-white">Appointment Completed</p>
                            <p className="text-xs text-gray-500 dark:text-gray-400">Visit completed</p>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Action Buttons */}
                    {selectedAppointment.status !== "completed" && selectedAppointment.status !== "cancelled" && (
                      <div className="flex space-x-3 mt-6">
                        <motion.button
                          whileHover={{ scale: 1.02 }}
                          whileTap={{ scale: 0.98 }}
                          onClick={() => handleRescheduleAppointment(selectedAppointment)}
                          className="flex-1 bg-blue-600 hover:bg-blue-700 dark:bg-blue-700 dark:hover:bg-blue-800 text-white px-4 py-2 rounded-lg font-medium transition-colors flex items-center justify-center"
                        >
                          <Edit3 className="w-4 h-4 mr-2" />
                          Reschedule
                        </motion.button>
                        <motion.button
                          whileHover={{ scale: 1.02 }}
                          whileTap={{ scale: 0.98 }}
                          onClick={() => handleCancelAppointment(selectedAppointment.id)}
                          className="flex-1 bg-red-600 hover:bg-red-700 dark:bg-red-700 dark:hover:bg-red-800 text-white px-4 py-2 rounded-lg font-medium transition-colors flex items-center justify-center"
                        >
                          <Trash2 className="w-4 h-4 mr-2" />
                          Cancel
                        </motion.button>
                      </div>
                    )}
                  </div>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}