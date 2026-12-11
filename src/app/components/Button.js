import React from 'react'

const Button = ({ onClick, children, className }) => {
  return (
    <button
      onClick={onClick}
      className={`btn-primary px-6 shadow-sm ${className || ""}`}
    >
      {children}
    </button>
  );
};

export default Button;
