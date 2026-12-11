"use client";
import React, { useState } from "react";

const AddCategoryForm = ({ onBack, onAdd }) => {
  const [name, setName] = useState("");
  const [error, setError] = useState(null);
  const [validationErrors, setValidationErrors] = useState({});
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setValidationErrors({});

    // Client-side validation
    if (!name.trim()) {
      setError("Category name is required.");
      return;
    }

    if (name.trim().length < 2) {
      setError("Category name must be at least 2 characters long.");
      return;
    }

    try {
      setLoading(true);
      
      const token = localStorage.getItem("auth_token");
      
      if (!token) {
        throw new Error("Authentication token not found. Please log in again.");
      }

      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/categories`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`,
          "Accept": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({ 
          name: name.trim()
        }),
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        
        // Handle Laravel validation errors (422 status)
        if (res.status === 422 && errorData.errors) {
          setValidationErrors(errorData.errors);
          
          // Display the first error for name field if it exists
          if (errorData.errors.name && errorData.errors.name.length > 0) {
            setError(errorData.errors.name[0]);
          } else {
            setError("Validation failed. Please check your input.");
          }
          return;
        }
        
        // Handle other errors
        throw new Error(errorData.message || `Failed to create category (${res.status})`);
      }

      const data = await res.json();
      console.log("New category response:", data);
      
      // Handle different API response structures
      const categoryData = data.category || data.data || data;
      
      // Ensure we have the category with proper structure
      const newCategory = {
        id: categoryData.id || Date.now(), // Fallback ID
        name: name.trim(),
        created_at: categoryData.created_at || categoryData.createdAt || new Date().toISOString(),
        updated_at: categoryData.updated_at || categoryData.updatedAt || new Date().toISOString(),
        ...categoryData
      };
      
      console.log("Processed new category:", newCategory);
      
      // Call the onAdd callback with the new category
      onAdd(newCategory);
      
    } catch (error) {
      console.error("Error creating category:", error);
      setError(error.message || "An error occurred while creating the category.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-4">
      <div className="max-w-2xl mx-auto">
        <div className="surface p-5 sm:p-6">
          <div className="flex items-center justify-between mb-6">
            <h1 className="page-title">Add New Category</h1>
            <button
              onClick={onBack}
              className="icon-btn text-xl font-bold"
              disabled={loading}
            >
              ×
            </button>
          </div>
          
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="name" className="field-label">
                Category Name *
              </label>
              <input
                type="text"
                id="name"
                placeholder="Enter category name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className={`field ${
                  validationErrors.name ? 'border-red-500 focus:border-red-500' : 'border-gray-300 focus:border-primary'
                }`}
                required
                disabled={loading}
                maxLength={100}
              />
              {validationErrors.name && (
                <p className="text-red-500 text-sm mt-1">{validationErrors.name[0]}</p>
              )}
              <p className="text-xs text-gray-500 mt-1">
                {name.length}/100 characters
              </p>
            </div>

            {/* Error Message */}
            {error && (
              <div className="rounded-xl border border-red-200 bg-red-50 p-3">
                <p className="text-red-600 text-sm">{error}</p>
                {error.includes("already been taken") && (
                  <p className="text-red-500 text-xs mt-1">
                    Try a different category name or check if this category already exists.
                  </p>
                )}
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
                disabled={loading || !name.trim()}
              >
                {loading ? (
                  <>
                    <span className="inline-block animate-spin rounded-full h-4 w-4 border-2 border-secondary border-t-transparent mr-2"></span>
                    Adding...
                  </>
                ) : (
                  "Add Category"
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default AddCategoryForm;