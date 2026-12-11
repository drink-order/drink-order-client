"use client";

import React, { useState, useCallback, useMemo } from "react";
import { AiOutlineSearch } from 'react-icons/ai';
import Card from "./card";

const CategorySelector = ({ drinks, categories, onCardClick, activeCategory, onCategoryChange }) => {
  const [activeSearch, setActiveSearch] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");

  const handleCategoryClick = useCallback((categoryIndex) => {
    onCategoryChange(categoryIndex);
    setActiveSearch([]);
    setSearchTerm("");
  }, [onCategoryChange]);

  const handleSearch = useCallback((e) => {
    const value = e.target.value;
    setSearchTerm(value);
    
    if (value === '') {
      setActiveSearch([]);
      return;
    }
    
    const searchValue = value.toLowerCase();
    const activeCategoryId = categories[activeCategory]?.id;
    const filtered = activeCategoryId === -1
      ? drinks.filter(drink => drink.title.toLowerCase().includes(searchValue))
      : drinks.filter(drink => drink.categoryId === activeCategoryId && drink.title.toLowerCase().includes(searchValue));
    setActiveSearch(filtered.slice(0, 12));
  }, [drinks, categories, activeCategory]);

  const clearSearch = useCallback(() => {
    setSearchTerm("");
    setActiveSearch([]);
  }, []);

  // Memoize filtered drinks to prevent recalculation on every render
  const filteredDrinks = useMemo(() => {
    const activeCategoryId = categories[activeCategory]?.id;
    let filtered = activeSearch.length > 0
      ? activeSearch
      : activeCategoryId === -1
        ? drinks
        : drinks.filter(drink => drink.categoryId === activeCategoryId);

    return filtered.sort((a, b) => a.title.localeCompare(b.title));
  }, [drinks, categories, activeCategory, activeSearch]);

  // Loading is handled by the menu page; here no data means the menu is empty
  if (!drinks.length || !categories.length) {
    return (
      <div className="surface mx-auto max-w-sm p-8 text-center">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-primary-soft text-2xl">
          🥤
        </div>
        <h3 className="section-title mb-1">The menu is empty</h3>
        <p className="text-sm text-gray-500">No drinks are available right now. Please check back soon.</p>
      </div>
    );
  }

  return (
    <div className="w-full">
      {/* Search Bar */}
      <div className="mb-4">
        <div className="relative">
          <AiOutlineSearch className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
          <input
            type="search"
            placeholder="Search for drinks..."
            aria-label="Search for drinks"
            value={searchTerm}
            onChange={handleSearch}
            className="field rounded-2xl py-3 pl-11 pr-10 text-base shadow-sm"
          />
          {searchTerm && (
            <button
              onClick={clearSearch}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-gray-400 hover:bg-gray-100 hover:text-gray-600"
            >
              ✕
            </button>
          )}
        </div>
        
        {searchTerm && (
          <p className="mt-2 text-sm text-gray-500" aria-live="polite">
            {activeSearch.length > 0 
              ? `Found ${activeSearch.length} drink${activeSearch.length !== 1 ? "s" : ""}`
              : 'No drinks found'
            }
          </p>
        )}
      </div>

      {/* Category Buttons */}
      <div className="-mx-4 mb-5 px-4 sm:mx-0 sm:px-0">
        <div className="flex gap-2 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" role="tablist">
          {categories.map((category, index) => (
            <button
              key={category.id}
              role="tab"
              aria-selected={activeCategory === index}
              onClick={() => handleCategoryClick(index)}
              className={`chip ${activeCategory === index ? "chip-active" : ""}`}
            >
              {category.nameCategory}
            </button>
          ))}
        </div>
      </div>

      {/* Category Title */}
      <div className="mb-3 flex items-center justify-between">
        <h2 className="section-title sm:text-xl">
          {categories[activeCategory]?.nameCategory}
          <span className="ml-2 text-sm font-medium text-gray-400">{filteredDrinks.length}</span>
        </h2>
        
        {searchTerm && (
          <span className="badge bg-primary-soft text-primary-ink">
            Filtered
          </span>
        )}
      </div>

      {/* Products Grid */}
      <div>
        {filteredDrinks.length > 0 ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
            {filteredDrinks.map((drink) => (
              <Card
                key={drink.id}
                id={drink.id}
                image={drink.image}
                title={drink.title}
                price={drink.price}
                sizes={drink.sizes}
                isAvailable={drink.isAvailable}
                onClick={() => onCardClick(drink)}
              />
            ))}
          </div>
        ) : (
          <div className="surface px-6 py-10 text-center">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-primary-soft text-2xl">
              🔍
            </div>
            <h3 className="section-title mb-1">No drinks found</h3>
            <p className="text-sm text-gray-500">
              {searchTerm 
                ? `No drinks match "${searchTerm}" in this category`
                : "No drinks available in this category"
              }
            </p>
            {searchTerm && (
              <button onClick={clearSearch} className="btn-outline mt-4">
                Clear search
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default CategorySelector;