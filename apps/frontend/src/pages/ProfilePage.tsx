import { useState } from 'react';

import { useAuth } from '../hooks/useAuth';

import {
  ChangePasswordTab,
  DataExportTab,
  DeleteAccountTab,
  PersonalInformationTab,
  SessionsTab,
  TabNavigation,
  type TabId,
} from './profile';

/**
 * Profile page with tab navigation for user settings
 */
export function ProfilePage() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<TabId>('personal-information');

  return (
    <div className="flex flex-1 flex-col items-center p-4 sm:p-8 w-full overflow-x-hidden">
      <h1 className="text-3xl font-bold mb-8">Profile</h1>

      <div className="flex flex-col lg:flex-row gap-6 w-full max-w-6xl mx-auto">
        <TabNavigation activeTab={activeTab} onTabChange={setActiveTab} />

        <div className="flex-1 min-w-0">
          {activeTab === 'personal-information' && user && <PersonalInformationTab user={user} />}
          {activeTab === 'change-password' && <ChangePasswordTab />}
          {activeTab === 'sessions' && <SessionsTab />}
          {activeTab === 'data-export' && <DataExportTab />}
          {activeTab === 'delete-account' && <DeleteAccountTab />}
        </div>
      </div>
    </div>
  );
}
