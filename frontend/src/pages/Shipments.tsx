import { useEffect, useState } from 'react';
import { Package, MapPin, Clock, Edit, Trash2, Map } from 'lucide-react';
import { Card, CardContent } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Modal } from '../components/ui/Modal';
import { DeleteConfirmation } from '../components/ui/DeleteConfirmation';
import { EnhancedShipmentForm } from '../components/forms/EnhancedShipmentForm';
import { Shipment } from '../types';
import { useUserRole, filterShipmentsByRole } from '../hooks/useUserRole';
import api from '../services/api';
import { toastService } from '../services/toast.service';

export const Shipments = () => {
  const userRole = useUserRole();
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [filteredShipments, setFilteredShipments] = useState<Shipment[]>([]);
  const [loading, setLoading] = useState(true);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [selectedShipment, setSelectedShipment] = useState<Shipment | null>(null);

  useEffect(() => {
    fetchShipments();
  }, []);

  const fetchShipments = async () => {
    try {
      setLoading(true);
      const response = await api.get('/shipments');
      // Backend returns { success: true, data: { shipments: [...], pagination: {...} } }
      const responseData = response.data.data || response.data;
      const shipmentsData = responseData.shipments || responseData;
      const allShipments = Array.isArray(shipmentsData) ? shipmentsData : [];
      
      setShipments(allShipments);
      
      // Apply role-based filtering
      const filtered = filterShipmentsByRole(allShipments, userRole);
      setFilteredShipments(filtered);
    } catch (error) {
      console.error('Failed to fetch shipments:', error);
      setShipments([]);
      setFilteredShipments([]);
      toastService.error('Failed to load shipments');
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async (data: any) => {
    try {
      await api.post('/shipments', data);
      toastService.success('Shipment created successfully');
      setIsCreateModalOpen(false);
      fetchShipments();
    } catch (error: any) {
      const message = error.response?.data?.message || 'Failed to create shipment';
      toastService.error(message);
      throw error;
    }
  };

  const handleEdit = async (data: any) => {
    if (!selectedShipment) return;
    
    try {
      await api.put(`/shipments/${selectedShipment.id}`, data);
      toastService.success('Shipment updated successfully');
      setIsEditModalOpen(false);
      setSelectedShipment(null);
      fetchShipments();
    } catch (error: any) {
      const message = error.response?.data?.message || 'Failed to update shipment';
      toastService.error(message);
      throw error;
    }
  };

  const handleDelete = async () => {
    if (!selectedShipment) return;
    
    try {
      await api.delete(`/shipments/${selectedShipment.id}`);
      toastService.success('Shipment deleted successfully');
      setIsDeleteModalOpen(false);
      setSelectedShipment(null);
      fetchShipments();
    } catch (error: any) {
      const message = error.response?.data?.message || 'Failed to delete shipment';
      toastService.error(message);
      throw error;
    }
  };

  const openEditModal = (shipment: Shipment) => {
    setSelectedShipment(shipment);
    setIsEditModalOpen(true);
  };

  const openDeleteModal = (shipment: Shipment) => {
    setSelectedShipment(shipment);
    setIsDeleteModalOpen(true);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'delivered':
        return 'bg-green-100 text-green-800';
      case 'in_transit':
        return 'bg-blue-100 text-blue-800';
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'cancelled':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  if (loading) {
    return <div className="text-center py-12">Loading shipments...</div>;
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Shipments</h1>
          <p className="text-gray-600 mt-1">
            {userRole.role === 'Super_Admin' && 'Viewing all shipments across all MSMEs'}
            {userRole.role === 'Admin' && 'Viewing shipments for your MSME'}
            {userRole.role === 'MSME_Seller' && 'Viewing shipments you created'}
            {userRole.role === 'MSME_Buyer' && 'Viewing shipments destined to you'}
          </p>
        </div>
        {userRole.canCreateShipments && (
          <Button onClick={() => setIsCreateModalOpen(true)}>
            <Package className="h-4 w-4 mr-2" />
            New Shipment
          </Button>
        )}
      </div>

      <div className="grid gap-6">
        {filteredShipments.map((shipment) => (
          <Card key={shipment.id}>
            <CardContent className="p-6">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center space-x-3 mb-4">
                    <Package className="h-5 w-5 text-blue-600" />
                    <h3 className="text-lg font-semibold text-gray-900">
                      {shipment.tracking_number}
                    </h3>
                    <span className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(shipment.status)}`}>
                      {shipment.status.replace('_', ' ').toUpperCase()}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="flex items-start space-x-2">
                      <MapPin className="h-4 w-4 text-gray-400 mt-1" />
                      <div>
                        <p className="text-sm font-medium text-gray-700">Origin</p>
                        <p className="text-sm text-gray-600">Warehouse #{shipment.origin_warehouse_id}</p>
                      </div>
                    </div>

                    <div className="flex items-start space-x-2">
                      <MapPin className="h-4 w-4 text-gray-400 mt-1" />
                      <div>
                        <p className="text-sm font-medium text-gray-700">Destination</p>
                        <p className="text-sm text-gray-600">Warehouse #{shipment.destination_warehouse_id}</p>
                      </div>
                    </div>

                    <div className="flex items-start space-x-2">
                      <Clock className="h-4 w-4 text-gray-400 mt-1" />
                      <div>
                        <p className="text-sm font-medium text-gray-700">Estimated Delivery</p>
                        <p className="text-sm text-gray-600">
                          {new Date(shipment.estimated_delivery).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                  </div>

                  {shipment.current_location && (
                    <div className="mt-4 p-3 bg-blue-50 rounded-lg">
                      <p className="text-sm text-blue-900">
                        <span className="font-medium">Current Location:</span> {shipment.current_location}
                      </p>
                    </div>
                  )}
                </div>

                <div className="flex gap-2 ml-4">
                  {userRole.canEditShipments && (
                    <Button variant="outline" size="sm" onClick={() => openEditModal(shipment)}>
                      <Edit className="h-4 w-4" />
                    </Button>
                  )}
                  {userRole.canDeleteShipments && (
                    <Button variant="danger" size="sm" onClick={() => openDeleteModal(shipment)}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  )}
                  <Button variant="outline" size="sm" onClick={() => window.location.href = '/tracking'}>
                    <Map className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}

        {filteredShipments.length === 0 && (
          <Card>
            <CardContent className="p-12 text-center">
              <Package className="h-16 w-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-900 mb-2">No shipments yet</h3>
              <p className="text-gray-600 mb-6">
                {userRole.canCreateShipments
                  ? 'Get started by creating your first shipment'
                  : 'No shipments available for your role'}
              </p>
              {userRole.canCreateShipments && (
                <Button onClick={() => setIsCreateModalOpen(true)}>
                  <Package className="h-4 w-4 mr-2" />
                  Create First Shipment
                </Button>
              )}
            </CardContent>
          </Card>
        )}
      </div>

      {/* Create Modal */}
      <Modal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        title="Create New Shipment"
        size="large"
      >
        <EnhancedShipmentForm
          onSubmit={handleCreate}
          onCancel={() => setIsCreateModalOpen(false)}
        />
      </Modal>

      {/* Edit Modal */}
      <Modal
        isOpen={isEditModalOpen}
        onClose={() => {
          setIsEditModalOpen(false);
          setSelectedShipment(null);
        }}
        title="Edit Shipment"
        size="large"
      >
        <EnhancedShipmentForm
          initialData={selectedShipment}
          onSubmit={handleEdit}
          onCancel={() => {
            setIsEditModalOpen(false);
            setSelectedShipment(null);
          }}
        />
      </Modal>

      {/* Delete Confirmation */}
      <DeleteConfirmation
        isOpen={isDeleteModalOpen}
        onClose={() => {
          setIsDeleteModalOpen(false);
          setSelectedShipment(null);
        }}
        onConfirm={handleDelete}
        entityType="shipment"
        entityName={selectedShipment?.tracking_number || ''}
      />
    </div>
  );
};
