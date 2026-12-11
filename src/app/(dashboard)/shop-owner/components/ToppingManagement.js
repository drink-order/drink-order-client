"use client";
import React, { useState, useEffect } from "react";
import { HiPlus, HiPencil, HiTrash, HiSparkles } from "react-icons/hi";
import Swal from "sweetalert2";
import {
  PageHeader,
  SearchInput,
  SortSelect,
  TableCard,
  TableSkeleton,
  EmptyState,
  ErrorState,
  DateTimeCell,
  AvailabilityToggle,
} from "../../components/DashboardUI";

const ToppingManagement = () => {
  const [toppings, setToppings] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [sortOption, setSortOption] = useState("ID Ascending");
  const [showForm, setShowForm] = useState(false);
  const [editTopping, setEditTopping] = useState(null);
  const [loading, setLoading] = useState(true); // true so the first paint shows the loading rows, not "no data"
  const [error, setError] = useState(null);
  const [validationErrors, setValidationErrors] = useState({});
  const [formLoading, setFormLoading] = useState(false);
  const [availabilityUpdate, setAvailabilityUpdate] = useState(false);

  // Form state
  const [formData, setFormData] = useState({
    name: "",
    is_available: true
  });

  // Helper function to sort toppings
  const sortToppings = (toppingsArray, sortType) => {
    return [...toppingsArray].sort((a, b) => {
      if (sortType === "ID Ascending") {
        return a.id - b.id;
      } else if (sortType === "ID Descending") {
        return b.id - a.id;
      } else if (sortType === "Name A-Z") {
        return a.name.localeCompare(b.name);
      } else if (sortType === "Name Z-A") {
        return b.name.localeCompare(a.name);
      }
      return 0;
    });
  };

  // Helper function to format date with time
  const formatDateTime = (dateString) => {
    try {
      const date = new Date(dateString);
      return date.toLocaleString('en-US', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
      });
    } catch (error) {
      return 'Invalid Date';
    }
  };

  // Fetch toppings
  useEffect(() => {
    const getToppings = async () => {
      try {
        setLoading(true);
        setError(null);

        const token = localStorage.getItem("auth_token");

        const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/toppings`, {
          headers: {
            Authorization: token ? `Bearer ${token}` : "",
            Accept: "application/json",
            "Content-Type": "application/json",
          },
          credentials: "include",
          cache: "no-store",
        });

        if (!res.ok) {
          if (res.status === 401 || res.status === 403) {
            throw new Error("You don't have permission to view toppings");
          }
          throw new Error("Failed to fetch toppings");
        }

        const data = await res.json();
        console.log("Fetched toppings:", data.toppings);
        
        setToppings(data.toppings || []);
      } catch (error) {
        console.error("Error loading toppings: ", error);
        setError(error.message);
      } finally {
        setLoading(false);
      }
    };

    getToppings();
  }, []);

  const handleSortChange = (e) => {
    setSortOption(e.target.value);
  };

  // Form handlers
  const handleFormChange = (e) => {
    const { name, value, type, checked } = e.target;
    
    // Clear validation error for this field when user starts typing
    if (validationErrors[name]) {
      setValidationErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors[name];
        return newErrors;
      });
    }
    
    setFormData(prev => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const resetForm = () => {
    setFormData({
      name: "",
      is_available: true
    });
    setValidationErrors({});
    setEditTopping(null);
    setShowForm(false);
    setError(null);
  };

  const handleAdd = () => {
    resetForm();
    setShowForm(true);
  };

  const handleEdit = (topping) => {
    setFormData({
      name: topping.name,
      is_available: topping.is_available
    });
    setValidationErrors({});
    setError(null);
    setEditTopping(topping);
    setShowForm(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.name.trim()) {
      setError("Topping name is required");
      return;
    }

    try {
      setFormLoading(true);
      setError(null);
      setValidationErrors({});
      
      const token = localStorage.getItem("auth_token");
      if (!token) {
        throw new Error("Authentication token not found. Please log in again.");
      }

      const url = editTopping 
        ? `${process.env.NEXT_PUBLIC_API_URL}/toppings/${editTopping.id}`
        : `${process.env.NEXT_PUBLIC_API_URL}/toppings`;
      
      const method = editTopping ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: {
          "Authorization": `Bearer ${token}`,
          "Accept": "application/json",
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({
          name: formData.name.trim(),
          is_available: formData.is_available
        }),
      });

      if (!res.ok) {
        const errorData = await res.json();
        
        // Handle Laravel validation errors (422 status)
        if (res.status === 422 && errorData.errors) {
          setValidationErrors(errorData.errors);
          
          // Set primary error message
          if (errorData.errors.name && errorData.errors.name.length > 0) {
            setError(errorData.errors.name[0]);
          } else {
            const errorMessages = Object.values(errorData.errors).flat();
            setError(`Validation failed: ${errorMessages.join(', ')}`);
          }
          return;
        }
        
        // Handle other errors
        if (res.status === 401 || res.status === 403) {
          throw new Error(`You don't have permission to ${editTopping ? 'update' : 'create'} this topping`);
        }
        throw new Error(`Failed to ${editTopping ? 'update' : 'create'} topping: ${res.statusText}`);
      }

      const data = await res.json();
      
      if (editTopping) {
        // Update existing topping
        const updatedToppings = toppings.map((topping) =>
          topping.id === editTopping.id ? data.topping : topping
        );
        const sortedToppings = sortToppings(updatedToppings, sortOption);
        setToppings(sortedToppings);
        
        Swal.fire({
          title: 'Success!',
          text: 'Topping updated successfully!',
          icon: 'success',
          timer: 2000,
          showConfirmButton: false,
        });
      } else {
        // Add new topping
        const updatedToppings = [...toppings, data.topping];
        const sortedToppings = sortToppings(updatedToppings, sortOption);
        setToppings(sortedToppings);
        
        Swal.fire({
          title: 'Success!',
          text: 'Topping added successfully!',
          icon: 'success',
          timer: 2000,
          showConfirmButton: false,
        });
      }
      
      resetForm();
      
    } catch (error) {
      console.error(`Error ${editTopping ? 'updating' : 'creating'} topping:`, error);
      setError(error.message);
    } finally {
      setFormLoading(false);
    }
  };

  const toggleAvailability = async (topping) => {
    const available = !topping.is_available;
    setAvailabilityUpdate(true);
    setToppings((current) => current.map((entry) =>
      entry.id === topping.id ? { ...entry, is_available: available } : entry
    ));

    try {
      const token = localStorage.getItem("auth_token");
      if (!token) throw new Error("Authentication token not found");

      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/toppings/${topping.id}`, {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({ is_available: available }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.message || "Failed to update topping availability");
      }

      const { topping: updatedTopping } = await res.json();
      setToppings((current) => current.map((entry) =>
        entry.id === topping.id ? updatedTopping : entry
      ));
    } catch (error) {
      setToppings((current) => current.map((entry) =>
        entry.id === topping.id ? topping : entry
      ));
      Swal.fire({
        title: "Topping availability update failed",
        text: error.message,
        icon: "error",
        confirmButtonColor: "#5D4435",
      });
    } finally {
      setAvailabilityUpdate(false);
    }
  };

  const handleDelete = async (id, name) => {
    try {
      const confirmed = await Swal.fire({
        title: 'Are you sure?',
        text: `This will permanently delete the topping "${name}".`,
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#d33',
        cancelButtonColor: '#5D4435',
        confirmButtonText: 'Yes, delete it!',
        cancelButtonText: 'Cancel',
      });
  
      if (confirmed.isConfirmed) {
        setLoading(true);
  
        const token = localStorage.getItem("auth_token");
  
        if (!token) {
          throw new Error("Authentication token not found");
        }
  
        const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/toppings/${id}`, {
          method: "DELETE",
          headers: {
            "Authorization": `Bearer ${token}`,
            "Accept": "application/json",
            "Content-Type": "application/json",
          },
          credentials: "include",
        });
  
        if (!res.ok) {
          const errorData = await res.json();
          if (res.status === 422) {
            // Topping is used in products
            throw new Error(errorData.message || "This topping cannot be deleted as it is used in products.");
          }
          throw new Error("Failed to delete topping");
        }

        // Remove topping and maintain current sort order
        const updatedToppings = toppings.filter((topping) => topping.id !== id);
        setToppings(updatedToppings);
  
        await Swal.fire({
          title: 'Deleted!',
          text: 'The topping has been deleted.',
          icon: 'success',
          timer: 2000,
          showConfirmButton: false,
        });
      }
    } catch (error) {
      console.error("Error deleting topping:", error);
      Swal.fire({
        title: 'Error!',
        text: error.message,
        icon: 'error',
        confirmButtonText: 'OK',
      });
    } finally {
      setLoading(false);
    }
  };

  // Filter toppings and maintain sort order
  const filteredToppings = sortToppings(toppings, sortOption).filter((topping) =>
    topping.name?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const isFirstLoad = loading && toppings.length === 0;

  const renderAvailability = (topping) => (
    <AvailabilityToggle
      available={Boolean(topping.is_available)}
      name={topping.name}
      onToggle={() => toggleAvailability(topping)}
      disabled={loading || availabilityUpdate || showForm}
    />
  );

  const renderActions = (topping) => (
    <div className="inline-flex items-center gap-2">
      <button onClick={() => handleEdit(topping)} className="btn-outline btn-sm" disabled={loading || availabilityUpdate}>
        <HiPencil className="h-3.5 w-3.5" />
        Edit
      </button>
      <button onClick={() => handleDelete(topping.id, topping.name)} className="btn-danger btn-sm" disabled={loading || availabilityUpdate}>
        <HiTrash className="h-3.5 w-3.5" />
        Delete
      </button>
    </div>
  );

  return (
    <div>
      <PageHeader title="Toppings" icon={HiSparkles} count={isFirstLoad ? undefined : filteredToppings.length}>
        <SearchInput
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Search toppings"
        />
        <SortSelect
          value={sortOption}
          onChange={handleSortChange}
          options={["ID Ascending", "ID Descending", "Name A-Z", "Name Z-A"]}
        />
        <button onClick={handleAdd} className="btn-primary w-full sm:w-auto" disabled={loading || availabilityUpdate}>
          <HiPlus className="h-4 w-4" />
          Add topping
        </button>
      </PageHeader>

      {/* Add/Edit Form */}
      {showForm && (
        <div className="surface mb-6 border-primary-light p-5 sm:p-6">
          <h3 className="section-title mb-4">
            {editTopping ? 'Edit topping' : 'Add new topping'}
          </h3>

          {error && (
            <div className="mb-4 rounded-xl border border-red-200 bg-red-50 p-4">
              <p className="text-sm text-red-700">{error}</p>
              {error.includes("already been taken") && (
                <p className="mt-1 text-xs text-red-500">
                  This topping name is already in use. Please choose a different name.
                </p>
              )}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 md:items-end">
              <div>
                <label className="field-label" htmlFor="topping-name">Topping name *</label>
                <input
                  id="topping-name"
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleFormChange}
                  className={`field ${validationErrors.name ? 'border-red-500 focus:border-red-500' : ''}`}
                  required
                  maxLength={255}
                  placeholder="Enter topping name"
                />
                {validationErrors.name && (
                  <p className="mt-1 text-sm text-red-500">{validationErrors.name[0]}</p>
                )}
              </div>

              <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm font-medium text-gray-800">
                <input
                  type="checkbox"
                  name="is_available"
                  checked={formData.is_available}
                  onChange={handleFormChange}
                  className="h-4 w-4 accent-[#FFB33A]"
                />
                Available to customers
              </label>
            </div>

            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button type="button" onClick={resetForm} className="btn-outline" disabled={formLoading}>
                Cancel
              </button>
              <button type="submit" disabled={formLoading} className="btn-primary">
                {formLoading
                  ? (editTopping ? "Updating..." : "Adding...")
                  : (editTopping ? "Update topping" : "Add topping")
                }
              </button>
            </div>
          </form>
        </div>
      )}

      {error && !showForm ? (
        <ErrorState message={error} onRetry={() => window.location.reload()} />
      ) : isFirstLoad ? (
        <TableSkeleton columns={6} />
      ) : filteredToppings.length === 0 ? (
        <EmptyState
          icon={HiSparkles}
          title={toppings.length === 0 ? "No toppings yet" : "No matching toppings"}
          message={toppings.length === 0 ? "Add toppings customers can put on their drinks." : "Try a different name."}
        >
          {toppings.length === 0 && !showForm && (
            <button onClick={handleAdd} className="btn-primary">
              <HiPlus className="h-4 w-4" />
              Add your first topping
            </button>
          )}
        </EmptyState>
      ) : (
        <>
          {/* Table, large screens */}
          <TableCard className="hidden lg:block">
            <table className="data-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th className="w-full">Name</th>
                  <th>Status</th>
                  <th>Created</th>
                  <th>Updated</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredToppings.map((topping) => (
                  <tr key={topping.id}>
                    <td className="cell-id">#{topping.id}</td>
                    <td className="cell-strong">{topping.name}</td>
                    <td>
                      {renderAvailability(topping)}
                    </td>
                    <td>
                      <DateTimeCell value={topping.created_at} />
                    </td>
                    <td>
                      <DateTimeCell value={topping.updated_at} />
                    </td>
                    <td className="cell-actions">{renderActions(topping)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableCard>

          {/* Cards, phones and tablets */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:hidden">
            {filteredToppings.map((topping) => (
              <div key={topping.id} className="surface p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs text-gray-400">#{topping.id}</p>
                    <h3 className="truncate font-semibold text-gray-900">{topping.name}</h3>
                  </div>
                  {renderAvailability(topping)}
                </div>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-3">
                  <p className="text-xs text-gray-500">Updated {formatDateTime(topping.updated_at)}</p>
                  {renderActions(topping)}
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
};

export default ToppingManagement;