import React, { useState, useEffect } from 'react';
import { Calendar, Clock, MapPin, AlertCircle, CheckCircle, XCircle } from 'lucide-react';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

interface PickupRequest {
  id: string;
  address: string;
  city: string;
  pincode: string;
  scheduled_time: string;
  time_slot: string;
  status: 'pending' | 'confirmed' | 'completed' | 'cancelled';
  shipment_id?: string;
  driver?: string;
}

const PickupSchedulingPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'schedule' | 'history'>('schedule');
  const [pickups, setPickups] = useState<PickupRequest[]>([]);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    pickup_address: '',
    pickup_city: '',
    pickup_state: '',
    pickup_pincode: '',
    requested_date: '',
    requested_time_slot: 'MORNING'
  });
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const states = [
    'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh',
    'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jharkhand',
    'Karnataka', 'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur',
    'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Punjab',
    'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura',
    'Uttar Pradesh', 'Uttarakhand', 'West Bengal', 'Delhi'
  ];

  const timeSlots = [
    { value: 'MORNING', label: '9:00 AM - 12:00 PM' },
    { value: 'AFTERNOON', label: '1:00 PM - 4:00 PM' },
    { value: 'EVENING', label: '5:00 PM - 8:00 PM' }
  ];

  useEffect(() => {
    fetchMyPickups();
  }, [activeTab]);

  const fetchMyPickups = async () => {
    setLoading(true);
    try {
      const response = await fetch(`${API_URL}/api/pickup/my-pickups`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('logyship_token') || ''}`
        }
      });
      const data = await response.json();
      setPickups(data.pickups || []);
    } catch (error) {
      console.error('Error fetching pickups:', error);
      setErrorMessage('Failed to load pickups');
    } finally {
      setLoading(false);
    }
  };

  const handleSchedulePickup = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');

    if (!formData.pickup_address || !formData.pickup_city || !formData.pickup_state || !formData.pickup_pincode) {
      setErrorMessage('Please fill all fields');
      return;
    }

    if (!formData.requested_date) {
      setErrorMessage('Please select a date');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(`${API_URL}/api/pickup/request-pickup`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('logyship_token') || ''}`
        },
        body: JSON.stringify(formData)
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to schedule pickup');
      }
      setSuccessMessage('Pickup scheduled successfully!');
      setFormData({
        pickup_address: '',
        pickup_city: '',
        pickup_state: '',
        pickup_pincode: '',
        requested_date: '',
        requested_time_slot: 'MORNING'
      });
      setTimeout(() => {
        setActiveTab('history');
        fetchMyPickups();
      }, 2000);
    } catch (error: unknown) {
      const err = error as { response?: { data?: { error?: string } } } | Error;
      if (err && 'response' in err) {
        setErrorMessage((err.response?.data?.error) || 'Failed to schedule pickup');
      } else {
        setErrorMessage('Failed to schedule pickup');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleCancelPickup = async (pickupId: string) => {
    if (!window.confirm('Are you sure you want to cancel this pickup?')) return;

    try {
      const response = await fetch(`${API_URL}/api/pickup/pickups/${pickupId}/cancel`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('logyship_token') || ''}`
        }
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to cancel pickup');
      }
      setSuccessMessage('Pickup cancelled');
      fetchMyPickups();
    } catch (error: unknown) {
      const err = error as { response?: { data?: { error?: string } } } | Error;
      if (err && 'response' in err) {
        setErrorMessage((err.response?.data?.error) || 'Failed to cancel pickup');
      } else {
        setErrorMessage('Failed to cancel pickup');
      }
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed':
        return <CheckCircle className="w-5 h-5 text-logy-green" />;
      case 'cancelled':
        return <XCircle className="w-5 h-5 text-logy-red" />;
      case 'confirmed':
        return <Calendar className="w-5 h-5 text-logy-blue" />;
      default:
        return <AlertCircle className="w-5 h-5 text-logy-yellow" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'bg-green-100 text-green-800';
      case 'cancelled':
        return 'bg-red-100 text-red-800';
      case 'confirmed':
        return 'bg-blue-100 text-blue-800';
      default:
        return 'bg-yellow-100 text-yellow-800';
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-6xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Pickup Scheduling</h1>
          <p className="text-logy-gray">Schedule door-step pickups for your shipments</p>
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
              onClick={() => setActiveTab('schedule')}
              className={`pb-4 font-semibold border-b-2 transition ${activeTab === 'schedule'
                  ? 'border-logy-blue text-logy-blue'
                  : 'border-transparent text-logy-gray hover:text-gray-900'
                }`}
            >
              Schedule New Pickup
            </button>
            <button
              onClick={() => setActiveTab('history')}
              className={`pb-4 font-semibold border-b-2 transition ${activeTab === 'history'
                  ? 'border-logy-blue text-logy-blue'
                  : 'border-transparent text-logy-gray hover:text-gray-900'
                }`}
            >
              Pickup History
            </button>
          </div>
        </div>

        {/* Schedule Tab */}
        {activeTab === 'schedule' && (
          <div className="bg-white rounded-lg shadow p-6 mb-8">
            <form onSubmit={handleSchedulePickup} className="space-y-6">
              {/* Address */}
              <div>
                <label className="block text-sm font-semibold text-gray-900 mb-2">Pickup Address</label>
                <textarea
                  value={formData.pickup_address}
                  onChange={e => setFormData({ ...formData, pickup_address: e.target.value })}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-logy-blue focus:border-transparent"
                  placeholder="Enter your complete pickup address"
                  rows={3}
                />
              </div>

              {/* City, State, Pincode */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-900 mb-2">City</label>
                  <input
                    type="text"
                    value={formData.pickup_city}
                    onChange={e => setFormData({ ...formData, pickup_city: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-logy-blue focus:border-transparent"
                    placeholder="City name"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-900 mb-2">State</label>
                  <select
                    value={formData.pickup_state}
                    onChange={e => setFormData({ ...formData, pickup_state: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-logy-blue focus:border-transparent"
                  >
                    <option value="">Select State</option>
                    {states.map(state => (
                      <option key={state} value={state}>
                        {state}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-900 mb-2">Pincode</label>
                  <input
                    type="text"
                    value={formData.pickup_pincode}
                    onChange={e => setFormData({ ...formData, pickup_pincode: e.target.value.slice(0, 6) })}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-logy-blue focus:border-transparent"
                    placeholder="6-digit pincode"
                    maxLength={6}
                  />
                </div>
              </div>

              {/* Date and Time */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-900 mb-2">Preferred Date</label>
                  <div className="relative">
                    <Calendar className="w-5 h-5 absolute left-3 top-3 text-logy-gray" />
                    <input
                      type="date"
                      value={formData.requested_date}
                      onChange={e => setFormData({ ...formData, requested_date: e.target.value })}
                      className="w-full px-4 py-3 pl-10 border border-gray-300 rounded-lg focus:ring-2 focus:ring-logy-blue focus:border-transparent"
                      min={new Date().toISOString().split('T')[0]}
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-900 mb-2">Time Slot</label>
                  <div className="relative">
                    <Clock className="w-5 h-5 absolute left-3 top-3 text-logy-gray" />
                    <select
                      value={formData.requested_time_slot}
                      onChange={e => setFormData({ ...formData, requested_time_slot: e.target.value })}
                      className="w-full px-4 py-3 pl-10 border border-gray-300 rounded-lg focus:ring-2 focus:ring-logy-blue focus:border-transparent"
                    >
                      {timeSlots.map(slot => (
                        <option key={slot.value} value={slot.value}>
                          {slot.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-logy-blue text-white font-semibold py-3 rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition"
              >
                {loading ? 'Scheduling...' : 'Schedule Pickup'}
              </button>
            </form>
          </div>
        )}

        {/* History Tab */}
        {activeTab === 'history' && (
          <div>
            {loading ? (
              <div className="text-center py-8">Loading pickups...</div>
            ) : pickups.length === 0 ? (
              <div className="bg-white rounded-lg shadow p-8 text-center">
                <MapPin className="w-12 h-12 text-logy-gray mx-auto mb-4" />
                <p className="text-logy-gray">No pickups scheduled yet</p>
              </div>
            ) : (
              <div className="space-y-4">
                {pickups.map(pickup => (
                  <div
                    key={pickup.id}
                    className="bg-white rounded-lg shadow hover:shadow-md transition p-6"
                  >
                    <div className="flex justify-between items-start mb-4">
                      <div className="flex items-start space-x-4">
                        {getStatusIcon(pickup.status)}
                        <div>
                          <h3 className="font-semibold text-gray-900">{pickup.address}</h3>
                          <p className="text-sm text-logy-gray">
                            {pickup.city}, {pickup.pincode}
                          </p>
                        </div>
                      </div>
                      <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(pickup.status)}`}>
                        {pickup.status.charAt(0).toUpperCase() + pickup.status.slice(1)}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4 text-sm">
                      <div>
                        <p className="text-logy-gray">Scheduled Date</p>
                        <p className="font-semibold text-gray-900">
                          {new Date(pickup.scheduled_time).toLocaleDateString()}
                        </p>
                      </div>
                      <div>
                        <p className="text-logy-gray">Time Slot</p>
                        <p className="font-semibold text-gray-900">{pickup.time_slot}</p>
                      </div>
                      <div>
                        <p className="text-logy-gray">Scheduled Time</p>
                        <p className="font-semibold text-gray-900">
                          {new Date(pickup.scheduled_time).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </p>
                      </div>
                      <div>
                        <p className="text-logy-gray">Driver</p>
                        <p className="font-semibold text-gray-900">{pickup.driver || 'Unassigned'}</p>
                      </div>
                    </div>

                    {pickup.status === 'pending' && (
                      <button
                        onClick={() => handleCancelPickup(pickup.id)}
                        className="text-logy-red hover:text-red-700 font-semibold text-sm"
                      >
                        Cancel Pickup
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

export default PickupSchedulingPage;
