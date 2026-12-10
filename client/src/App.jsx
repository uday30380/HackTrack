import { useCallback, useState } from 'react';
import {
  createApplication,
  deleteApplication,
  updateApplication,
} from './api/applications';
import ApplicationForm from './components/ApplicationForm';
import ConfirmDialog from './components/ConfirmDialog';
import Navbar from './components/Navbar';
import ApplicationsPage from './pages/ApplicationsPage';
import DashboardPage from './pages/DashboardPage';

function App() {
  const [activePage, setActivePage] = useState('dashboard');
  const [initialStatusFilter, setInitialStatusFilter] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);

  const [formState, setFormState] = useState({
    isOpen: false,
    application: null,
  });

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const triggerRefresh = () => {
    setRefreshKey((prev) => prev + 1);
  };

  const openAddForm = () => {
    setFormState({ isOpen: true, application: null });
  };

  const openEditForm = (application) => {
    setFormState({ isOpen: true, application });
  };

  const closeForm = () => {
    setFormState({ isOpen: false, application: null });
  };

  const handleFormSubmit = async (payload) => {
    if (formState.application?._id) {
      await updateApplication(formState.application._id, payload);
    } else {
      await createApplication(payload);
    }
    closeForm();
    triggerRefresh();
  };

  const openDeleteConfirm = (application) => {
    setDeleteError('');
    setDeleteTarget(application);
  };

  const closeDeleteConfirm = () => {
    if (!isDeleting) {
      setDeleteError('');
      setDeleteTarget(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget?._id) return;

    setIsDeleting(true);
    setDeleteError('');
    try {
      await deleteApplication(deleteTarget._id);
      setDeleteTarget(null);
      triggerRefresh();
    } catch (error) {
      setDeleteError(error.message || 'Failed to delete application');
    } finally {
      setIsDeleting(false);
    }
  };

  const handleSelectStatusFromDashboard = (status) => {
    setInitialStatusFilter(status);
    setActivePage('applications');
  };

  const clearInitialStatus = useCallback(() => {
    setInitialStatusFilter('');
  }, []);

  return (
    <div className="app-shell">
      <Navbar
        activePage={activePage}
        onNavigate={setActivePage}
        onAddClick={openAddForm}
      />

      <main className="container main-content">
        {activePage === 'dashboard' ? (
          <DashboardPage
            refreshKey={refreshKey}
            onSelectStatus={handleSelectStatusFromDashboard}
            onAddClick={openAddForm}
            onEdit={openEditForm}
            onDelete={openDeleteConfirm}
          />
        ) : (
          <ApplicationsPage
            refreshKey={refreshKey}
            initialStatusFilter={initialStatusFilter}
            onClearInitialStatus={clearInitialStatus}
            onAddClick={openAddForm}
            onEdit={openEditForm}
            onDelete={openDeleteConfirm}
          />
        )}
      </main>

      {formState.isOpen && (
        <ApplicationForm
          initialData={formState.application}
          onClose={closeForm}
          onSubmit={handleFormSubmit}
        />
      )}

      <ConfirmDialog
        application={deleteTarget}
        isDeleting={isDeleting}
        errorMessage={deleteError}
        onCancel={closeDeleteConfirm}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}

export default App;
