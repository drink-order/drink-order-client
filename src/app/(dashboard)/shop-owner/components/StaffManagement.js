"use client";
import React, { useState, useEffect } from "react";
import { HiPlus, HiPencil, HiTrash, HiUsers } from "react-icons/hi";
import AddStaffForm from "./AddStaffForm";
import EditStaffForm from "./EditStaffForm";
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
  RoleBadge,
} from "../../components/DashboardUI";

const StaffManagement = () => {
  const [staff, setStaff] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [sortOption, setSortOption] = useState("ID Ascending");
  const [showAddNewStaff, setShowAddNewStaff] = useState(false);
  const [showEditStaff, setShowEditStaff] = useState(false);
  const [editStaff, setEditStaff] = useState(null);
  const [loading, setLoading] = useState(true); // true so the first paint shows the loading rows, not "no data"
  const [error, setError] = useState(null);

  // Helper function to sort staff
  const sortStaff = (staffArray, sortType) => {
    return [...staffArray].sort((a, b) => {
      if (sortType === "ID Ascending") {
        return a.id - b.id;
      } else if (sortType === "ID Descending") {
        return b.id - a.id;
      } else if (sortType === "Newest") {
        return new Date(b.created_at) - new Date(a.created_at);
      } else if (sortType === "Oldest") {
        return new Date(a.created_at) - new Date(b.created_at);
      } else if (sortType === "Name A-Z") {
        return a.name?.localeCompare(b.name) || 0;
      } else if (sortType === "Name Z-A") {
        return b.name?.localeCompare(a.name) || 0;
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
        minute: '2-minute',
        hour12: true
      });
    } catch (error) {
      return 'Invalid Date';
    }
  };

  // Fetch staff members
  const fetchStaff = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const token = localStorage.getItem("auth_token");
      
      if (!token) {
        throw new Error("Authentication token not found. Please log in again.");
      }

      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/users`, {
        headers: {
          "Authorization": `Bearer ${token}`,
          "Accept": "application/json",
          "Content-Type": "application/json",
        },
        credentials: "include",
        cache: "no-store",
      });

      if (!res.ok) {
        if (res.status === 401 || res.status === 403) {
          throw new Error("You don't have permission to view staff members");
        }
        throw new Error(`Failed to fetch users: ${res.statusText}`);
      }

      const data = await res.json();
      console.log("Fetched users:", data);
      
      // Filter to get only staff members
      const staffMembers = data.filter(user => user.role === "staff");
      console.log("Filtered staff members:", staffMembers);
      
      // Ensure data has proper date properties
      const staffWithDates = staffMembers.map(member => ({
        ...member,
        created_at: member.created_at || member.createdAt || new Date().toISOString(),
        updated_at: member.updated_at || member.updatedAt || new Date().toISOString()
      }));
      
      // Sort staff by current sort option when fetched
      const sortedStaff = sortStaff(staffWithDates, sortOption);
      setStaff(sortedStaff);
    } catch (error) {
      console.error("Error fetching staff:", error);
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStaff();
  }, [sortOption]);

  const handleSortChange = (e) => {
    const option = e.target.value;
    setSortOption(option);
    // Sort current staff with new option
    const sortedStaff = sortStaff(staff, option);
    setStaff(sortedStaff);
  };

  const handleDelete = async (id, name) => {
    try {
      const confirmed = await Swal.fire({
        title: 'Are you sure?',
        text: `This will permanently delete staff member "${name}".`,
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#d33',
        cancelButtonColor: '#5D4435',
        confirmButtonText: 'Yes, delete!',
        cancelButtonText: 'Cancel',
      });
  
      if (confirmed.isConfirmed) {
        setLoading(true);
  
        const token = localStorage.getItem("auth_token");
  
        if (!token) {
          throw new Error("Authentication token not found");
        }
  
        const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/shop/staff/${id}`, {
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
          throw new Error(errorData.message || "Failed to delete staff member");
        }

        // Remove staff member and maintain current sort order
        const updatedStaff = staff.filter((member) => member.id !== id);
        setStaff(updatedStaff);
  
        await Swal.fire({
          title: 'Deleted!',
          text: 'The staff member has been deleted.',
          icon: 'success',
          timer: 2000,
          showConfirmButton: false,
        });
      }
    } catch (error) {
      console.error("Error deleting staff member:", error);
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

  const handleEdit = async (id) => {
    try {
      setLoading(true);
      const token = localStorage.getItem("auth_token");
      
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/shop/staff/${id}`, {
        headers: {
          "Authorization": token ? `Bearer ${token}` : '',
          "Accept": "application/json",
          "Content-Type": "application/json",
        },
        credentials: "include",
        cache: "no-store",
      });

      if (!res.ok) {
        if (res.status === 404) {
          throw new Error("Staff member not found");
        }
        throw new Error("Failed to fetch staff member details");
      }

      const data = await res.json();
      console.log("Fetched staff member for edit:", data.user);
      setEditStaff(data.user);
      setShowEditStaff(true);
    } catch (error) {
      console.error("Error fetching staff member for edit:", error);
      Swal.fire({
        title: 'Error!',
        text: error.message || 'Failed to load staff member details for editing',
        icon: 'error',
        confirmButtonText: 'OK',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleAddNewStaff = (newStaff) => {
    console.log("Adding new staff member:", newStaff);
    
    // Add new staff member and re-sort to maintain order
    const updatedStaff = [...staff, newStaff];
    const sortedStaff = sortStaff(updatedStaff, sortOption);
    setStaff(sortedStaff);
    setShowAddNewStaff(false);
    
    Swal.fire({
      title: 'Success!',
      text: 'Staff member added successfully!',
      icon: 'success',
      timer: 2000,
      showConfirmButton: false,
    });
  };

  const handleUpdateStaff = (updatedStaff) => {
    console.log("Updating staff member:", updatedStaff);
    
    // Update staff member while maintaining current sort order
    const updatedStaffList = staff.map((member) =>
      member.id === updatedStaff.id ? updatedStaff : member
    );
    
    // Re-sort to ensure consistency
    const sortedStaff = sortStaff(updatedStaffList, sortOption);
    setStaff(sortedStaff);
    
    setShowEditStaff(false);
    setEditStaff(null);
    
    Swal.fire({
      title: 'Success!',
      text: 'Staff member updated successfully!',
      icon: 'success',
      timer: 2000,
      showConfirmButton: false,
    });
  };

  const handleBackToList = () => {
    setShowAddNewStaff(false);
    setShowEditStaff(false);
    setEditStaff(null);
  };

  // Filter staff and maintain sort order
  const filteredStaff = staff.filter((member) =>
    (member.name && member.name.toLowerCase().includes(searchTerm.toLowerCase())) ||
    (member.email && member.email.toLowerCase().includes(searchTerm.toLowerCase())) ||
    (member.phone && member.phone.includes(searchTerm))
  );

  // If showing add form
  if (showAddNewStaff) {
    return (
      <AddStaffForm 
        onBack={handleBackToList} 
        onAdd={handleAddNewStaff} 
      />
    );
  }

  // If showing edit form
  if (showEditStaff && editStaff) {
    return (
      <EditStaffForm
        staff={editStaff}
        onBack={handleBackToList}
        onUpdate={handleUpdateStaff}
      />
    );
  }

  const isFirstLoad = loading && staff.length === 0;

  const renderActions = (member) => (
    <div className="inline-flex items-center gap-2">
      <button onClick={() => handleEdit(member.id)} className="btn-outline btn-sm" disabled={loading}>
        <HiPencil className="h-3.5 w-3.5" />
        Edit
      </button>
      <button onClick={() => handleDelete(member.id, member.name)} className="btn-danger btn-sm" disabled={loading}>
        <HiTrash className="h-3.5 w-3.5" />
        Delete
      </button>
    </div>
  );

  // Main staff list view
  return (
    <div>
      <PageHeader title="Staff" icon={HiUsers} count={isFirstLoad ? undefined : filteredStaff.length}>
        <SearchInput
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Search name, email or phone"
        />
        <SortSelect
          value={sortOption}
          onChange={handleSortChange}
          options={["ID Ascending", "ID Descending", "Name A-Z", "Name Z-A", "Newest", "Oldest"]}
        />
        <button onClick={() => setShowAddNewStaff(true)} className="btn-primary w-full sm:w-auto" disabled={loading}>
          <HiPlus className="h-4 w-4" />
          Add staff
        </button>
      </PageHeader>

      {error ? (
        <ErrorState message={error} onRetry={fetchStaff} />
      ) : isFirstLoad ? (
        <TableSkeleton columns={8} />
      ) : filteredStaff.length === 0 ? (
        <EmptyState
          icon={HiUsers}
          title={staff.length === 0 ? "No staff yet" : "No matching staff"}
          message={staff.length === 0 ? "Add staff so they can take and prepare orders." : "Try a different name, email or phone number."}
        >
          {staff.length === 0 && (
            <button onClick={() => setShowAddNewStaff(true)} className="btn-primary">
              <HiPlus className="h-4 w-4" />
              Add your first staff member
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
                  <th>Name</th>
                  <th>Email</th>
                  <th>Phone</th>
                  <th>Role</th>
                  <th>Created</th>
                  <th>Updated</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredStaff.map((member) => (
                  <tr key={member.id}>
                    <td className="cell-id">#{member.id}</td>
                    <td className="cell-strong">
                      <div className="max-w-[12rem] truncate" title={member.name}>{member.name}</div>
                    </td>
                    <td>
                      <div className="max-w-[16rem] truncate" title={member.email}>{member.email}</div>
                    </td>
                    <td className="whitespace-nowrap">{member.phone || <span className="text-gray-400">-</span>}</td>
                    <td>
                      <RoleBadge role={member.role} />
                    </td>
                    <td>
                      <DateTimeCell value={member.created_at} />
                    </td>
                    <td>
                      <DateTimeCell value={member.updated_at} />
                    </td>
                    <td className="cell-actions">{renderActions(member)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableCard>

          {/* Cards, phones and tablets */}
          <div className="space-y-3 lg:hidden">
            {filteredStaff.map((member) => (
              <div key={member.id} className="surface p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs text-gray-400">#{member.id}</p>
                    <h3 className="truncate font-semibold text-gray-900">{member.name}</h3>
                    <p className="truncate text-sm text-gray-600">{member.email}</p>
                    {member.phone && <p className="text-sm text-gray-600">{member.phone}</p>}
                  </div>
                  <RoleBadge role={member.role} />
                </div>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-3">
                  <p className="text-xs text-gray-500">Joined {formatDateTime(member.created_at)}</p>
                  {renderActions(member)}
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
};

export default StaffManagement;