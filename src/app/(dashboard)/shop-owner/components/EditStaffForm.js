"use client";
import React, { useState, useEffect } from "react";

const EditStaffForm = ({ staff, onBack, onUpdate }) => {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  // Initialize form with staff data
  useEffect(() => {
    if (staff) {
      setName(staff.name || "");
      setEmail(staff.email || "");
      setPhone(staff.phone || "");
    }
  }, [staff]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    // Client-side validation
    if (!name.trim()) {
      setError("Name is required.");
      return;
    }

    if (!email.trim()) {
      setError("Email is required.");
      return;
    }

    try {
      setLoading(true);
      
      const token = localStorage.getItem("auth_token");
      
      if (!token) {
        throw new Error("Authentication token not found. Please log in again.");
      }

      const updateData = {
        name,
        email,
        phone: phone || null,
      };

      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/shop/staff/${staff.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`,
          "Accept": "application/json",
        },
        credentials: "include",
        body: JSON.stringify(updateData),
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.message || "Failed to update staff member");
      }

      const data = await res.json();
      
      // Call the onUpdate callback with the updated staff member
      onUpdate(data.user);
    } catch (error) {
      console.error("Error updating staff member:", error);
      setError(error.message || "An error occurred while updating the staff member.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-4">
      <div className="max-w-2xl mx-auto">
        <div className="surface p-5 sm:p-6">
          <div className="flex items-center justify-between mb-6">
            <h1 className="page-title">Edit Staff Member</h1>
            <button
              onClick={onBack}
              className="icon-btn text-xl font-bold"
            >
              ×
            </button>
          </div>
          
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label htmlFor="name" className="field-label">
                  Full Name *
                </label>
                <input
                  type="text"
                  id="name"
                  placeholder="Enter full name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="field"
                  required
                  disabled={loading}
                />
              </div>

              <div>
                <label htmlFor="email" className="field-label">
                  Email Address *
                </label>
                <input
                  type="email"
                  id="email"
                  placeholder="Enter email address"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="field"
                  required
                  disabled={loading}
                />
              </div>
            </div>

            <div>
              <label htmlFor="phone" className="field-label">
                Phone Number
              </label>
              <input
                type="text"
                id="phone"
                placeholder="Enter phone number (optional)"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="field"
                disabled={loading}
              />
            </div>
            
            {/* Role display */}
            <div className="p-3 bg-blue-50 rounded-md border border-blue-200">
              <p className="text-sm text-blue-700">
                <span className="font-medium">Role:</span> Staff (cannot be changed)
              </p>
            </div>

            {/* Password change note */}
            <div className="p-3 bg-primary-soft rounded-md border border-primary-light">
              <p className="text-sm text-primary-ink">
                <span className="font-medium">Note:</span> To change password, please contact an administrator.
              </p>
            </div>

            {/* Error Message */}
            {error && (
              <div className="rounded-xl border border-red-200 bg-red-50 p-3">
                <p className="text-red-600 text-sm">{error}</p>
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex justify-end space-x-3 pt-4">
              <button 
                type="button" 
                onClick={onBack}
                className="btn-outline px-6"
                disabled={loading}
              >
                Cancel
              </button>
              <button 
                type="submit" 
                className="btn-primary px-6"
                disabled={loading}
              >
                {loading ? "Updating..." : "Update Staff"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default EditStaffForm;