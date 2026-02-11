import { useEffect, useState } from 'react';
import { User, Phone, Edit, Trash2 } from 'lucide-react';
import { Card, CardContent } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Modal } from '../components/ui/Modal';
import { DeleteConfirmation } from '../components/ui/DeleteConfirmation';
import { DriverForm } from '../components/forms/DriverForm';
import { Driver } from '../types';
import api from '../services/api';
import { toastService } from '../services/toast.service';

export const Drivers = () => {
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [loading, setLoading] = useState(true);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [selectedDriver, setSelectedDriver] = useState<Driver | null>(null);

  useEffect(() => {
    fetchDrivers();
  }, []);

  const fetchDrivers = async () => {
    try {
      setLoading(true);
      const response = await api.get('/drivers');
      // Backend returns { success: true, data: { drivers: [...], pagination: {...} } }
      const responseData = response.data.data || response.data;
      const driversData = responseData.drivers || responseData;
      setDrivers(Array.isArray(driversData) ? driversData : []);
    } catch (error) {
      console.error('Failed to fetch drivers:', error);
      setDrivers([]);
      toastService.error('Failed to load drivers');
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async (data: any) => {
    try {
      await api.post('/drivers', data);
      toastService.success('Driver created successfully');
      setIsCreateModalOpen(false);
      fetchDrivers();
    } catch (error: any) {
      const message = error.response?.data?.message || 'Failed to create driver';
      toastService.error(message);
      throw error;
    }
  };

  const handleEdit = async (data: any) => {
    if (!selectedDriver) return;
    
    try {
      await api.put(`/drivers/${selectedDriver.id}`, data);
      toastService.success('Driver updated successfully');
      setIsEditModalOpen(false);
      setSelectedDriver(null);
      fetchDrivers();
    } catch (error: any) {
      const message = error.response?.data?.message || 'Failed to update driver';
      toastService.error(message);
      throw error;
    }
  };

  const handleDelete = async () => {
    if (!selectedDriver) return;
    
    try {
      await api.delete(`/drivers/${selectedDriver.id}`);
      toastService.success('Driver deleted successfully');
      setIsDeleteModalOpen(false);
      setSelectedDriver(null);
      fetchDrivers();
    } catch (error: any) {
      const message = error.response?.data?.message || 'Failed to delete driver';
      toastService.error(message);
      throw error;
    }
  };

  const openEditModal = (driver: Driver) => {
    setSelectedDriver(driver);
    setIsEditModalOpen(true);
  };

  const openDeleteModal = (driver: Driver) => {
    setSelectedDriver(driver);
    setIsDeleteModalOpen(true);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'available':
        return 'bg-green-900/30 text-green-400 border border-green-500/30';
      case 'on_duty':
        return 'bg-primary/20 text-primary border border-primary/30';
      case 'off_duty':
        return 'bg-background-lighter text-text-muted border border-primary/20';
      default:
        return 'bg-background-lighter text-text-muted border border-primary/20';
    }
  };

  if (loading) {
    return <div className="text-center py-12 text-text">Loading drivers...</div>;
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-6 sm:mb-8">
        <h1 className="text-2xl sm:text-3xl font-bold text-text">Drivers</h1>
        <Button onClick={() => setIsCreateModalOpen(true)}>
          <User className="h-4 w-4 mr-2" />
          <span className="hidden sm:inline">Add Driver</span>
          <span className="sm:hidden">Add</span>
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
        {drivers.map((driver) => (
          <Card key={driver.id}>
            <CardContent className="p-4 sm:p-6">
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center space-x-3 min-w-0 flex-1">
                  <div className="bg-primary/20 p-2 sm:p-3 rounded-lg flex-shrink-0">
                    <User className="h-5 w-5 sm:h-6 sm:w-6 text-primary" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="font-semibold text-text truncate">{driver.name}</h3>
                    <p className="text-xs sm:text-sm text-text-muted truncate">{driver.license_number}</p>
                  </div>
                </div>
                <span className={`px-2 sm:px-3 py-1 rounded-full text-xs font-medium flex-shrink-0 ml-2 ${getStatusColor(driver.status)}`}>
                  {driver.status.replace('_', ' ').toUpperCase()}
                </span>
              </div>

              <div className="space-y-2 mb-4">
                <div className="flex items-center space-x-2 text-xs sm:text-sm">
                  <Phone className="h-4 w-4 text-text-muted flex-shrink-0" />
                  <span className="text-text-muted truncate">{driver.phone}</span>
                </div>
              </div>

              <div className="flex gap-2 pt-4 border-t border-primary/20">
                <Button variant="outline" size="sm" onClick={() => openEditModal(driver)} className="flex-1">
                  <Edit className="h-4 w-4 mr-1" />
                  <span className="hidden sm:inline">Edit</span>
                </Button>
                <Button variant="danger" size="sm" onClick={() => openDeleteModal(driver)}>
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}

        {drivers.length === 0 && (
          <Card className="col-span-full">
            <CardContent className="p-8 sm:p-12 text-center">
              <User className="h-12 w-12 sm:h-16 sm:w-16 text-text-muted mx-auto mb-4" />
              <h3 className="text-base sm:text-lg font-semibold text-text mb-2">No drivers yet</h3>
              <p className="text-sm sm:text-base text-text-muted mb-6">Get started by adding your first driver</p>
              <Button onClick={() => setIsCreateModalOpen(true)}>
                <User className="h-4 w-4 mr-2" />
                Add First Driver
              </Button>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Create Modal */}
      <Modal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        title="Add New Driver"
      >
        <DriverForm
          onSubmit={handleCreate}
          onCancel={() => setIsCreateModalOpen(false)}
        />
      </Modal>

      {/* Edit Modal */}
      <Modal
        isOpen={isEditModalOpen}
        onClose={() => {
          setIsEditModalOpen(false);
          setSelectedDriver(null);
        }}
        title="Edit Driver"
      >
        <DriverForm
          initialData={selectedDriver}
          onSubmit={handleEdit}
          onCancel={() => {
            setIsEditModalOpen(false);
            setSelectedDriver(null);
          }}
        />
      </Modal>

      {/* Delete Confirmation */}
      <DeleteConfirmation
        isOpen={isDeleteModalOpen}
        onClose={() => {
          setIsDeleteModalOpen(false);
          setSelectedDriver(null);
        }}
        onConfirm={handleDelete}
        entityType="driver"
        entityName={selectedDriver?.name || ''}
      />
    </div>
  );
};
