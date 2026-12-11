"use client";

import React, { useState, useEffect } from "react";
import CounterInput from "./CounterInput";
import { useAuth } from "../context/AuthContext";
import { useRouter } from "next/navigation";
import { HiArrowLeft, HiLocationMarker } from "react-icons/hi";

const DrinkDetails = ({ drink, onBack }) => {
  const [quantity, setQuantity] = useState(1);
  const [selectedSize, setSelectedSize] = useState(null);
  const [selectedToppings, setSelectedToppings] = useState([]);
  const [selectedSugarLevel, setSelectedSugarLevel] = useState("100%");
  const [canOrder, setCanOrder] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [locationLoading, setLocationLoading] = useState(false);
  const [locationChecked, setLocationChecked] = useState(false);
  const { user } = useAuth();
  const router = useRouter();

  // Sugar level options
  const sugarLevels = [
    { value: "0%", label: "No Sugar", description: "Perfect for health-conscious choices" },
    { value: "25%", label: "Light Sweet", description: "Just a hint of sweetness" },
    { value: "50%", label: "Half Sweet", description: "Balanced and refreshing" },
    { value: "75%", label: "Less Sweet", description: "Mildly sweet taste" },
    { value: "100%", label: "Regular", description: "Full sweetness as intended" }
  ];

  // Initialize with first available size
  useEffect(() => {
    if (drink.sizes && drink.sizes.length > 0) {
      setSelectedSize(drink.sizes[0]);
    }
  }, [drink]);

  // Check user location when component mounts
  useEffect(() => {
    const checkLocation = async () => {
      setErrorMessage("");
      setLocationLoading(true);

      if (!user) {
        setErrorMessage("You need to be logged in to place an order.");
        setLocationLoading(false);
        return;
      }

      try {
        // Check if geolocation is supported
        if (!navigator.geolocation) {
          setErrorMessage("Geolocation is not supported by this browser.");
          setCanOrder(false);
          setLocationLoading(false);
          return;
        }

        // Get user's current position
        navigator.geolocation.getCurrentPosition(
          async (position) => {
            const { latitude, longitude } = position.coords;
            
            try {
              // Send location to your API for verification
              const response = await fetch('/shop-location/api/location', {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                },
                body: JSON.stringify({ latitude, longitude })
              });

              const data = await response.json();
              
              if (data.status === 'success') {
                setCanOrder(true);
                setLocationChecked(true);
              } else {
                setCanOrder(false);
                setErrorMessage(data.message || "You are too far from the shop to place an order.");
              }
            } catch (error) {
              console.error('Location verification error:', error);
              setErrorMessage("Failed to verify location. Please try again.");
              setCanOrder(false);
            } finally {
              setLocationLoading(false);
            }
          },
          (error) => {
            console.error('Geolocation error:', error);
            let message = "Unable to get your location. ";
            
            switch(error.code) {
              case error.PERMISSION_DENIED:
                message += "Please allow location access to place an order.";
                break;
              case error.POSITION_UNAVAILABLE:
                message += "Location information is unavailable.";
                break;
              case error.TIMEOUT:
                message += "Location request timed out.";
                break;
              default:
                message += "An unknown error occurred.";
                break;
            }
            
            setErrorMessage(message);
            setCanOrder(false);
            setLocationLoading(false);
          },
          {
            enableHighAccuracy: true,
            timeout: 10000,
            maximumAge: 300000 // 5 minutes
          }
        );
      } catch (error) {
        console.error('Location check error:', error);
        setErrorMessage("Failed to check location. Please try again.");
        setCanOrder(false);
        setLocationLoading(false);
      }
    };

    checkLocation();
  }, [user]);

  // Manual location check function
  const recheckLocation = () => {
    setLocationChecked(false);
    setCanOrder(false);
    setErrorMessage("");
    
    // Re-run the location check
    const checkLocation = async () => {
      setLocationLoading(true);

      try {
        navigator.geolocation.getCurrentPosition(
          async (position) => {
            const { latitude, longitude } = position.coords;
            
            try {
              const response = await fetch('/shop-location/api/location', {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                },
                body: JSON.stringify({ latitude, longitude })
              });

              const data = await response.json();
              
              if (data.status === 'success') {
                setCanOrder(true);
                setLocationChecked(true);
                setSuccessMessage("Location verified! You can now place orders.");
                setTimeout(() => setSuccessMessage(""), 3000);
              } else {
                setCanOrder(false);
                setErrorMessage(data.message || "You are too far from the shop to place an order.");
              }
            } catch (error) {
              console.error('Location verification error:', error);
              setErrorMessage("Failed to verify location. Please try again.");
              setCanOrder(false);
            } finally {
              setLocationLoading(false);
            }
          },
          (error) => {
            console.error('Geolocation error:', error);
            setErrorMessage("Unable to get your location. Please allow location access.");
            setCanOrder(false);
            setLocationLoading(false);
          },
          {
            enableHighAccuracy: true,
            timeout: 10000,
            maximumAge: 0 // Force fresh location
          }
        );
      } catch (error) {
        console.error('Location recheck error:', error);
        setErrorMessage("Failed to check location. Please try again.");
        setCanOrder(false);
        setLocationLoading(false);
      }
    };

    checkLocation();
  };

  const handlePlaceOrder = async () => {
    if (!user) {
      router.push("/sign-in");
      return;
    }

    if (!canOrder) {
      setErrorMessage("Please verify your location first or move closer to the shop.");
      return;
    }

    if (!selectedSize) {
      setErrorMessage("Please select a size.");
      return;
    }

    setLoading(true);
    try {
      // Get session data from localStorage (only for guests)
      const sessionId = user?.role === 'guest' ? localStorage.getItem("session_id") : null;
      const tableNumber = user?.role === 'guest' ? localStorage.getItem("table_number") : null;
      
      console.log("Session data:", { sessionId, tableNumber, userRole: user?.role });
      
      // Format order data according to your Laravel API structure
      const orderData = {
        items: [{
          product_size_id: selectedSize.id,
          quantity: quantity,
          sugar_level: selectedSugarLevel,
          toppings: selectedToppings.map(topping => ({
            topping_id: topping.topping.id
          }))
        }]
      };

      // Add session data for guest users with proper validation
      if (user?.role === 'guest') {
        if (!sessionId || !tableNumber) {
          setErrorMessage("Session information is missing. Please refresh and try again.");
          return;
        }
        orderData.session_id = sessionId;
        orderData.table_number = tableNumber;
        orderData.customer_name = user.name || "Guest Customer";
      }
      
      console.log("Sending order data:", orderData);
      
      // Send to your Laravel API
      const token = localStorage.getItem("auth_token");
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/orders`, {
        method: 'POST',
        headers: {
          'Authorization': token ? `Bearer ${token}` : '',
          'Accept': 'application/json',
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify(orderData)
      });

      if (!response.ok) {
        const errorData = await response.json();
        console.error("Order API error:", errorData);
        throw new Error(errorData.message || 'Failed to place order');
      }

      const result = await response.json();
      console.log("Order response:", result);
      
      setSuccessMessage("Order placed successfully!");
      
      // Redirect to order success page with order ID
      setTimeout(() => {
        router.push(`/OrderSuc?orderId=${result.order.id}&status=${result.order.order_status}`);
      }, 1500);
      
    } catch (error) {
      console.error("Order error:", error);
      setErrorMessage(error.message || "Failed to place order. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleSizeSelect = (size) => {
    setSelectedSize(size);
  };

  const handleToppingToggle = (topping) => {
    setSelectedToppings(prev => {
      const isSelected = prev.some(t => t.id === topping.id);
      if (isSelected) {
        return prev.filter(t => t.id !== topping.id);
      } else {
        return [...prev, topping];
      }
    });
  };

  const handleSugarLevelSelect = (level) => {
    setSelectedSugarLevel(level);
  };

  const calculateTotalPrice = () => {
    let total = selectedSize ? parseFloat(selectedSize.price) : parseFloat(drink.price);
    
    selectedToppings.forEach(topping => {
      total += parseFloat(topping.price);
    });
    
    return (total * quantity).toFixed(2);
  };

  const orderDisabled = loading || !selectedSize || !drink.isAvailable || !canOrder;

  return (
    <div className="fixed inset-0 flex flex-col overflow-hidden bg-gray-50">
      {/* Header */}
      <div className="relative bg-primary text-secondary">
        <div className="mx-auto flex max-w-2xl items-center justify-between p-4 pt-10">
          <button
            onClick={onBack}
            aria-label="Back to menu"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-white/40 transition-colors duration-200 hover:bg-white/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary"
          >
            <HiArrowLeft className="h-6 w-6" />
          </button>
          
          <h1 className="mx-4 flex-1 truncate text-center text-xl font-bold">
            {drink.title}
          </h1>
          
          <div className="h-10 w-10"></div>
        </div>
      </div>

      {/* Scrollable Content */}
      <div className="flex-1 overflow-y-auto">
        {/* Product Image */}
        <div className="relative bg-primary pb-10">
          <div className="flex justify-center px-8">
            <div className="relative">
              <img
                src={drink.image || "/default-drink.jpg"}
                alt={drink.title}
                className="h-56 w-56 rounded-3xl border-4 border-white object-cover shadow-xl"
                onError={(e) => {
                  if (e.target.src !== `${window.location.origin}/default-drink.jpg`) {
                    e.target.src = "/default-drink.jpg";
                  }
                }}
              />
              {!drink.isAvailable && (
                <div className="absolute inset-0 flex items-center justify-center rounded-3xl bg-black/60">
                  <span className="rounded-full bg-white px-4 py-2 text-sm font-semibold text-gray-800">
                    Currently Unavailable
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Product Details */}
        <div className="relative z-10 -mt-6 rounded-t-3xl bg-gray-50">
        <div className="mx-auto max-w-2xl space-y-7 px-5 pb-8 pt-6">

          {/* Location Status */}
          <div aria-live="polite">
            {locationLoading ? (
              <div className="flex items-center rounded-2xl border border-blue-200 bg-blue-50 p-4">
                <div className="mr-3 h-5 w-5 animate-spin rounded-full border-2 border-blue-500 border-t-transparent"></div>
                <p className="font-medium text-blue-700">Checking your location...</p>
              </div>
            ) : locationChecked && canOrder ? (
              <div className="flex items-center rounded-2xl border border-green-200 bg-green-50 p-4">
                <HiLocationMarker className="mr-2 h-5 w-5 text-green-600" />
                <p className="font-medium text-green-700">Location verified ✓</p>
              </div>
            ) : (
              <div className="flex items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 p-4">
                <div className="flex items-center">
                  <HiLocationMarker className="mr-2 h-5 w-5 flex-shrink-0 text-red-600" />
                  <p className="font-medium text-red-700">Location required</p>
                </div>
                <button
                  onClick={recheckLocation}
                  disabled={locationLoading}
                  className="btn flex-shrink-0 bg-red-100 text-red-700 hover:bg-red-200"
                >
                  {locationLoading ? 'Checking...' : 'Check Location'}
                </button>
              </div>
            )}
          </div>

          {/* Size Selection */}
          {drink.sizes && drink.sizes.length > 0 && (
            <section className="space-y-3">
              <h3 className="section-title">Choose Size</h3>
              <div className="grid grid-cols-1 gap-3" role="radiogroup" aria-label="Size">
                {drink.sizes.map((size, index) => (
                  <button
                    key={index}
                    role="radio"
                    aria-checked={selectedSize?.id === size.id}
                    onClick={() => handleSizeSelect(size)}
                    className={`option-tile ${selectedSize?.id === size.id ? 'option-tile-active' : ''}`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <span className="font-semibold capitalize text-gray-900">
                          {size.size}
                        </span>
                        <p className="mt-1 text-sm text-gray-500">
                          Perfect for {size.size === 'small' ? 'a quick boost' : size.size === 'medium' ? 'regular enjoyment' : 'sharing or extra energy'}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-lg font-bold text-secondary">
                          ${parseFloat(size.price).toFixed(2)}
                        </span>
                        <span className={`flex h-6 w-6 items-center justify-center rounded-full border-2 transition-all duration-200 ${
                          selectedSize?.id === size.id ? 'border-primary bg-primary' : 'border-gray-300'
                        }`}>
                          {selectedSize?.id === size.id && (
                            <svg className="h-4 w-4 text-secondary" fill="currentColor" viewBox="0 0 20 20" aria-hidden="true">
                              <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                            </svg>
                          )}
                        </span>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* Sugar Level Selection */}
          <section className="space-y-3">
            <h3 className="section-title">Sugar Level</h3>
            <div className="grid grid-cols-1 gap-3" role="radiogroup" aria-label="Sugar level">
              {sugarLevels.map((level, index) => (
                <button
                  key={index}
                  role="radio"
                  aria-checked={selectedSugarLevel === level.value}
                  onClick={() => handleSugarLevelSelect(level.value)}
                  className={`option-tile ${selectedSugarLevel === level.value ? 'option-tile-active' : ''}`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <span className="font-semibold text-gray-900">
                        {level.label} <span className="font-normal text-gray-500">({level.value})</span>
                      </span>
                      <p className="mt-1 text-sm text-gray-500">
                        {level.description}
                      </p>
                    </div>
                    <span className={`flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full border-2 transition-all duration-200 ${
                      selectedSugarLevel === level.value ? 'border-primary bg-primary' : 'border-gray-300'
                    }`}>
                      {selectedSugarLevel === level.value && (
                        <svg className="h-4 w-4 text-secondary" fill="currentColor" viewBox="0 0 20 20" aria-hidden="true">
                              <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                            </svg>
                      )}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </section>

          {/* Toppings Selection */}
          {drink.toppings && drink.toppings.length > 0 && (
            <section className="space-y-3">
              <h3 className="section-title">
                Add Toppings <span className="text-sm font-medium text-gray-400">(optional)</span>
              </h3>
              <div className="grid grid-cols-1 gap-3">
                {drink.toppings.map((toppingItem, index) => {
                  const isSelected = selectedToppings.some(t => t.id === toppingItem.id);
                  return (
                    <button
                      key={index}
                      role="checkbox"
                      aria-checked={isSelected}
                      onClick={() => handleToppingToggle(toppingItem)}
                      className={`option-tile ${isSelected ? 'option-tile-active' : ''}`}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div>
                          <span className="font-semibold text-gray-900">
                            {toppingItem.topping.name}
                          </span>
                          <p className="mt-1 text-sm text-gray-500">
                            Add extra flavor to your drink
                          </p>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="font-bold text-secondary">
                            +${parseFloat(toppingItem.price).toFixed(2)}
                          </span>
                          <span className={`flex h-6 w-6 items-center justify-center rounded-md border-2 transition-all duration-200 ${
                            isSelected 
                              ? 'border-primary bg-primary' 
                              : 'border-gray-300'
                          }`}>
                            {isSelected && (
                              <svg className="h-4 w-4 text-secondary" fill="currentColor" viewBox="0 0 20 20" aria-hidden="true">
                              <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                            </svg>
                            )}
                          </span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {/* Error/Success Messages */}
          {errorMessage && (
            <div className="rounded-2xl border border-red-200 bg-red-50 p-4" role="alert">
              <p className="font-medium text-red-700">{errorMessage}</p>
            </div>
          )}
          {successMessage && (
            <div className="rounded-2xl border border-green-200 bg-green-50 p-4" role="status">
              <p className="font-medium text-green-700">{successMessage}</p>
            </div>
          )}
        </div>
        </div>
      </div>

      {/* Fixed Bottom Bar */}
      <div className="border-t border-gray-100 bg-white shadow-[0_-4px_16px_rgba(0,0,0,0.06)]">
        <div className="mx-auto max-w-2xl space-y-4 p-5">
          {/* Quantity and Total */}
          <div className="flex items-center justify-between">
            <div>
              <span className="text-sm text-gray-500">Total Price</span>
              <div className="text-2xl font-bold text-secondary">
                ${calculateTotalPrice()}
              </div>
              <div className="mt-0.5 text-xs text-gray-400">
                Sugar: {sugarLevels.find(level => level.value === selectedSugarLevel)?.label}
              </div>
            </div>
            
            <div className="flex items-center gap-3">
              <span className="text-sm text-gray-500">Quantity</span>
              <CounterInput value={quantity} onChange={setQuantity} />
            </div>
          </div>

          {/* Place Order Button */}
          <button
            onClick={handlePlaceOrder}
            disabled={orderDisabled}
            className={`btn btn-lg w-full text-lg font-bold ${
              orderDisabled
                ? 'bg-gray-200 text-gray-500 disabled:opacity-100'
                : 'bg-primary text-secondary shadow-lg hover:bg-primary-dark hover:shadow-xl active:scale-[0.98]'
            }`}
          >
            {loading ? (
              <>
                <span className="h-5 w-5 animate-spin rounded-full border-2 border-gray-500 border-t-transparent"></span>
                Placing Order...
              </>
            ) : !selectedSize ? (
              'Please Select a Size'
            ) : !drink.isAvailable ? (
              'Currently Unavailable'
            ) : !canOrder ? (
              'Location Required'
            ) : (
              'Place Order'
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default DrinkDetails;
