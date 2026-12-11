"use client";
import React, { useState, useEffect } from "react";
import { HiPlus, HiQrcode, HiTrash, HiClipboard, HiTicket } from "react-icons/hi";
import { useAuth } from "@/app/context/AuthContext";
import { useRouter } from "next/navigation";
import Swal from "sweetalert2";
import {
  PageHeader,
  SearchInput,
  SortSelect,
  RefreshButton,
  TableCard,
  TableSkeleton,
  EmptyState,
  ErrorState,
  DateTimeCell,
} from "../../components/DashboardUI";
import { escapeHtml } from "../../components/escapeHtml";

const InvitationManagement = () => {
  const [invitations, setInvitations] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [sortOption, setSortOption] = useState("Newest");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [creating, setCreating] = useState(false);
  const [refreshing, setRefreshing] = useState(false); // Separate state for refresh
  const { user } = useAuth();
  const router = useRouter();

  // Check if user has permission (matching your existing backend roles)
  const hasCreatePermission = user && ['admin', 'shop_owner'].includes(user.role);
  const hasViewPermission = user && ['admin', 'shop_owner', 'staff'].includes(user.role);

  const fetchInvitations = async (isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError(null);
      
      const token = localStorage.getItem("auth_token");
      
      if (!token) {
        throw new Error("Authentication token not found");
      }

      // Use your existing endpoint structure
      const endpoint = user.role === 'admin' 
        ? '/admin/invitations' 
        : user.role === 'shop_owner' 
        ? '/shop/invitations' 
        : '/staff/invitations';

      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}${endpoint}`, {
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
        throw new Error(`Failed to fetch invitations: ${res.statusText}`);
      }

      const data = await res.json();
      console.log("API Response:", data);
      
      // Your backend returns array directly (based on your controller)
      const invitationsArray = Array.isArray(data) ? data : [];
      
      if (!Array.isArray(invitationsArray)) {
        console.error("Invalid response format:", data);
        throw new Error("Invalid response format - expected array of invitations");
      }
      
      // Ensure all invitations have required fields with defaults
      const invitationsWithDefaults = invitationsArray.map(invitation => ({
        ...invitation,
        // Map your backend fields to frontend expectations
        id: invitation.id || invitation.token,
        token: invitation.token,
        table_number: invitation.table_number || 'N/A',
        created_at: invitation.created_at || new Date().toISOString(),
        user_id: invitation.user_id,
        role: invitation.role || 'guest'
      }));
      
      const sortedInvitations = invitationsWithDefaults.sort((a, b) => 
        new Date(b.created_at) - new Date(a.created_at)
      );
      
      setInvitations(sortedInvitations);
    } catch (error) {
      console.error("Error fetching invitations:", error);
      setError(error.message);
      
      if (error.message.includes("Authentication") || error.message.includes("permission")) {
        router.push("/sign-in");
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    if (user) {
      if (!hasViewPermission) {
        router.push("/");
        return;
      }
      fetchInvitations();
    }
  }, [user, router]);

  const handleSortChange = (e) => {
    const option = e.target.value;
    setSortOption(option);
    const sortedInvitations = [...invitations].sort((a, b) => {
      if (option === "Newest") {
        return new Date(b.created_at) - new Date(a.created_at);
      } else {
        return new Date(a.created_at) - new Date(b.created_at);
      }
    });
    setInvitations(sortedInvitations);
  };

  const validateTableNumber = (tableNumber) => {
    if (!tableNumber || tableNumber.trim() === '') {
      return 'Please enter a table number';
    }
    if (tableNumber.length > 10) {
      return 'Table number too long (max 10 characters)';
    }
    return null;
  };

const handleCreateInvitation = async () => {
  if (!hasCreatePermission) {
    Swal.fire({
      title: 'Access Denied',
      text: 'You do not have permission to create invitations',
      icon: 'error'
    });
    return;
  }

  try {
    const { value: invitationDetails } = await Swal.fire({
      title: 'Create Table Invitation',
      html: `
        <div class="space-y-4 text-left">
          <div>
            <label for="invitation-table" class="field-label">Table Number</label>
            <input id="invitation-table" class="field" placeholder="Enter table number (e.g., T1, A5, 12)" maxlength="10" />
          </div>
          <div>
            <label for="invitation-valid-for" class="field-label">Valid for</label>
            <select id="invitation-valid-for" class="field">
              <option value="2" selected>2 hours</option>
              <option value="12">12 hours</option>
              <option value="24">1 day</option>
              <option value="168">7 days</option>
              <option value="720">30 days</option>
              <option value="8760">1 year</option>
            </select>
          </div>
        </div>
      `,
      showCancelButton: true,
      confirmButtonText: 'Create Invitation',
      confirmButtonColor: '#5D4435',
      cancelButtonText: 'Cancel',
      focusConfirm: false,
      didOpen: (popup) => {
        const input = popup.querySelector('#invitation-table');
        input.focus();
        input.addEventListener('keydown', (event) => {
          if (event.key === 'Enter' && !event.isComposing) {
            event.preventDefault();
            Swal.clickConfirm();
          }
        });
      },
      preConfirm: () => {
        const popup = Swal.getPopup();
        const tableNumber = popup.querySelector('#invitation-table').value.trim();
        const validationMessage = validateTableNumber(tableNumber);
        if (validationMessage) {
          Swal.showValidationMessage(validationMessage);
          return false;
        }
        return {
          tableNumber,
          expiresInHours: Number(popup.querySelector('#invitation-valid-for').value),
        };
      },
    });

    if (!invitationDetails) return;
    const { tableNumber, expiresInHours } = invitationDetails;

    setCreating(true);
    
    const token = localStorage.getItem("auth_token");
    
    if (!token) {
      throw new Error("Authentication token not found");
    }
    
    // Use your existing endpoint
    const endpoint = user.role === 'admin' ? '/admin/invitations' : '/shop/invitations';
    
    const requestBody = {
      table_number: tableNumber,
      expires_in_hours: expiresInHours,
    };

    console.log('Creating invitation with:', requestBody);
    
    const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}${endpoint}`, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${token}`,
        "Accept": "application/json",
        "Content-Type": "application/json",
      },
      credentials: "include",
      body: JSON.stringify(requestBody),
    });
    
    if (!res.ok) {
      const errorData = await res.json();
      
      // Handle your backend's 409 conflict response
      if (res.status === 409) {
        const result = await Swal.fire({
          title: 'Table Already Active',
          html: `
            <div class="text-center">
              <p class="mb-3">Table <strong>${escapeHtml(tableNumber)}</strong> already has an active invitation.</p>
              <p class="text-sm text-gray-600">What would you like to do?</p>
            </div>
          `,
          icon: 'warning',
          showCancelButton: true,
          confirmButtonText: 'View Existing',
          confirmButtonColor: '#5D4435',
          cancelButtonText: 'Cancel',
          showDenyButton: true,
          denyButtonText: 'Revoke & Create New',
          denyButtonColor: '#d33',
        });

        if (result.isConfirmed) {
          // Highlight existing invitation
          const existingInvitation = errorData.existing_invitation;
          if (existingInvitation) {
            highlightInvitation(existingInvitation.token);
          }
          return;
        } else if (result.isDenied) {
          // Revoke existing and create new
          try {
            await handleDeleteInvitation(errorData.existing_invitation.token, false);
            setTimeout(() => handleCreateInvitation(), 500);
            return;
          } catch (revokeError) {
            throw new Error(`Failed to revoke existing invitation: ${revokeError.message}`);
          }
        } else {
          return; // User cancelled
        }
      }
      
      throw new Error(errorData.message || "Failed to create invitation");
    }
    
    const newInvitation = await res.json();
    console.log('New invitation created:', newInvitation);
    
    // Your backend returns the invitation object directly
    // Add to state with proper structure
    const invitationWithDefaults = {
      ...newInvitation,
      id: newInvitation.id || newInvitation.token,
      token: newInvitation.token,
      table_number: newInvitation.table_number,
      created_at: newInvitation.created_at,
      expires_at: newInvitation.expires_at,
      user_id: newInvitation.user_id
    };
    
    setInvitations(prevInvitations => {
      const updated = [invitationWithDefaults, ...prevInvitations];
      return updated.sort((a, b) => {
        if (sortOption === "Newest") {
          return new Date(b.created_at) - new Date(a.created_at);
        } else {
          return new Date(a.created_at) - new Date(b.created_at);
        }
      });
    });
    
    // Success message
    await Swal.fire({
      title: 'Success!',
      html: `
        <div class="text-center">
          <p class="mb-2">Invitation created for <strong>Table ${escapeHtml(tableNumber)}</strong></p>
          <p class="text-sm text-gray-600">Token: <code class="bg-gray-100 px-2 py-1 rounded">${escapeHtml(newInvitation.token.substring(0, 8))}...</code></p>
        </div>
      `,
      icon: 'success',
      timer: 4000,
      showConfirmButton: true,
      confirmButtonText: 'Great!'
    });

    // Highlight the new invitation
    setTimeout(() => highlightInvitation(newInvitation.token), 100);
    
  } catch (error) {
    console.error("Error creating invitation:", error);
    
    // Better error handling for database constraint errors
    let errorMessage = error.message;
    if (error.message.includes('SQLSTATE[23514]') || error.message.includes('check constraint')) {
      errorMessage = 'Database configuration error. Please contact your administrator.';
    } else if (error.message.includes('user_invitations_role_check')) {
      errorMessage = 'Invalid role configuration. Please check your database settings.';
    }
    
    Swal.fire({
      title: 'Error!',
      text: errorMessage,
      icon: 'error',
      confirmButtonText: 'OK',
    });
  } finally {
    setCreating(false);
  }
};

  const highlightInvitation = (token) => {
    const invitationElement = document.querySelector(`[data-token="${token}"]`);
    if (invitationElement) {
      invitationElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
      invitationElement.classList.add('ring-2', 'ring-blue-400', 'ring-opacity-75', 'bg-blue-50');
      setTimeout(() => {
        invitationElement.classList.remove('ring-2', 'ring-blue-400', 'ring-opacity-75', 'bg-blue-50');
      }, 3000);
    }
  };

  const handleDeleteInvitation = async (token, showConfirmation = true) => {
    if (!hasCreatePermission) {
      Swal.fire({
        title: 'Access Denied',
        text: 'You do not have permission to revoke invitations',
        icon: 'error'
      });
      return;
    }

    try {
      const invitation = invitations.find(inv => inv.token === token);
      
      if (showConfirmation) {
        const confirmed = await Swal.fire({
          title: 'Are you sure?',
          html: `
            <div class="text-center">
              <p>This will permanently revoke the invitation for:</p>
              <p class="mt-2"><strong>Table ${escapeHtml(invitation?.table_number || 'N/A')}</strong></p>
              <p class="text-sm text-gray-600">Created: ${escapeHtml(new Date(invitation?.created_at).toLocaleDateString())}</p>
            </div>
          `,
          icon: 'warning',
          showCancelButton: true,
          confirmButtonColor: '#5D4435',
          confirmButtonText: 'Yes, revoke!',
          cancelButtonText: 'Cancel',
        });

        if (!confirmed.isConfirmed) {
          return;
        }
      }

      const authToken = localStorage.getItem("auth_token");
      
      if (!authToken) {
        throw new Error("Authentication token not found");
      }
      
      // Use your existing revoke endpoint
      const endpoint = user.role === 'admin' ? `/admin/invitations/${token}` : `/shop/invitations/${token}`;
      
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}${endpoint}`, {
        method: "DELETE",
        headers: {
          "Authorization": `Bearer ${authToken}`,
          "Accept": "application/json",
          "Content-Type": "application/json",
        },
        credentials: "include",
      });
      
      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.message || "Failed to revoke invitation");
      }
      
      // Remove from state
      setInvitations(invitations.filter(invitation => invitation.token !== token));
      
      if (showConfirmation) {
        await Swal.fire({
          title: 'Revoked!',
          text: 'The invitation has been revoked.',
          icon: 'success',
          timer: 2000,
          showConfirmButton: false,
        });
      }
    } catch (error) {
      console.error("Error revoking invitation:", error);
      Swal.fire({
        title: 'Error!',
        text: error.message,
        icon: 'error',
        confirmButtonText: 'OK',
      });
    }
  };

  const copyInvitationLink = (invitation) => {
    const tableParam = invitation.table_number ? `&table=${encodeURIComponent(invitation.table_number)}` : '';
    const link = `${window.location.origin}/guest-login?token=${invitation.token}${tableParam}`;
    
    navigator.clipboard.writeText(link).then(() => {
      Swal.fire({
        title: 'Link Copied!',
        html: `
          <div class="text-center">
            <p class="mb-2">Invitation link copied to clipboard</p>
            <p class="text-xs bg-gray-100 p-2 rounded break-all">${escapeHtml(link)}</p>
          </div>
        `,
        icon: 'success',
        timer: 3000,
        showConfirmButton: false,
        position: 'top-end',
        toast: true,
        width: '400px'
      });
    }).catch(() => {
      // Fallback for older browsers
      Swal.fire({
        title: 'Copy Link',
        input: 'text',
        inputValue: link,
        inputAttributes: {
          readonly: true,
          style: 'font-size: 12px;'
        },
        text: 'Copy the link below:',
        showConfirmButton: true,
        confirmButtonText: 'Close'
      });
    });
  };

  const generateQRCode = async (token) => {
    try {
      const authToken = localStorage.getItem("auth_token");
      
      // Use your existing QR endpoint
      const endpoint = user.role === 'admin' 
        ? `/admin/invitations/${token}/qrcode` 
        : `/shop/invitations/${token}/qrcode`;
      
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}${endpoint}`, {
        headers: {
          "Authorization": `Bearer ${authToken}`,
          "Accept": "image/svg+xml", // Your backend returns SVG
        },
        credentials: "include",
      });
      
      console.log("QR Code Response Status:", res.status);
      
      if (!res.ok) {
        const errorText = await res.text();
        console.log("QR Code Error Response:", errorText);
        throw new Error(`HTTP ${res.status}: ${res.statusText}`);
      }
      
      const contentType = res.headers.get('content-type');
      console.log("Content Type:", contentType);
      
      // Handle SVG response (your backend returns this)
      if (contentType && contentType.includes('image/svg+xml')) {
        const svgText = await res.text();
        console.log("SVG Response received successfully");
        
        // Create SVG data URL for download
        const svgDataUrl = 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(svgText)));
        
        // Get the invitation details
        const invitation = invitations.find(inv => inv.token === token);
        const tableParam = invitation?.table_number ? `&table=${encodeURIComponent(invitation.table_number)}` : '';
        const invitationUrl = `${window.location.origin}/guest-login?token=${token}${tableParam}`;
        
        // Show QR code in modal
        await Swal.fire({
          titleText: `QR Code - Table ${invitation?.table_number || 'N/A'}`,
          html: `
            <div class="text-center">
              <div class="mx-auto mb-4 inline-block p-4 bg-white border rounded-lg" style="max-width: 320px;">
                <img src="${escapeHtml(svgDataUrl)}" alt="Table invitation QR code" width="300" height="300" />
              </div>
              <p class="text-sm text-gray-600 mb-2">Guests can scan this QR code to access the ordering system</p>
              <p class="text-xs text-gray-500 break-all bg-gray-100 p-2 rounded">${escapeHtml(invitationUrl)}</p>
            </div>
          `,
          showCancelButton: true,
          confirmButtonText: 'Download SVG',
          confirmButtonColor: '#5D4435',
          cancelButtonText: 'Close',
          width: '500px'
        }).then((result) => {
          if (result.isConfirmed) {
            // Download SVG
            const link = document.createElement('a');
            link.href = svgDataUrl;
            link.download = `table-${invitation?.table_number || 'unknown'}-qr-code.svg`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            
            Swal.fire({
              title: 'Downloaded!',
              text: 'QR code has been downloaded as SVG file',
              icon: 'success',
              timer: 2000,
              showConfirmButton: false
            });
          }
        });
        
      } else {
        // Fallback: If backend returns different format, try to handle as redirect
        if (res.redirected) {
          // Backend is redirecting to Google Charts (your fallback)
          window.open(res.url, '_blank');
        } else {
          throw new Error(`Unexpected content type: ${contentType}`);
        }
      }
      
    } catch (error) {
      console.error("Error generating QR code:", error);
      
      let errorMessage = 'Failed to generate QR code';
      if (error.message.includes('404')) {
        errorMessage = 'QR code endpoint not found. Please contact your administrator.';
      } else if (error.message.includes('500')) {
        errorMessage = 'Server error. Please try again later.';
      }
      
      Swal.fire({
        title: 'Error!',
        text: errorMessage,
        icon: 'error',
        confirmButtonText: 'OK',
      });
    }
  };

  const isExpired = (expiresAt) => {
    const expiresAtTime = Date.parse(expiresAt);
    return Number.isFinite(expiresAtTime) ? expiresAtTime <= Date.now() : null;
  };

  const getTimeRemaining = (expiresAt) => {
    const now = new Date();
    const expiry = new Date(expiresAt);
    const diff = expiry - now;
    
    if (diff <= 0) return 'Expired';
    
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    
    if (hours > 24) {
      const days = Math.floor(hours / 24);
      return `${days}d ${hours % 24}h`;
    }
    if (hours > 0) {
      return `${hours}h ${minutes}m`;
    }
    return `${minutes}m`;
  };

  const filteredInvitations = invitations.filter((invitation) =>
    invitation.token.toLowerCase().includes(searchTerm.toLowerCase()) ||
    new Date(invitation.created_at).toLocaleDateString().includes(searchTerm) ||
    (invitation.table_number && invitation.table_number.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  if (!user) {
    return <TableSkeleton columns={6} />;
  }

  if (!hasViewPermission) {
    return <ErrorState message="Access denied. You don't have permission to view invitations." />;
  }

  const activeCount = invitations.filter((inv) => isExpired(inv.expires_at) === false).length;
  const expiredCount = invitations.filter((inv) => isExpired(inv.expires_at) === true).length;
  const isFirstLoad = loading && invitations.length === 0;

  const stats = [
    { label: "Total invitations", value: invitations.length, className: "text-gray-900" },
    { label: "Active", value: activeCount, className: "text-emerald-600" },
    { label: "Expired", value: expiredCount, className: "text-red-600" },
    { label: "Tables", value: new Set(invitations.map((inv) => inv.table_number)).size, className: "text-primary-ink" },
  ];

  const renderActions = (invitation, expired) => (
    <div className="inline-flex flex-wrap items-center justify-end gap-2">
      <button
        onClick={() => generateQRCode(invitation.token)}
        className="btn-secondary btn-sm"
        disabled={expired !== false}
        title={expired === false ? "Show QR code" : "This invitation is unavailable"}
      >
        <HiQrcode className="h-3.5 w-3.5" />
        QR code
      </button>
      <button
        onClick={() => copyInvitationLink(invitation)}
        className="btn-outline btn-sm"
        title="Copy invitation link"
      >
        <HiClipboard className="h-3.5 w-3.5" />
        Copy link
      </button>
      {/* Only show revoke button for users with create permission */}
      {hasCreatePermission && (
        <button
          onClick={() => handleDeleteInvitation(invitation.token, invitation.created_at)}
          className="btn-danger btn-sm"
        >
          <HiTrash className="h-3.5 w-3.5" />
          Revoke
        </button>
      )}
    </div>
  );

  const renderStatus = (expired) => (
    expired === null
      ? <span className="badge-neutral">Unknown</span>
      : <span className={expired ? "badge-danger" : "badge-success"}>{expired ? "Expired" : "Active"}</span>
  );

  return (
    <div>
      <PageHeader
        title={user.role === "shop_owner" ? "Tables & QR" : "Guest Access"}
        icon={HiTicket}
        count={isFirstLoad ? undefined : filteredInvitations.length}
        description="Create and manage table invitations for guests."
      >
        <SearchInput
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Search token, table or date"
          className="sm:w-72"
        />
        <SortSelect value={sortOption} onChange={handleSortChange} options={["Newest", "Oldest"]} />
        <RefreshButton
          onClick={() => fetchInvitations(true)}
          loading={refreshing}
          label={refreshing ? "Refreshing..." : "Refresh"}
        />
        {/* Create Button - Only show for admin/shop_owner */}
        {hasCreatePermission && (
          <button onClick={handleCreateInvitation} className="btn-primary w-full sm:w-auto" disabled={creating}>
            <HiPlus className="h-4 w-4" />
            {creating ? "Creating..." : "Create invitation"}
          </button>
        )}
      </PageHeader>

      {/* Summary */}
      {invitations.length > 0 && !error && (
        <div className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-4">
          {stats.map((stat) => (
            <div key={stat.label} className="stat-card p-4">
              <p className="stat-label">{stat.label}</p>
              <p className={`stat-value ${stat.className}`}>{stat.value}</p>
            </div>
          ))}
        </div>
      )}

      {error ? (
        <ErrorState message={error} onRetry={() => fetchInvitations()} />
      ) : isFirstLoad ? (
        <TableSkeleton columns={6} />
      ) : filteredInvitations.length === 0 ? (
        <EmptyState
          icon={HiTicket}
          title={invitations.length === 0 ? "No invitations yet" : "No matching invitations"}
          message={
            invitations.length === 0
              ? "Create a table invitation so guests can order by scanning a QR code."
              : "Try a different token, table or date."
          }
        >
          {invitations.length === 0 && hasCreatePermission && (
            <button onClick={handleCreateInvitation} className="btn-primary" disabled={creating}>
              <HiPlus className="h-4 w-4" />
              Create your first invitation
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
                  <th>Token</th>
                  <th>Table</th>
                  <th>Status</th>
                  <th>Created</th>
                  <th>Expires</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredInvitations.map((invitation) => {
                  const expired = isExpired(invitation.expires_at);
                  return (
                    <tr key={invitation.token} className={expired ? "opacity-60" : ""} data-token={invitation.token}>
                      <td>
                        <div className="flex items-center gap-1">
                          <span className="max-w-[10rem] truncate font-mono text-xs text-gray-600" title={invitation.token}>
                            {invitation.token.substring(0, 12)}...
                          </span>
                          <button
                            onClick={() => copyInvitationLink(invitation)}
                            className="icon-btn h-7 w-7"
                            title="Copy token"
                          >
                            <HiClipboard className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                      <td>
                        <span className="badge-warning">{invitation.table_number || "N/A"}</span>
                      </td>
                      <td>
                        {renderStatus(expired)}
                      </td>
                      <td>
                        <DateTimeCell value={invitation.created_at} />
                      </td>
                      <td>
                        <DateTimeCell value={invitation.expires_at} />
                      </td>
                      <td className="cell-actions">{renderActions(invitation, expired)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </TableCard>

          {/* Cards, phones and tablets */}
          <div className="space-y-3 lg:hidden">
            {filteredInvitations.map((invitation) => {
              const expired = isExpired(invitation.expires_at);
              return (
                <div
                  key={invitation.token}
                  className={`surface p-4 ${expired ? "opacity-60" : ""}`}
                  data-token={invitation.token}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate font-mono text-sm text-gray-700">{invitation.token.substring(0, 16)}...</p>
                      <p className="mt-0.5 text-xs text-gray-500">
                        Created {new Date(invitation.created_at).toLocaleDateString()} at{" "}
                        {new Date(invitation.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                      </p>
                      {invitation.expires_at && (
                        <p className="mt-0.5 text-xs text-gray-500">
                          Expires {new Date(invitation.expires_at).toLocaleString([], { dateStyle: "short", timeStyle: "short" })}
                        </p>
                      )}
                    </div>
                    <div className="flex flex-shrink-0 flex-col items-end gap-1.5">
                      {renderStatus(expired)}
                      <span className="badge-warning">Table {invitation.table_number || "N/A"}</span>
                    </div>
                  </div>
                  <div className="mt-3 border-t border-gray-100 pt-3 text-right">{renderActions(invitation, expired)}</div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* Custom CSS for better styling */}
      <style jsx global>{`
        .swal2-input {
          text-transform: uppercase;
        }
        .swal2-input:focus {
          border-color: #FFB33A !important;
          box-shadow: 0 0 0 3px rgba(255, 179, 58, 0.25) !important;
        }
        .swal2-html-container {
          line-height: 1.5;
        }
      `}</style>
    </div>
  );
};

export default InvitationManagement;