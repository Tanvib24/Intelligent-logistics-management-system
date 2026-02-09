import { useEffect, useState } from 'react';
import { Truck, Edit, Trash2 } from 'lucide-react';
import { Card, CardContent } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Modal } from '../components/ui/Modal';
import { DeleteConfirmation } from '../components/ui/DeleteConfirmation';
import { VehicleForm } from '../components/forms/VehicleForm';
import { Vehicle } from '../types';
import api from '../services/api';
import { toastService } from '../services/toast.service';

export const Vehicles = () => {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [selectedVehicle, setSelectedVehicle] = useState<Vehicle | null>(null);

  useEffect(() => {
    fetchVehicles();
  }, []);

  const fetchVehicles = async () => {
    try {
      setLoading(true);
      const response = await api.get('/vehicles');
      // Backend returns { success: true, data: { vehicles: [...], pagination: {...} } }
      const responseData = response.data.data || response.data;
      const vehiclesData = responseData.vehicles || responseData;
      setVehicles(Array.isArray(vehiclesData) ? vehiclesData : []);
    } catch (error) {
      console.error('Failed to fetch vehicles:', error);
      setVehicles([]);
      toastService.error('Failed to load vehicles');
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async (data: any) => {
    try {
      await api.post('/vehicles', data);
      toastService.success('Vehicle created successfully');
      setIsCreateModalOpen(false);
      fetchVehicles();
    } catch (error: any) {
      const message = error.response?.data?.message || 'Failed to create vehicle';
      toastService.error(message);
      throw error;
    }
  };

  const handleEdit = async (data: any) => {
    if (!selectedVehicle) return;
    
    try {
      await api.put(`/vehicles/${selectedVehicle.id}`, data);
      toastService.success('Vehicle updated successfully');
      setIsEditModalOpen(false);
      setSelectedVehicle(null);
      fetchVehicles();
    } catch (error: any) {
      const message = error.response?.data?.message || 'Failed to update vehicle';
      toastService.error(message);
      throw error;
    }
  };

  const handleDelete = async () => {
    if (!selectedVehicle) return;
    
    try {
      await api.delete(`/vehicles/${selectedVehicle.id}`);
      toastService.success('Vehicle deleted successfully');
      setIsDeleteModalOpen(false);
      setSelectedVehicle(null);
      fetchVehicles();
    } catch (error: any) {
      const message = error.response?.data?.message || 'Failed to delete vehicle';
      toastService.error(message);
      throw error;
    }
  };

  const openEditModal = (vehicle: Vehicle) => {
    setSelectedVehicle(vehicle);
    setIsEditModalOpen(true);
  };

  const openDeleteModal = (vehicle: Vehicle) => {
    setSelectedVehicle(vehicle);
    setIsDeleteModalOpen(true);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'available':
        return 'bg-green-100 text-green-800';
      case 'in_use':
        return 'bg-blue-100 text-blue-800';
      case 'maintenance':
        return 'bg-yellow-100 text-yellow-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  if (loading) {
    return <div className="text-center py-12">Loading vehicles...</div>;
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Vehicles</h1>
        <Button onClick={() => setIsCreateModalOpen(true)}>
          <Truck className="h-4 w-4 mr-2" />
          Add Vehicle
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {vehicles.map((vehicle) => (
          <Card key={vehicle.id}>
            <CardContent className="p-6">
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center space-x-3">
                  <div className="bg-blue-100 p-3 rounded-lg">
                    <Truck className="h-6 w-6 text-blue-600" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900">{vehicle.registration_number}</h3>
                    <p className="text-sm text-gray-600">{vehicle.type}</p>
                  </div>
                </div>
                <span className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(vehicle.status)}`}>
                  {vehicle.status.replace('_', ' ').toUpperCase()}
                </span>
              </div>

              <div className="space-y-2 mb-4">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Capacity:</span>
                  <span className="font-medium text-gray-900">{vehicle.capacity} kg</span>
                </div>
                {vehicle.current_location && (
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Location:</span>
                    <span className="font-medium text-gray-900">{vehicle.current_location}</span>
                  </div>
                )}
              </div>

              <div className="flex gap-2 pt-4 border-t border-gray-200">
                <Button variant="outline" size="sm" onClick={() => openEditModal(vehicle)} className="flex-1">
                  <Edit className="h-4 w-4 mr-1" />
                  Edit
                </Button>
                <Button variant="danger" size="sm" onClick={() => openDeleteModal(vehicle)}>
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}

        {vehicles.length === 0 && (
          <Card className="col-span-full">
            <CardContent className="p-12 text-center">
              <Truck className="h-16 w-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-900 mb-2">No vehicles yet</h3>
              <p className="text-gray-600 mb-6">Get started by adding your first vehicle</p>
              <Button onClick={() => setIsCreateModalOpen(true)}>
                <Truck className="h-4 w-4 mr-2" />
                Add First Vehicle
              </Button>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Create Modal */}
      <Modal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        title="Add New Vehicle"
      >
        <VehicleForm
          onSubmit={handleCreate}
          onCancel={() => setIsCreateModalOpen(false)}
        />
      </Modal>

      {/* Edit Modal */}
      <Modal
        isOpen={isEditModalOpen}
        onClose={() => {
          setIsEditModalOpen(false);
          setSelectedVehicle(null);
        }}
        title="Edit Vehicle"
      >
        <VehicleForm
          initialData={selectedVehicle}
          onSubmit={handleEdit}
          onCancel={() => {
            setIsEditModalOpen(false);
            setSelectedVehicle(null);
          }}
        />
      </Modal>

      {/* Delete Confirmation */}
      <DeleteConfirmation
        isOpen={isDeleteModalOpen}
        onClose={() => {
          setIsDeleteModalOpen(false);
          setSelectedVehicle(null);
        }}
        onConfirm={handleDelete}
        entityType="vehicle"
        entityName={selectedVehicle?.registration_number || ''}
      />
    </div>
  );
};
