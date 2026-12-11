"use client";
import React from 'react';
import UserProfile from '../../../components/UserProfile';
import SignOutButton from '../../../components/Signout';

const Profile = () => {
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <UserProfile />
      <div className="surface p-5 sm:p-6">
        <h3 className="section-title mb-4">Account actions</h3>
        <SignOutButton />
      </div>
    </div>
  );
};

export default Profile;
