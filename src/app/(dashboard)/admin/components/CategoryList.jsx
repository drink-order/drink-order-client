"use client";
import React, { useEffect, useState } from 'react';
import { HiPlus, HiPencil, HiTrash, HiTag } from "react-icons/hi";
import { useRouter } from 'next/navigation';
import { useAuth } from '@/app/context/AuthContext';
import AddCategoryForm from './AddCategoryForm';
import EditCategoryForm from './EditCategoryForm';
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
} from "../../components/DashboardUI";

export default function CategoryManagement() {
  const router = useRouter();
  const { user } = useAuth();
  const [categories, setCategories] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [sortOption, setSortOption] = useState("ID Ascending");
  const [showAddNewCategory, setShowAddNewCategory] = useState(false);
  const [showEditCategory, setShowEditCategory] = useState(false);
  const [editCategory, setEditCategory] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Helper function to sort categories
  const sortCategories = (categoriesArray, sortType) => {
    return [...categoriesArray].sort((a, b) => {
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

  const getCategories = async () => {
    try {
      setLoading(true);
      setError(null);

      const token = localStorage.getItem("auth_token");
      
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/categories`, {
        headers: {
          "Authorization": token ? `Bearer ${token}` : '',
          "Accept": "application/json",
          "Content-Type": "application/json",
        },
        credentials: "include",
        cache: "no-store",
      });

      if (!res.ok) {
        if (res.status === 401 || res.status === 403) {
          throw new Error("You don't have permission to view categories");
        }
        throw new Error("Failed to fetch categories");
      }

      const data = await res.json();
      console.log("Fetched categories:", data);
      
      // Handle different API response structures
      const categoriesData = Array.isArray(data) ? data : (data.categories || data.data || []);
      
      // Ensure data has proper date properties
      const categoriesWithDates = categoriesData.map(category => ({
        ...category,
        created_at: category.created_at || category.createdAt || new Date().toISOString(),
        updated_at: category.updated_at || category.updatedAt || new Date().toISOString()
      }));
      
      // Sort categories by current sort option when fetched
      const sortedCategories = sortCategories(categoriesWithDates, sortOption);
      setCategories(sortedCategories);
    } catch (error) {
      console.error("Error loading categories: ", error);
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user && user.role === "admin") {
      getCategories();
    } else if (user && user.role !== "admin") {
      router.push("/");
    }
  }, [user, router]);

  // Separate useEffect for sort option changes
  useEffect(() => {
    if (categories.length > 0) {
      const sortedCategories = sortCategories(categories, sortOption);
      setCategories(sortedCategories);
    }
  }, [sortOption]);

  const handleSortChange = (e) => {
    const option = e.target.value;
    setSortOption(option);
  };

  const handleDelete = async (id, name) => {
    try {
      const confirmed = await Swal.fire({
        title: 'Are you sure?',
        text: `This will permanently delete category "${name}".`,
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
        
        const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/categories/${id}`, {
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
          throw new Error(errorData.message || "Failed to delete category");
        }
        
        // Remove category immediately from state
        setCategories(prevCategories => 
          prevCategories.filter(category => category.id !== id)
        );
        
        await Swal.fire({
          title: 'Deleted!',
          text: 'The category has been deleted.',
          icon: 'success',
          timer: 2000,
          showConfirmButton: false,
        });
      }
    } catch (error) {
      console.error("Error deleting category:", error);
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

  const handleEdit = (category) => {
    console.log("Editing category:", category);
    setEditCategory(category);
    setShowEditCategory(true);
  };

  const handleAddNewCategory = (newCategory) => {
    console.log("Adding new category:", newCategory);
    
    // Ensure the new category has proper structure
    const categoryToAdd = {
      id: newCategory.id || Date.now(), // Fallback ID if not provided
      name: newCategory.name,
      created_at: newCategory.created_at || new Date().toISOString(),
      updated_at: newCategory.updated_at || new Date().toISOString(),
      ...newCategory
    };
    
    // Add new category immediately to state
    setCategories(prevCategories => {
      const updatedCategories = [...prevCategories, categoryToAdd];
      return sortCategories(updatedCategories, sortOption);
    });
    
    setShowAddNewCategory(false);
    
    Swal.fire({
      title: 'Success!',
      text: 'Category added successfully!',
      icon: 'success',
      timer: 2000,
      showConfirmButton: false,
    });
  };

  const handleUpdateCategory = (updatedCategory) => {
    console.log("Updating category:", updatedCategory);
    
    // Update category immediately in state
    setCategories(prevCategories => {
      const updatedCategories = prevCategories.map((category) =>
        category.id === updatedCategory.id ? {
          ...category,
          ...updatedCategory,
          created_at: category.created_at, // Preserve original created_at
          updated_at: updatedCategory.updated_at || new Date().toISOString()
        } : category
      );
      return sortCategories(updatedCategories, sortOption);
    });
    
    setShowEditCategory(false);
    setEditCategory(null);
    
    Swal.fire({
      title: 'Success!',
      text: 'Category updated successfully!',
      icon: 'success',
      timer: 2000,
      showConfirmButton: false,
    });
  };

  const handleBackToList = () => {
    setShowAddNewCategory(false);
    setShowEditCategory(false);
    setEditCategory(null);
  };

  // Filter categories and maintain sort order
  const filteredCategories = categories.filter((category) =>
    category.name && category.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // If showing add form
  if (showAddNewCategory) {
    return (
      <AddCategoryForm 
        onBack={handleBackToList} 
        onAdd={handleAddNewCategory} 
      />
    );
  }

  // If showing edit form
  if (showEditCategory && editCategory) {
    return (
      <EditCategoryForm
        category={editCategory}
        onBack={handleBackToList}
        onUpdate={handleUpdateCategory}
      />
    );
  }

  const isFirstLoad = loading && categories.length === 0;

  const renderActions = (category) => (
    <div className="inline-flex items-center gap-2">
      <button onClick={() => handleEdit(category)} className="btn-outline btn-sm" disabled={loading}>
        <HiPencil className="h-3.5 w-3.5" />
        Edit
      </button>
      <button
        onClick={() => handleDelete(category.id, category.name)}
        className="btn-danger btn-sm"
        disabled={loading}
      >
        <HiTrash className="h-3.5 w-3.5" />
        Delete
      </button>
    </div>
  );

  return (
    <div>
      <PageHeader title="Categories" icon={HiTag} count={isFirstLoad ? undefined : filteredCategories.length}>
        <SearchInput
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Search categories"
        />
        <SortSelect
          value={sortOption}
          onChange={handleSortChange}
          options={["ID Ascending", "ID Descending", "Name A-Z", "Name Z-A", "Newest", "Oldest"]}
        />
        <button onClick={() => setShowAddNewCategory(true)} className="btn-primary w-full sm:w-auto" disabled={loading}>
          <HiPlus className="h-4 w-4" />
          Add category
        </button>
      </PageHeader>

      {error ? (
        <ErrorState message={error} onRetry={getCategories} />
      ) : isFirstLoad ? (
        <TableSkeleton columns={5} />
      ) : filteredCategories.length === 0 ? (
        <EmptyState
          icon={HiTag}
          title={categories.length === 0 ? "No categories yet" : "No matching categories"}
          message={categories.length === 0 ? "Categories group drinks on the menu." : "Try a different name."}
        >
          {categories.length === 0 && (
            <button onClick={() => setShowAddNewCategory(true)} className="btn-primary">
              <HiPlus className="h-4 w-4" />
              Add your first category
            </button>
          )}
        </EmptyState>
      ) : (
        <>
          {/* Table, tablets and up */}
          <TableCard className="hidden md:block">
            <table className="data-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th className="w-full">Category name</th>
                  <th>Created</th>
                  <th>Updated</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredCategories.map((category) => (
                  <tr key={category.id}>
                    <td className="cell-id">#{category.id}</td>
                    <td className="cell-strong">
                      <div className="max-w-md truncate" title={category.name}>
                        {category.name}
                      </div>
                    </td>
                    <td>
                      <DateTimeCell value={category.created_at} />
                    </td>
                    <td>
                      <DateTimeCell value={category.updated_at} />
                    </td>
                    <td className="cell-actions">{renderActions(category)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableCard>

          {/* Cards, phones */}
          <div className="space-y-3 md:hidden">
            {filteredCategories.map((category) => (
              <div key={category.id} className="surface p-4">
                <p className="text-xs text-gray-400">#{category.id}</p>
                <h3 className="truncate font-semibold text-gray-900">{category.name}</h3>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-3">
                  <p className="text-xs text-gray-500">
                    Updated {new Date(category.updated_at).toLocaleDateString()}
                  </p>
                  {renderActions(category)}
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
