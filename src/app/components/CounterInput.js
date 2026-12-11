"use client";
import React from 'react';
import { MdRemove, MdAdd } from "react-icons/md";

const CounterInput = ({ value = 1, onChange, min = 1, max = 100 }) => {
  const handleDecrement = () => {
    if (value > min) {
      onChange(value - 1);
    }
  };

  const handleIncrement = () => {
    if (value < max) {
      onChange(value + 1);
    }
  };

  const handleChange = (e) => {
    const newValue = parseInt(e.target.value, 10);
    if (!isNaN(newValue) && newValue >= min && newValue <= max) {
      onChange(newValue);
    }
  };

  return (
    <div className="flex items-center">
      <button
        type="button"
        onClick={handleDecrement}
        disabled={value <= min}
        aria-label="Decrease quantity"
        className="inline-flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-primary-soft text-secondary transition-colors hover:bg-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-40"
      >
        <MdRemove className="h-4 w-4" />
      </button>
      <input
        type="text"
        value={value}
        onChange={handleChange}
        inputMode="numeric"
        aria-label="Quantity"
        className="mx-1.5 w-10 rounded-lg border border-gray-200 py-1 text-center font-semibold text-gray-900 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary-soft"
      />
      <button
        type="button"
        onClick={handleIncrement}
        disabled={value >= max}
        aria-label="Increase quantity"
        className="inline-flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-primary-soft text-secondary transition-colors hover:bg-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-40"
      >
        <MdAdd className="h-4 w-4" />
      </button>
    </div>
  );
};

export default CounterInput;