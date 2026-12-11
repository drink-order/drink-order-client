"use client";

import React, { useState, useEffect } from 'react';

const Card = ({ id, image, title, price, sizes, onClick, isAvailable = true }) => {
  const [imageSrc, setImageSrc] = useState(image || "/default-drink.jpg");
  const [imageError, setImageError] = useState(false);
  const [imageLoaded, setImageLoaded] = useState(false);

  // Optimize image URL for better performance
  const optimizeImageUrl = (url) => {
    if (!url || url === "/default-drink.jpg") return url;
    
    // If it's a URL from a service that supports image optimization
    if (url.includes('cloudinary.com')) {
      // Add Cloudinary transformations for small card size
      return url.replace('/upload/', '/upload/w_300,h_300,c_fill,f_auto,q_auto/');
    } else if (url.includes('amazonaws.com') || url.includes('s3.')) {
      // For AWS S3, you could add query parameters if your backend supports image resizing
      return `${url}?w=300&h=300&fit=cover&format=webp`;
    }
    
    // Return original URL if no optimization available
    return url;
  };

  // Update image source when image prop changes
  useEffect(() => {
    setImageLoaded(false);
    if (image) {
      const optimizedUrl = optimizeImageUrl(image);
      setImageSrc(optimizedUrl);
      setImageError(false);
    } else {
      setImageSrc("/default-drink.jpg");
    }
  }, [image]);

  const handleImageError = () => {
    if (imageSrc !== "/default-drink.jpg") {
      // First try the default image
      setImageSrc("/default-drink.jpg");
      setImageLoaded(false);
    } else {
      // If even default image fails, show placeholder
      setImageError(true);
    }
  };

  const handleImageLoad = () => {
    setImageLoaded(true);
  };
  // Handle price display - show smallest size price if sizes exist
  const getDisplayPrice = () => {
    if (sizes && sizes.length > 0) {
      const lowestPrice = Math.min(...sizes.map(size => parseFloat(size.price)));
      return lowestPrice.toFixed(2);
    }
    return !isNaN(parseFloat(price)) && isFinite(price) ? parseFloat(price).toFixed(2) : 'N/A';
  };

  const displayPrice = getDisplayPrice();
  const priceText = sizes && sizes.length > 1 ? `From $${displayPrice}` : `$${displayPrice}`;

  return (
    <div 
      role="button"
      tabIndex={isAvailable ? 0 : -1}
      aria-disabled={!isAvailable}
      aria-label={`${title}, ${priceText}${!isAvailable ? ", unavailable" : ""}`}
      className={`group flex flex-col overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
        isAvailable ? 'cursor-pointer hover:-translate-y-0.5 hover:border-primary hover:shadow-md' : 'cursor-not-allowed opacity-60'
      }`} 
      onClick={isAvailable ? onClick : undefined}
      onKeyDown={(e) => {
        if (isAvailable && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          onClick?.();
        }
      }}
    >
      {/* Product Image */}
      <div className="relative aspect-[4/3] overflow-hidden bg-gray-50">
        {!imageError ? (
          <>
            {/* Loading placeholder */}
            {!imageLoaded && (
              <div className="absolute inset-0 flex animate-pulse items-center justify-center bg-gray-100">
                <svg className="h-8 w-8 text-gray-300" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M4 3a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V5a2 2 0 00-2-2H4zm12 12H4l4-8 3 6 2-4 3 6z" clipRule="evenodd" />
                </svg>
              </div>
            )}
            
            <img 
              src={imageSrc} 
              alt={title} 
              className={`h-full w-full object-cover object-center transition-all duration-300 group-hover:scale-105 ${
                imageLoaded ? 'opacity-100' : 'opacity-0'
              }`}
              onError={handleImageError}
              onLoad={handleImageLoad}
              loading="lazy"
            />
          </>
        ) : (
          /* Fallback placeholder when all images fail */
          <div className="flex h-full w-full items-center justify-center bg-gray-100">
            <svg 
              className="h-12 w-12 text-gray-300" 
              fill="currentColor" 
              viewBox="0 0 20 20"
            >
              <path fillRule="evenodd" d="M4 3a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V5a2 2 0 00-2-2H4zm12 12H4l4-8 3 6 2-4 3 6z" clipRule="evenodd" />
            </svg>
          </div>
        )}
        
        {/* Availability Overlay */}
        {!isAvailable && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/50">
            <span className="badge bg-white text-gray-800">
              Unavailable
            </span>
          </div>
        )}
        
        {/* Size Badge */}
        {sizes && sizes.length > 1 && isAvailable && (
          <span className="badge absolute left-2 top-2 bg-white/90 text-secondary shadow-sm">
            {sizes.length} sizes
          </span>
        )}
      </div>

      {/* Product Details */}
      <div className="flex flex-1 flex-col gap-2 p-3">
        <h3 className="line-clamp-2 text-sm font-semibold leading-snug text-gray-900" title={title}>
          {title}
        </h3>

        <div className="mt-auto flex items-center justify-between gap-2">
          <span className="text-sm font-bold text-secondary">
            {priceText}
          </span>
          
          <span
            aria-hidden="true"
            className={`flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full text-lg font-bold leading-none transition-colors duration-200 ${
              isAvailable 
                ? 'bg-primary text-secondary group-hover:bg-primary-dark' 
                : 'bg-gray-200 text-gray-400'
            }`}
          >
            +
          </span>
        </div>
      </div>
    </div>
  );
};

export default Card;