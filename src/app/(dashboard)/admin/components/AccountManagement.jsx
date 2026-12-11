"use client";
import React, { useState, useEffect } from "react";
import { HiPlus, HiPencil, HiTrash, HiClipboardCopy, HiUsers } from "react-icons/hi";
import { useAuth } from "@/app/context/AuthContext";
import { useRouter } from "next/navigation";
import AddAccountForm from "./AddAccountForm";
import EditAccountForm from "./EditAccountForm";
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

const AccountManagement = () => {
  const [accounts, setAccounts] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [sortOption, setSortOption] = useState("Oldest");
  const [showAddNewAccount, setShowAddNewAccount] = useState(false);
  const [showEditAccount, setShowEditAccount] = useState(false);
  const [editAccount, setEditAccount] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const { user } = useAuth();
  const router = useRouter();

  const fetchAccounts = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const token = localStorage.getItem("auth_token");
      
      if (!token) {
        throw new Error("Authentication token not found");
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
          throw new Error("You don't have permission to access this resource");
        }
        throw new Error(`Failed to fetch accounts: ${res.statusText}`);
      }

      const data = await res.json();
      
      const accountsWithDates = data.map(account => ({
        ...account,
        created_at: account.created_at || account.createdAt || new Date().toISOString(),
        updated_at: account.updated_at || account.updatedAt || new Date().toISOString()
      }));
      
      const sortedAccounts = accountsWithDates.sort((a, b) => 
        new Date(a.created_at) - new Date(b.created_at)
      );
      
      setAccounts(sortedAccounts);
    } catch (error) {
      console.error("Error fetching accounts:", error);
      setError(error.message);
      
      if (error.message.includes("Authentication") || error.message.includes("permission")) {
        router.push("/sign-in");
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user && user.role === "admin") {
      fetchAccounts();
    } else if (user && user.role !== "admin") {
      router.push("/");
    }
  }, [user, router]);

  const handleSortChange = (e) => {
    const option = e.target.value;
    setSortOption(option);
    const sortedAccounts = [...accounts].sort((a, b) => {
      if (option === "Newest") {
        return new Date(b.created_at) - new Date(a.created_at);
      } else {
        return new Date(a.created_at) - new Date(b.created_at);
      }
    });
    setAccounts(sortedAccounts);
  };

  const handleDelete = async (id, name) => {
    try {
      const confirmed = await Swal.fire({
        title: 'Are you sure?',
        text: `This will permanently delete user "${name}".`,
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
        
        const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/admin/users/${id}`, {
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
          throw new Error(errorData.message || "Failed to delete account");
        }
        
        setAccounts(accounts.filter(account => account.id !== id));
        
        await Swal.fire({
          title: 'Deleted!',
          text: 'The user has been deleted.',
          icon: 'success',
          timer: 2000,
          showConfirmButton: false,
        });
      }
    } catch (error) {
      console.error("Error deleting account:", error);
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
      
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/admin/users/${id}`, {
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
          throw new Error("Account not found");
        }
        throw new Error("Failed to fetch account details");
      }

      const data = await res.json();
      setEditAccount(data.user);
      setShowEditAccount(true);
    } catch (error) {
      console.error("Error fetching account for edit:", error);
      Swal.fire({
        title: 'Error!',
        text: error.message || 'Failed to load account details for editing',
        icon: 'error',
        confirmButtonText: 'OK',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleAddAccount = () => {
    setShowAddNewAccount(true);
  };

  const handleAddNewAccount = (newAccount) => {
    const updatedAccounts = [...accounts, newAccount];
    const sortedAccounts = updatedAccounts.sort((a, b) => {
      if (sortOption === "Newest") {
        return new Date(b.created_at) - new Date(a.created_at);
      } else {
        return new Date(a.created_at) - new Date(b.created_at);
      }
    });
    setAccounts(sortedAccounts);
    setShowAddNewAccount(false);
    
    Swal.fire({
      title: 'Success!',
      text: 'Account added successfully!',
      icon: 'success',
      timer: 2000,
      showConfirmButton: false,
    });
  };

  const handleUpdateAccount = (updatedAccount) => {
    const updatedAccounts = accounts.map((account) =>
      account.id === updatedAccount.id ? updatedAccount : account
    );
    
    const sortedAccounts = updatedAccounts.sort((a, b) => {
      if (sortOption === "Newest") {
        return new Date(b.created_at) - new Date(a.created_at);
      } else {
        return new Date(a.created_at) - new Date(b.created_at);
      }
    });
    setAccounts(sortedAccounts);
    
    setShowEditAccount(false);
    setEditAccount(null);
    
    Swal.fire({
      title: 'Success!',
      text: 'Account updated successfully!',
      icon: 'success',
      timer: 2000,
      showConfirmButton: false,
    });
  };

  const handleBackToList = () => {
    setShowAddNewAccount(false);
    setShowEditAccount(false);
    setEditAccount(null);
  };

  const copyEmail = (email) => {
    navigator.clipboard.writeText(email);
    Swal.fire({
      title: 'Email Copied!',
      text: email,
      icon: 'success',
      timer: 1500,
      showConfirmButton: false,
      position: 'top-end',
      toast: true
    });
  };

  const filteredAccounts = accounts.filter((account) =>
    (account.name && account.name.toLowerCase().includes(searchTerm.toLowerCase())) ||
    (account.email && account.email.toLowerCase().includes(searchTerm.toLowerCase())) ||
    (account.phone && account.phone.includes(searchTerm))
  );

  // If showing add form
  if (showAddNewAccount) {
    return (
      <AddAccountForm 
        onBack={handleBackToList} 
        onAdd={handleAddNewAccount} 
      />
    );
  }

  // If showing edit form
  if (showEditAccount && editAccount) {
    return (
      <EditAccountForm
        account={editAccount}
        onBack={handleBackToList}
        onUpdate={handleUpdateAccount}
      />
    );
  }

  const isFirstLoad = loading && accounts.length === 0;

  const renderActions = (account, size = "btn-sm") => (
    <div className="inline-flex items-center gap-2">
      <button
        onClick={() => handleEdit(account.id)}
        className={`btn-outline ${size}`}
        disabled={loading}
      >
        <HiPencil className="h-3.5 w-3.5" />
        Edit
      </button>
      <button
        onClick={() => handleDelete(account.id, account.name)}
        className={`btn-danger ${size}`}
        disabled={loading}
      >
        <HiTrash className="h-3.5 w-3.5" />
        Delete
      </button>
    </div>
  );

  return (
    <div>
      <PageHeader title="Accounts" icon={HiUsers} count={isFirstLoad ? undefined : filteredAccounts.length}>
        <SearchInput
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Search name, email or phone"
        />
        <SortSelect value={sortOption} onChange={handleSortChange} options={["Newest", "Oldest"]} />
        <button onClick={handleAddAccount} className="btn-primary w-full sm:w-auto" disabled={loading}>
          <HiPlus className="h-4 w-4" />
          Add account
        </button>
      </PageHeader>

      {error ? (
        <ErrorState message={error} onRetry={fetchAccounts} />
      ) : isFirstLoad ? (
        <TableSkeleton columns={8} />
      ) : filteredAccounts.length === 0 ? (
        <EmptyState
          icon={HiUsers}
          title={accounts.length === 0 ? "No accounts yet" : "No matching accounts"}
          message={accounts.length === 0 ? "Add the first account to get started." : "Try a different name, email or phone number."}
        >
          {accounts.length === 0 && (
            <button onClick={handleAddAccount} className="btn-primary">
              <HiPlus className="h-4 w-4" />
              Add your first account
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
                {filteredAccounts.map((account) => (
                  <tr key={account.id}>
                    <td className="cell-id">#{account.id}</td>
                    <td className="cell-strong">
                      <div className="max-w-[12rem] truncate" title={account.name}>
                        {account.name}
                      </div>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="group inline-flex max-w-[16rem] items-center gap-1.5 text-left text-gray-700 hover:text-primary-ink"
                        title={`Click to copy: ${account.email}`}
                        onClick={() => copyEmail(account.email)}
                      >
                        <span className="truncate">{account.email}</span>
                        <HiClipboardCopy className="h-4 w-4 flex-shrink-0 text-gray-300 group-hover:text-primary-ink" />
                      </button>
                    </td>
                    <td className="whitespace-nowrap">
                      {account.phone || <span className="text-gray-400">-</span>}
                    </td>
                    <td>
                      <RoleBadge role={account.role} />
                    </td>
                    <td>
                      <DateTimeCell value={account.created_at} />
                    </td>
                    <td>
                      <DateTimeCell value={account.updated_at} />
                    </td>
                    <td className="cell-actions">{renderActions(account)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableCard>

          {/* Cards, phones and tablets */}
          <div className="space-y-3 lg:hidden">
            {filteredAccounts.map((account) => (
              <div key={account.id} className="surface p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs text-gray-400">#{account.id}</p>
                    <h3 className="truncate font-semibold text-gray-900">{account.name}</h3>
                    <button
                      type="button"
                      className="mt-0.5 block max-w-full truncate text-left text-sm text-gray-600 hover:text-primary-ink"
                      onClick={() => copyEmail(account.email)}
                      title="Click to copy email"
                    >
                      {account.email}
                    </button>
                    {account.phone && <p className="text-sm text-gray-600">{account.phone}</p>}
                  </div>
                  <RoleBadge role={account.role} />
                </div>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-3">
                  <p className="text-xs text-gray-500">
                    Created {new Date(account.created_at).toLocaleDateString()}
                  </p>
                  {renderActions(account)}
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
};

export default AccountManagement;