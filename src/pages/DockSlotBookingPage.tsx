import React, { useState, useEffect } from 'react';
import { Calendar, Clock, Truck, AlertCircle, CheckCircle, X } from 'lucide-react';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

interface Booking {
  id: string;
  dock_name: string;
  booking_date: string;
  booking_time: string;
  booking_type: string;
  duration: number;
  status: string;
  truck_id?: string;
}

const DockSlotBookingPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'book' | 'bookings'>('book');
  const [docks, setDocks] = useState<{ id: string; name: string; city: string; available_slots: number }[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedDock, setSelectedDock] = useState('');
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedTime, setSelectedTime] = useState('');
  const [bookingType, setBookingType] = useState<'LOADING' | 'UNLOADING'>('LOADING');
  const [duration, setDuration] = useState(30);
  const [truckId, setTruckId] = useState('');
  const [trucks, setTrucks] = useState<{ id: string; truck_number: string; registration_number: string }[]>([]);
  const [shipmentId, setShipmentId] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const timeSlots = [
    '06:00', '06:30', '07:00', '07:30', '08:00', '08:30', '09:00', '09:30',
    '10:00', '10:30', '11:00', '11:30', '12:00', '12:30', '13:00', '13:30',
    '14:00', '14:30', '15:00', '15:30', '16:00', '16:30', '17:00', '17:30',
    '18:00', '18:30', '19:00', '19:30', '20:00'
  ];

  const durations = [15, 30, 45, 60, 90, 120];

  useEffect(() => {
    fetchDocks();
    fetchTrucks();
    fetchBookings();
  }, []);

  const fetchDocks = async () => {
    try {
      const response = await fetch(`${API_URL}/api/docks`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('logyship_token') || ''}`
        }
      });
      const data = await response.json();
      setDocks(data.docks || []);
    } catch (error) {
      console.error('Error fetching docks:', error);
    }
  };

  const fetchTrucks = async () => {
    try {
      const response = await fetch(`${API_URL}/api/trucks`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('logyship_token') || ''}`
        }
      });
      const data = await response.json();
      setTrucks(data.trucks || []);
    } catch (error) {
      console.error('Error fetching trucks:', error);
    }
  };

  const fetchBookings = async () => {
    try {
      const response = await fetch(`${API_URL}/api/docks/my-bookings`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('logyship_token') || ''}`
        }
      });
      const data = await response.json();
      setBookings(data.bookings || []);
    } catch (error) {
      console.error('Error fetching bookings:', error);
    }
  };

  const handleBookSlot = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');

    if (!selectedDock || !selectedDate || !selectedTime || !duration) {
      setErrorMessage('Please fill all required fields');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(`${API_URL}/api/docks/book-slot`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('logyship_token') || ''}`
        },
        body: JSON.stringify({
          dock_id: selectedDock,
          booking_date: selectedDate,
          booking_time: selectedTime,
          booking_type: bookingType,
          estimated_duration_mins: duration,
          truck_id: truckId || null,
          shipment_id: shipmentId || null
        })
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to book slot');
      }

      setSuccessMessage('Dock slot booked successfully!');
      resetForm();
      setTimeout(() => {
        setActiveTab('bookings');
        fetchBookings();
      }, 2000);
    } catch (error: unknown) {
      const err = error as { response?: { data?: { error?: string } } } | Error;
      if (err && 'response' in err) {
        setErrorMessage((err.response?.data?.error) || 'Failed to book slot');
      } else {
        setErrorMessage('Failed to book slot');
      }
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setSelectedDock('');
    setSelectedDate('');
    setSelectedTime('');
    setBookingType('LOADING');
    setDuration(30);
    setTruckId('');
    setShipmentId('');
  };

  const handleCancelBooking = async (bookingId: string) => {
    if (!window.confirm('Are you sure you want to cancel this booking?')) return;

    try {
      const response = await fetch(`${API_URL}/api/docks/bookings/${bookingId}/cancel`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('logyship_token') || ''}`
        }
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to cancel booking');
      }
      setSuccessMessage('Booking cancelled');
      fetchBookings();
    } catch (error: unknown) {
      const err = error as { response?: { data?: { error?: string } } } | Error;
      if (err && 'response' in err) {
        setErrorMessage((err.response?.data?.error) || 'Failed to cancel booking');
      } else {
        setErrorMessage('Failed to cancel booking');
      }
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'bg-[hsl(var(--logy-green))] text-white';
      case 'cancelled':
        return 'bg-[hsl(var(--logy-red))] text-white';
      case 'in_progress':
        return 'bg-[hsl(var(--logy-blue))] text-white';
      default:
        return 'bg-[hsl(var(--logy-yellow))] text-white';
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="max-w-6xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground mb-2">Dock Slot Booking</h1>
          <p className="text-muted-foreground">Reserve loading/unloading slots at our docks</p>
        </div>

        {/* Alerts */}
        {successMessage && (
          <div className="mb-4 p-4 bg-green-50 border border-green-200 rounded-lg text-green-800 flex items-center">
            <CheckCircle className="w-5 h-5 mr-3" />
            {successMessage}
          </div>
        )}
        {errorMessage && (
          <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg text-red-800 flex items-center">
            <AlertCircle className="w-5 h-5 mr-3" />
            {errorMessage}
          </div>
        )}

        {/* Tabs */}
        <div className="mb-6 border-b border-gray-200">
          <div className="flex space-x-8">
            <button
              onClick={() => setActiveTab('book')}
              className={`pb-4 font-semibold border-b-2 transition ${activeTab === 'book'
                ? 'border-logy-blue text-logy-blue'
                : 'border-transparent text-logy-gray hover:text-gray-900'
                }`}
            >
              Book New Slot
            </button>
            <button
              onClick={() => setActiveTab('bookings')}
              className={`pb-4 font-semibold border-b-2 transition ${activeTab === 'bookings'
                ? 'border-logy-blue text-logy-blue'
                : 'border-transparent text-logy-gray hover:text-gray-900'
                }`}
            >
              My Bookings
            </button>
          </div>
        </div>

        {/* Book Tab */}
        {activeTab === 'book' && (
          <div className="bg-white rounded-lg shadow p-6 mb-8">
            <form onSubmit={handleBookSlot} className="space-y-6">
              {/* Dock Selection */}
              <div>
                <label className="block text-sm font-semibold text-gray-900 mb-2">Select Dock *</label>
                <select
                  value={selectedDock}
                  onChange={e => setSelectedDock(e.target.value)}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-logy-blue focus:border-transparent"
                >
                  <option value="">Choose a dock</option>
                  {docks.map(dock => (
                    <option key={dock.id} value={dock.id}>
                      {dock.name} - {dock.city} ({dock.available_slots || 0} slots available)
                    </option>
                  ))}
                </select>
              </div>

              {/* Booking Type */}
              <div>
                <label className="block text-sm font-semibold text-gray-900 mb-2">Booking Type *</label>
                <div className="grid grid-cols-2 gap-4">
                  {(['LOADING', 'UNLOADING'] as const).map(type => (
                    <button
                      key={type}
                      type="button"
                      onClick={() => setBookingType(type)}
                      className={`p-4 border-2 rounded-lg font-semibold transition ${bookingType === type
                        ? 'border-logy-blue bg-blue-50 text-logy-blue'
                        : 'border-gray-200 text-logy-gray hover:border-gray-300'
                        }`}
                    >
                      <Truck className="w-5 h-5 mx-auto mb-2" />
                      {type}
                    </button>
                  ))}
                </div>
              </div>

              {/* Date & Time */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-900 mb-2">Date *</label>
                  <div className="relative">
                    <Calendar className="w-5 h-5 absolute left-3 top-3 text-logy-gray" />
                    <input
                      type="date"
                      value={selectedDate}
                      onChange={e => setSelectedDate(e.target.value)}
                      className="w-full px-4 py-3 pl-10 border border-gray-300 rounded-lg focus:ring-2 focus:ring-logy-blue focus:border-transparent"
                      min={new Date().toISOString().split('T')[0]}
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-900 mb-2">Time Slot *</label>
                  <div className="relative">
                    <Clock className="w-5 h-5 absolute left-3 top-3 text-logy-gray" />
                    <select
                      value={selectedTime}
                      onChange={e => setSelectedTime(e.target.value)}
                      className="w-full px-4 py-3 pl-10 border border-gray-300 rounded-lg focus:ring-2 focus:ring-logy-blue focus:border-transparent"
                    >
                      <option value="">Select time</option>
                      {timeSlots.map(time => (
                        <option key={time} value={time}>
                          {time}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* Duration */}
              <div>
                <label className="block text-sm font-semibold text-gray-900 mb-2">Duration (minutes) *</label>
                <select
                  value={duration}
                  onChange={e => setDuration(parseInt(e.target.value))}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-logy-blue focus:border-transparent"
                >
                  {durations.map(d => (
                    <option key={d} value={d}>
                      {d} minutes
                    </option>
                  ))}
                </select>
              </div>

              {/* Optional Fields */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-900 mb-2">Truck (Optional)</label>
                  <select
                    value={truckId}
                    onChange={e => setTruckId(e.target.value)}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-logy-blue focus:border-transparent"
                  >
                    <option value="">Select truck</option>
                    {trucks.map(truck => (
                      <option key={truck.id} value={truck.id}>
                        {truck.registration_number}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-900 mb-2">Shipment ID (Optional)</label>
                  <input
                    type="text"
                    value={shipmentId}
                    onChange={e => setShipmentId(e.target.value)}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-logy-blue focus:border-transparent"
                    placeholder="Shipment ID"
                  />
                </div>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-logy-blue text-white font-semibold py-3 rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition"
              >
                {loading ? 'Booking...' : 'Book Slot'}
              </button>
            </form>
          </div>
        )}

        {/* Bookings Tab */}
        {activeTab === 'bookings' && (
          <div>
            {loading ? (
              <div className="text-center py-8">Loading bookings...</div>
            ) : bookings.length === 0 ? (
              <div className="bg-white rounded-lg shadow p-8 text-center">
                <Calendar className="w-12 h-12 text-logy-gray mx-auto mb-4" />
                <p className="text-logy-gray">No bookings yet</p>
              </div>
            ) : (
              <div className="space-y-4">
                {bookings.map(booking => (
                  <div
                    key={booking.id}
                    className="bg-white rounded-lg shadow hover:shadow-md transition p-6"
                  >
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <h3 className="font-semibold text-gray-900">{booking.dock_name}</h3>
                        <p className="text-sm text-logy-gray">{booking.booking_type}</p>
                      </div>
                      <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(booking.status)}`}>
                        {booking.status.charAt(0).toUpperCase() + booking.status.slice(1)}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4 text-sm">
                      <div>
                        <p className="text-logy-gray">Date</p>
                        <p className="font-semibold text-gray-900">
                          {new Date(booking.booking_date).toLocaleDateString()}
                        </p>
                      </div>
                      <div>
                        <p className="text-logy-gray">Time</p>
                        <p className="font-semibold text-gray-900">{booking.booking_time}</p>
                      </div>
                      <div>
                        <p className="text-logy-gray">Duration</p>
                        <p className="font-semibold text-gray-900">{booking.duration} min</p>
                      </div>
                      <div>
                        <p className="text-logy-gray">Truck</p>
                        <p className="font-semibold text-gray-900">{booking.truck_id || '-'}</p>
                      </div>
                    </div>

                    {booking.status === 'booked' && (
                      <button
                        onClick={() => handleCancelBooking(booking.id)}
                        className="text-logy-red hover:text-red-700 font-semibold text-sm flex items-center"
                      >
                        <X className="w-4 h-4 mr-2" />
                        Cancel Booking
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default DockSlotBookingPage;
