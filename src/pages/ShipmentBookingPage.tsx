import React, { useState, useEffect } from 'react';
import { MapPin, Package, Truck, IndianRupee, ChevronDown, Clock } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { shipmentsAPI, trucksAPI } from '../services/api';
import Sidebar from '@/components/Sidebar';
import Header from '@/components/Header';

interface Quote {
  service: string;
  weight: number;
  estimatedDays: string;
  price: number;
  discount: number;
}

const ShipmentBookingPage: React.FC = () => {
  const [activeStep, setActiveStep] = useState(1);
  const [pickup, setPickup] = useState({
    address: '',
    city: '',
    state: '',
    pincode: ''
  });
  const [delivery, setDelivery] = useState({
    address: '',
    city: '',
    state: '',
    pincode: ''
  });
  const [item, setItem] = useState({
    weight: 1,
    description: '',
    value: 0,
    quantity: 1
  });
  const [quotes, setQuotes] = useState<Quote[]>([]);
  const [selectedService, setSelectedService] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [showStates, setShowStates] = useState<'pickup' | 'delivery' | null>(null);
  const [availableTrucks, setAvailableTrucks] = useState<any[]>([]);
  const [selectedTruckId, setSelectedTruckId] = useState<string>('');
  const navigate = useNavigate();

  useEffect(() => {
    trucksAPI.getAll({ status: 'available' })
      .then(res => setAvailableTrucks(res.trucks || []))
      .catch(console.error);
  }, []);

  const states = [
    'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh',
    'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jharkhand',
    'Karnataka', 'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur',
    'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Punjab',
    'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura',
    'Uttar Pradesh', 'Uttarakhand', 'West Bengal', 'Delhi'
  ];

  const getShippingQuotes = async () => {
    setLoading(true);
    try {
      // Calculate quotes based on distance and weight
      const mockQuotes: Quote[] = [
        {
          service: 'Express Parcel',
          weight: item.weight,
          estimatedDays: '2-3 days',
          price: Math.max(item.weight * 50, 150),
          discount: 0
        },
        {
          service: 'Standard Parcel',
          weight: item.weight,
          estimatedDays: '4-5 days',
          price: Math.max(item.weight * 35, 100),
          discount: 10
        },
        {
          service: 'Economy Parcel',
          weight: item.weight,
          estimatedDays: '7-10 days',
          price: Math.max(item.weight * 25, 75),
          discount: 20
        }
      ];
      setQuotes(mockQuotes);
    } catch (error) {
      console.error('Error fetching quotes:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleContinue = async () => {
    if (activeStep === 1) {
      // Validate pickup
      if (!pickup.address || !pickup.city || !pickup.state || !pickup.pincode) {
        alert('Please fill all pickup details');
        return;
      }
      setActiveStep(2);
    } else if (activeStep === 2) {
      // Validate delivery
      if (!delivery.address || !delivery.city || !delivery.state || !delivery.pincode) {
        alert('Please fill all delivery details');
        return;
      }
      setActiveStep(3);
    } else if (activeStep === 3) {
      // Validate item
      if (!item.description || item.weight <= 0) {
        alert('Please fill item details');
        return;
      }
      getShippingQuotes();
      setActiveStep(4);
    } else if (activeStep === 4) {
      // Confirm booking
      if (!selectedService) {
        alert('Please select a service');
        return;
      }
      try {
        await shipmentsAPI.create({
          origin: pickup.city,
          destination: delivery.city,
          origin_address: `${pickup.address}, ${pickup.state} - ${pickup.pincode}`,
          destination_address: `${delivery.address}, ${delivery.state} - ${delivery.pincode}`,
          cargo_type: item.description,
          weight_kg: item.weight,
          packages_count: item.quantity,
          truck_id: selectedTruckId || undefined,
        });
        alert('Booking confirmed!');
        navigate('/customer');
      } catch (error: any) {
        alert(error.message || 'Failed to create booking');
      }
    }
  };

  const StateSelector = ({ type }: { type: 'pickup' | 'delivery' }) => {
    const isPickup = type === 'pickup';
    const data = isPickup ? pickup : delivery;
    const setData = isPickup ? setPickup : setDelivery;

    return (
      <div className="relative">
        <button
          onClick={() => setShowStates(showStates === type ? null : type)}
          className="w-full px-4 py-3 border border-gray-300 rounded-lg text-left bg-white hover:border-logy-blue flex items-center justify-between"
        >
          <span className="text-gray-700">{data.state || 'Select State'}</span>
          <ChevronDown className="w-5 h-5 text-logy-gray" />
        </button>
        {showStates === type && (
          <div className="absolute top-full left-0 right-0 mt-2 bg-white border border-gray-300 rounded-lg shadow-lg z-10 max-h-64 overflow-y-auto">
            {states.map(state => (
              <button
                key={state}
                onClick={() => {
                  setData({ ...data, state });
                  setShowStates(null);
                }}
                className="w-full text-left px-4 py-2 hover:bg-blue-50 text-gray-700"
              >
                {state}
              </button>
            ))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="min-h-screen flex bg-background">
      <Sidebar />
      <div className="flex-1 flex flex-col overflow-hidden">
        <Header />

        <main className="flex-1 overflow-y-auto bg-gradient-to-br from-blue-50 to-indigo-100">
          <div className="max-w-4xl mx-auto px-4 py-8">
            {/* Header */}
            <div className="text-center mb-8">
              <h1 className="text-4xl font-bold text-gray-900 mb-2">LogyShip Shipment Booking</h1>
              <p className="text-logy-gray">Fast, Reliable, Affordable Delivery</p>
            </div>

            {/* Progress Steps */}
            <div className="flex justify-between mb-8">
              {[1, 2, 3, 4].map(step => (
                <div key={step} className="flex items-center flex-1">
                  <div
                    className={`w-10 h-10 rounded-full flex items-center justify-center font-bold ${step <= activeStep
                      ? 'bg-logy-blue text-white'
                      : 'bg-gray-200 text-logy-gray'
                      }`}
                  >
                    {step}
                  </div>
                  {step < 4 && (
                    <div
                      className={`flex-1 h-1 mx-2 ${step < activeStep ? 'bg-logy-blue' : 'bg-gray-200'
                        }`}
                    />
                  )}
                </div>
              ))}
            </div>

            {/* Step Labels */}
            <div className="grid grid-cols-4 gap-4 mb-8 text-center text-sm text-logy-gray">
              <div className={activeStep === 1 ? 'text-logy-blue font-bold' : ''}>Pickup</div>
              <div className={activeStep === 2 ? 'text-logy-blue font-bold' : ''}>Delivery</div>
              <div className={activeStep === 3 ? 'text-logy-blue font-bold' : ''}>Item Details</div>
              <div className={activeStep === 4 ? 'text-logy-blue font-bold' : ''}>Quote & Confirm</div>
            </div>

            {/* Main Content */}
            <div className="bg-white rounded-lg shadow-lg p-8 mb-8">
              {/* Step 1: Pickup */}
              {activeStep === 1 && (
                <div>
                  <h2 className="text-2xl font-bold text-gray-900 mb-6 flex items-center">
                    <MapPin className="w-6 h-6 mr-3 text-logy-blue" />
                    Pickup Location
                  </h2>
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Address</label>
                      <textarea
                        value={pickup.address}
                        onChange={e => setPickup({ ...pickup, address: e.target.value })}
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-logy-blue focus:border-transparent"
                        placeholder="Enter complete pickup address"
                        rows={3}
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">City</label>
                        <input
                          type="text"
                          value={pickup.city}
                          onChange={e => setPickup({ ...pickup, city: e.target.value })}
                          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-logy-blue focus:border-transparent"
                          placeholder="City name"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Pincode</label>
                        <input
                          type="text"
                          value={pickup.pincode}
                          onChange={e => setPickup({ ...pickup, pincode: e.target.value })}
                          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-logy-blue focus:border-transparent"
                          placeholder="6-digit pincode"
                          maxLength={6}
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">State</label>
                      <StateSelector type="pickup" />
                    </div>
                  </div>
                </div>
              )}

              {/* Step 2: Delivery */}
              {activeStep === 2 && (
                <div>
                  <h2 className="text-2xl font-bold text-gray-900 mb-6 flex items-center">
                    <Truck className="w-6 h-6 mr-3 text-logy-blue" />
                    Delivery Location
                  </h2>
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Address</label>
                      <textarea
                        value={delivery.address}
                        onChange={e => setDelivery({ ...delivery, address: e.target.value })}
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-logy-blue focus:border-transparent"
                        placeholder="Enter complete delivery address"
                        rows={3}
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">City</label>
                        <input
                          type="text"
                          value={delivery.city}
                          onChange={e => setDelivery({ ...delivery, city: e.target.value })}
                          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-logy-blue focus:border-transparent"
                          placeholder="City name"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Pincode</label>
                        <input
                          type="text"
                          value={delivery.pincode}
                          onChange={e => setDelivery({ ...delivery, pincode: e.target.value })}
                          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-logy-blue focus:border-transparent"
                          placeholder="6-digit pincode"
                          maxLength={6}
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">State</label>
                      <StateSelector type="delivery" />
                    </div>
                  </div>
                </div>
              )}

              {/* Step 3: Item Details */}
              {activeStep === 3 && (
                <div>
                  <h2 className="text-2xl font-bold text-gray-900 mb-6 flex items-center">
                    <Package className="w-6 h-6 mr-3 text-logy-blue" />
                    Item Details
                  </h2>
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Description</label>
                      <input
                        type="text"
                        value={item.description}
                        onChange={e => setItem({ ...item, description: e.target.value })}
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-logy-blue focus:border-transparent"
                        placeholder="e.g., Electronics, Clothing, etc."
                      />
                    </div>
                    <div className="grid grid-cols-3 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Weight (kg)</label>
                        <input
                          type="number"
                          value={item.weight}
                          onChange={e => setItem({ ...item, weight: parseFloat(e.target.value) || 0 })}
                          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-logy-blue focus:border-transparent"
                          min="0.1"
                          step="0.1"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Quantity</label>
                        <input
                          type="number"
                          value={item.quantity}
                          onChange={e => setItem({ ...item, quantity: parseInt(e.target.value) || 1 })}
                          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-logy-blue focus:border-transparent"
                          min="1"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Value (₹)</label>
                        <input
                          type="number"
                          value={item.value}
                          onChange={e => setItem({ ...item, value: parseFloat(e.target.value) || 0 })}
                          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-logy-blue focus:border-transparent"
                          min="0"
                          step="100"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Step 4: Quotes */}
              {activeStep === 4 && (
                <div>
                  <h2 className="text-2xl font-bold text-gray-900 mb-6 flex items-center">
                    <IndianRupee className="w-6 h-6 mr-3 text-logy-blue" />
                    Select Shipping Option
                  </h2>
                  {loading ? (
                    <div className="text-center py-8">Loading quotes...</div>
                  ) : (
                    <div className="space-y-4">
                      {quotes.map((quote, idx) => (
                        <div
                          key={idx}
                          onClick={() => setSelectedService(quote.service)}
                          className={`p-4 border-2 rounded-lg cursor-pointer transition ${selectedService === quote.service
                            ? 'border-logy-blue bg-blue-50'
                            : 'border-gray-200 hover:border-blue-300'
                            }`}
                        >
                          <div className="flex justify-between items-start">
                            <div>
                              <h3 className="font-bold text-gray-900">{quote.service}</h3>
                              <div className="flex items-center text-sm text-logy-gray mt-2">
                                <Clock className="w-4 h-4 mr-2" />
                                {quote.estimatedDays}
                              </div>
                            </div>
                            <div className="text-right">
                              <div className="text-2xl font-bold text-logy-blue">
                                ₹{Math.round(quote.price - (quote.price * quote.discount / 100))}
                              </div>
                              {quote.discount > 0 && (
                                <div className="text-sm text-logy-green font-semibold">
                                  Save ₹{Math.round(quote.price * quote.discount / 100)} ({quote.discount}% OFF)
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      ))}

                      <div className="mt-8 pt-6 border-t border-gray-200">
                        <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center">
                          <Truck className="w-5 h-5 mr-2 text-logy-blue" />
                          Select a Truck (Optional)
                        </h3>
                        <select
                          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-logy-blue focus:border-transparent"
                          value={selectedTruckId}
                          onChange={(e) => setSelectedTruckId(e.target.value)}
                        >
                          <option value="">No preference / Auto-assign</option>
                          {availableTrucks.map(truck => (
                            <option key={truck.id} value={truck.id}>
                              {truck.truck_number} - {truck.make} ({truck.capacity_kg}kg capacity)
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Navigation Buttons */}
            <div className="flex justify-between">
              <button
                onClick={() => setActiveStep(activeStep - 1)}
                disabled={activeStep === 1}
                className="px-6 py-3 bg-gray-200 text-gray-700 rounded-lg font-semibold disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-300"
              >
                Back
              </button>
              <button
                onClick={handleContinue}
                className="px-8 py-3 bg-logy-blue text-white rounded-lg font-semibold hover:bg-blue-700 transition"
              >
                {activeStep === 4 ? 'Confirm Booking' : 'Continue'}
              </button>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};

export default ShipmentBookingPage;
