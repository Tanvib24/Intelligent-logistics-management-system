import { useEffect, useState } from 'react';
import { Warehouse as WarehouseIcon, MapPin, Edit, Trash2 } from 'lucide-react';
import { Card, CardContent } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Modal } from '../components/ui/Modal';
import { DeleteConfirmation } from '../components/ui/DeleteConfirmation';
import { WarehouseForm } from '../components/forms/WarehouseForm';
import { Warehouse } from '../types';
import api from '../services/api';
import { toastService } from '../services/toast.service';

export const Warehouses = () => {
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [loading, setLoading] = useState(true);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [selectedWarehouse, setSelectedWarehouse] = useState<Warehouse | null>(null);

  useEffect(() => {
    fetchWarehouses();
  }, []);

  const fetchWarehouses = async () => {
    try {
      setLoading(true);
      const response = await api.get('/warehouses');
      // Backend returns { success: true, data: { warehouses: [...], pagination: {...} } }
      const responseData = response.data.data || response.data;
      const warehousesData = responseData.warehouses || responseData;
      setWarehouses(Array.isArray(warehousesData) ? warehousesData : []);
    } catch (error) {
      console.error('Failed to fetch warehouses:', error);
      setWarehouses([]);
      toastService.error('Failed to load warehouses');
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async (data: any) => {
    try {
      await api.post('/warehouses', data);
      toastService.success('Warehouse created successfully');
      setIsCreateModalOpen(false);
      fetchWarehouses();
    } catch (error: any) {
      const message = error.response?.data?.message || 'Failed to create warehouse';
      toastService.error(message);
      throw error;
    }
  };

  const handleEdit = async (data: any) => {
    if (!selectedWarehouse) return;
    
    try {
      await api.put(`/warehouses/${selectedWarehouse.id}`, data);
      toastService.success('Warehouse updated successfully');
      setIsEditModalOpen(false);
      setSelectedWarehouse(null);
      fetchWarehouses();
    } catch (error: any) {
      const message = error.response?.data?.message || 'Failed to update warehouse';
      toastService.error(message);
      throw error;
    }
  };

  const handleDelete = async () => {
    if (!selectedWarehouse) return;
    
    try {
      await api.delete(`/warehouses/${selectedWarehouse.id}`);
      toastService.success('Warehouse deleted successfully');
      setIsDeleteModalOpen(false);
      setSelectedWarehouse(null);
      fetchWarehouses();
    } catch (error: any) {
      const message = error.response?.data?.message || 'Failed to delete warehouse';
      toastService.error(message);
      throw error;
    }
  };

  const openEditModal = (warehouse: Warehouse) => {
    setSelectedWarehouse(warehouse);
    setIsEditModalOpen(true);
  };

  const openDeleteModal = (warehouse: Warehouse) => {
    setSelectedWarehouse(warehouse);
    setIsDeleteModalOpen(true);
  };

  const getUtilizationPercentage = (current: number, capacity: number) => {
    return Math.round((current / capacity) * 100);
  };

  const getUtilizationColor = (percentage: number) => {
    if (percentage >= 90) return 'bg-red-500';
    if (percentage >= 70) return 'bg-yellow-500';
    return 'bg-green-500';
  };

  if (loading) {
    return <div className="text-center py-12">Loading warehouses...</div>;
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Warehouses</h1>
        <Button onClick={() => setIsCreateModalOpen(true)}>
          <WarehouseIcon className="h-4 w-4 mr-2" />
          Add Warehouse
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {warehouses.map((warehouse) => {
          const utilization = getUtilizationPercentage(warehouse.current_stock, warehouse.capacity);
          
          return (
            <Card key={warehouse.id}>
              <CardContent className="p-6">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center space-x-3">
                    <div className="bg-blue-100 p-3 rounded-lg">
                      <WarehouseIcon className="h-6 w-6 text-blue-600" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-gray-900">{warehouse.name}</h3>
                      <div className="flex items-center space-x-1 text-sm text-gray-600">
                        <MapPin className="h-3 w-3" />
                        <span>{warehouse.location}</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="space-y-3 mb-4">
                  <div>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="text-gray-600">Capacity:</span>
                      <span className="font-medium text-gray-900">{warehouse.capacity} units</span>
                    </div>
                    <div className="flex justify-between text-sm mb-2">
                      <span className="text-gray-600">Current Stock:</span>
                      <span className="font-medium text-gray-900">{warehouse.current_stock} units</span>
                    </div>
                    
                    {/* Utilization Bar */}
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className={`h-2 rounded-full transition-all ${getUtilizationColor(utilization)}`}
                        style={{ width: `${utilization}%` }}
                      />
                    </div>
                    <p className="text-xs text-gray-600 mt-1">{utilization}% utilized</p>
                  </div>
                </div>

                <div className="flex gap-2 pt-4 border-t border-gray-200">
                  <Button variant="outline" size="sm" onClick={() => openEditModal(warehouse)} className="flex-1">
                    <Edit className="h-4 w-4 mr-1" />
                    Edit
                  </Button>
                  <Button variant="danger" size="sm" onClick={() => openDeleteModal(warehouse)}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          );
        })}

        {warehouses.length === 0 && (
          <Card className="col-span-full">
            <CardContent className="p-12 text-center">
              <WarehouseIcon className="h-16 w-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-900 mb-2">No warehouses yet</h3>
              <p className="text-gray-600 mb-6">Get started by adding your first warehouse</p>
              <Button onClick={() => setIsCreateModalOpen(true)}>
                <WarehouseIcon className="h-4 w-4 mr-2" />
                Add First Warehouse
              </Button>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Create Modal */}
      <Modal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        title="Add New Warehouse"
      >
        <WarehouseForm
          onSubmit={handleCreate}
          onCancel={() => setIsCreateModalOpen(false)}
        />
      </Modal>

      {/* Edit Modal */}
      <Modal
        isOpen={isEditModalOpen}
        onClose={() => {
          setIsEditModalOpen(false);
          setSelectedWarehouse(null);
        }}
        title="Edit Warehouse"
      >
        <WarehouseForm
          initialData={selectedWarehouse}
          onSubmit={handleEdit}
          onCancel={() => {
            setIsEditModalOpen(false);
            setSelectedWarehouse(null);
          }}
        />
      </Modal>

      {/* Delete Confirmation */}
      <DeleteConfirmation
        isOpen={isDeleteModalOpen}
        onClose={() => {
          setIsDeleteModalOpen(false);
          setSelectedWarehouse(null);
        }}
        onConfirm={handleDelete}
        entityType="warehouse"
        entityName={selectedWarehouse?.name || ''}
      />
    </div>
  );
};
