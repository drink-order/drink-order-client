"use client";
import React, { useState, useEffect } from "react";
import { HiPlus, HiPencil, HiTrash, HiPhotograph } from "react-icons/hi";
import { FaMugHot } from "react-icons/fa";
import AddProductForm from "./AddProductForm";
import EditProductForm from "./EditProductForm";
import { useProducts } from "../../../context/ProductsContext";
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
  AvailabilityToggle,
} from "../../components/DashboardUI";

const ProductManagement = () => {
  // Get products from context instead of local state
  const { 
    products: contextProducts, 
    loading: contextLoading, 
    error: contextError, 
    refreshData 
  } = useProducts();
  
  const [searchTerm, setSearchTerm] = useState("");
  const [sortOption, setSortOption] = useState("ID Ascending");
  const [showAddNewDrink, setShowAddNewDrink] = useState(false);
  const [showEditProduct, setShowEditProduct] = useState(false);
  const [editProduct, setEditProduct] = useState(null);
  const [loading, setLoading] = useState(false);
  const [availabilityUpdate, setAvailabilityUpdate] = useState(null);

  // Helper function to fix image URLs
  const getImageUrl = (imageUrl) => {
    if (!imageUrl) return null;
    if (imageUrl.startsWith('http')) return imageUrl;
    const apiUrl = process.env.NEXT_PUBLIC_API_URL;
    if (!apiUrl?.startsWith("http")) return imageUrl;
    return new URL(imageUrl, new URL(apiUrl).origin).href;
  };

  // Helper function to sort products
  const sortProducts = (productsArray, sortType) => {
    return [...productsArray].sort((a, b) => {
      if (sortType === "ID Ascending") {
        return a.id - b.id;
      } else if (sortType === "ID Descending") {
        return b.id - a.id;
      }
      return 0;
    });
  };


  // Convert context products to the format expected by this component
  const convertedProducts = contextProducts.map(product => ({
    id: product.id,
    name: product.title, // Convert title back to name for admin interface
    image_url: product.image,
    category_id: product.categoryId,
    sizes: product.sizes,
    toppings: product.toppings,
    category: product.category,
    is_available: availabilityUpdate?.id === product.id ? availabilityUpdate.available : product.isAvailable,
    created_at: product.created_at || new Date().toISOString(),
    updated_at: product.updated_at || new Date().toISOString()
  }));

  const handleSortChange = (e) => {
    setSortOption(e.target.value);
  };

  const toggleAvailability = async (product) => {
    const available = !product.is_available;
    setAvailabilityUpdate({ id: product.id, available });

    try {
      const token = localStorage.getItem("auth_token");
      if (!token) throw new Error("Authentication token not found");

      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/products/${product.id}`, {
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
        throw new Error(data.message || "Failed to update product availability");
      }

      await refreshData();
    } catch (error) {
      Swal.fire({
        title: "Product availability update failed",
        text: error.message,
        icon: "error",
        confirmButtonColor: "#5D4435",
      });
    } finally {
      setAvailabilityUpdate(null);
    }
  };

  const handleDelete = async (id) => {
    try {
      const confirmed = await Swal.fire({
        title: 'Are you sure?',
        text: "This will permanently delete the product.",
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
  
        const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/products/${id}`, {
          method: "DELETE",
          headers: {
            "Authorization": `Bearer ${token}`,
            "Accept": "application/json",
            "Content-Type": "application/json",
          },
          credentials: "include",
        });
  
        if (!res.ok) {
          throw new Error("Failed to delete product");
        }

        // Refresh the context data to update the cache
        await refreshData();
  
        await Swal.fire({
          title: 'Deleted!',
          text: 'The product has been deleted.',
          icon: 'success',
          timer: 2000,
          showConfirmButton: false,
        });
      }
    } catch (error) {
      console.error("Error deleting product:", error);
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
      
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/products/${id}`, {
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
          throw new Error("Product not found");
        }
        throw new Error("Failed to fetch product details");
      }

      const data = await res.json();
      console.log("Fetched product for edit:", data.product);
      setEditProduct(data.product);
      setShowEditProduct(true);
    } catch (error) {
      console.error("Error fetching product for edit:", error);
      Swal.fire({
        title: 'Error!',
        text: error.message || 'Failed to load product details for editing',
        icon: 'error',
        confirmButtonText: 'OK',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleAddNewDrink = async (newProduct) => {
    console.log("Product added:", newProduct);
    
    // Refresh the context data to include the new product
    await refreshData();
    
    setShowAddNewDrink(false);
    
    Swal.fire({
      title: 'Success!',
      text: 'Product added successfully!',
      icon: 'success',
      timer: 2000,
      showConfirmButton: false,
    });
  };

  const handleUpdateProduct = async (updatedProduct) => {
    console.log("Product updated:", updatedProduct);
    
    // Refresh the context data to reflect the update
    await refreshData();
    
    setShowEditProduct(false);
    setEditProduct(null);
    
    Swal.fire({
      title: 'Success!',
      text: 'Product updated successfully!',
      icon: 'success',
      timer: 2000,
      showConfirmButton: false,
    });
  };

  const handleBackToList = () => {
    setShowAddNewDrink(false);
    setShowEditProduct(false);
    setEditProduct(null);
  };

  // Sort and filter products
  const sortedProducts = sortProducts(convertedProducts, sortOption);
  const filteredProducts = sortedProducts.filter((product) =>
    product.name?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const truncateText = (text, maxLength) => {
    return text && text.length > maxLength ? text.substring(0, maxLength) + "..." : text;
  };

  // If showing add form
  if (showAddNewDrink) {
    return (
      <AddProductForm 
        onBack={handleBackToList} 
        onAdd={handleAddNewDrink} 
      />
    );
  }

  // If showing edit form
  if (showEditProduct && editProduct) {
    return (
      <EditProductForm
        product={editProduct}
        onBack={handleBackToList}
        onUpdate={handleUpdateProduct}
      />
    );
  }

  const busy = loading || contextLoading || availabilityUpdate !== null;
  const isFirstLoad = busy && convertedProducts.length === 0;

  const sizeLabel = (s) =>
    s.size === 'none' ? 'Standard' : s.size.charAt(0).toUpperCase() + s.size.slice(1);

  const renderSizes = (product) =>
    product.sizes?.length ? (
      <div className="flex flex-wrap gap-1">
        {product.sizes.map((s, idx) => (
          <span key={idx} className="badge-neutral whitespace-nowrap font-medium">
            {sizeLabel(s)} <span className="ml-1 tabular-nums text-gray-900">${parseFloat(s.price).toFixed(2)}</span>
          </span>
        ))}
      </div>
    ) : (
      <span className="text-gray-400">N/A</span>
    );

  const renderThumb = (product, size = "h-12 w-12") => {
    const imageUrl = getImageUrl(product.image_url);
    return imageUrl ? (
      <img
        src={imageUrl}
        alt={product.name}
        className={`${size} flex-shrink-0 rounded-xl border border-gray-100 object-cover`}
        onError={(e) => {
          console.error("Failed to load image:", imageUrl);
          e.target.parentElement.innerHTML = '<span class="text-gray-400 text-xs">Image not found</span>';
        }}
      />
    ) : (
      <span className={`${size} flex flex-shrink-0 items-center justify-center rounded-xl bg-gray-100 text-gray-400`} title="No image">
        <HiPhotograph className="h-5 w-5" />
      </span>
    );
  };

  const renderAvailability = (product) => (
    <AvailabilityToggle
      available={Boolean(product.is_available)}
      name={product.name}
      onToggle={() => toggleAvailability(product)}
      disabled={busy}
    />
  );

  const renderActions = (product) => (
    <div className="inline-flex items-center gap-2">
      <button onClick={() => handleEdit(product.id)} className="btn-outline btn-sm" disabled={busy}>
        <HiPencil className="h-3.5 w-3.5" />
        Edit
      </button>
      <button onClick={() => handleDelete(product.id)} className="btn-danger btn-sm" disabled={busy}>
        <HiTrash className="h-3.5 w-3.5" />
        Delete
      </button>
    </div>
  );

  // Main product list view
  return (
    <div>
      <PageHeader title="Products" icon={FaMugHot} count={isFirstLoad ? undefined : filteredProducts.length}>
        <SearchInput
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Search products"
        />
        <SortSelect value={sortOption} onChange={handleSortChange} options={["ID Ascending", "ID Descending"]} />
        <RefreshButton onClick={refreshData} loading={busy} />
        <button onClick={() => setShowAddNewDrink(true)} className="btn-primary w-full sm:w-auto" disabled={busy}>
          <HiPlus className="h-4 w-4" />
          Add product
        </button>
      </PageHeader>

      {contextError ? (
        <ErrorState message={contextError} onRetry={refreshData} />
      ) : isFirstLoad ? (
        <TableSkeleton columns={8} />
      ) : filteredProducts.length === 0 ? (
        <EmptyState
          icon={FaMugHot}
          title={convertedProducts.length === 0 ? "No products yet" : "No matching products"}
          message={convertedProducts.length === 0 ? "Add your first drink to start selling." : "Try a different name."}
        >
          {convertedProducts.length === 0 && (
            <button onClick={() => setShowAddNewDrink(true)} className="btn-primary">
              <HiPlus className="h-4 w-4" />
              Add your first product
            </button>
          )}
        </EmptyState>
      ) : (
        <>
          {/* Table, large screens */}
          <TableCard className={`hidden lg:block ${busy ? "opacity-60" : ""}`}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Product</th>
                  <th>Category</th>
                  <th>Sizes &amp; prices</th>
                  <th>Toppings</th>
                  <th>Status</th>
                  <th>Created</th>
                  <th>Updated</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredProducts.map((product) => {
                  const toppingsList = product.toppings?.map((t) => t.topping?.name).filter(Boolean) || [];
                  const toppingsText = toppingsList.length > 0 ? toppingsList.join(", ") : "None";

                  return (
                    <tr key={product.id}>
                      <td className="cell-id">#{product.id}</td>
                      <td>
                        <div className="flex items-center gap-3">
                          {renderThumb(product)}
                          <span className="cell-strong max-w-[12rem] truncate" title={product.name}>
                            {product.name}
                          </span>
                        </div>
                      </td>
                      <td className="whitespace-nowrap">
                        {product.category?.name || product.category?.nameCategory || <span className="text-gray-400">N/A</span>}
                      </td>
                      <td className="min-w-[12rem]">{renderSizes(product)}</td>
                      <td>
                        <span
                          className={`block max-w-[12rem] truncate ${toppingsList.length ? "" : "text-gray-400"}`}
                          title={toppingsText}
                        >
                          {truncateText(toppingsText, 30)}
                        </span>
                      </td>
                      <td>
                        {renderAvailability(product)}
                      </td>
                      <td>
                        <DateTimeCell value={product.created_at} />
                      </td>
                      <td>
                        <DateTimeCell value={product.updated_at} />
                      </td>
                      <td className="cell-actions">{renderActions(product)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </TableCard>

          {/* Cards, phones and tablets */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:hidden">
            {filteredProducts.map((product) => (
              <div key={product.id} className="surface p-4">
                <div className="flex items-start gap-3">
                  {renderThumb(product, "h-16 w-16")}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="truncate font-semibold text-gray-900">{product.name}</h3>
                      {renderAvailability(product)}
                    </div>
                    <p className="text-xs text-gray-500">
                      #{product.id} · {product.category?.name || product.category?.nameCategory || "No category"}
                    </p>
                    <div className="mt-2">{renderSizes(product)}</div>
                  </div>
                </div>
                <div className="mt-3 border-t border-gray-100 pt-3 text-right">{renderActions(product)}</div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
};

export default ProductManagement;