"use client";
import React from 'react';
import UserProfile from '../components/UserProfile';
import SignOutButton from '../components/Signout';

const Account = () => {
  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-2xl mx-auto px-4 pt-6 pb-28 space-y-4">
        <UserProfile />
        <div className="surface p-5 sm:p-6">
          <h3 className="section-title mb-3">Account Actions</h3>
          <SignOutButton />
        </div>
      </div>
    </div>
  );
};

export default Account;