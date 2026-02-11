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
        return 'bg-green-900/30 text-green-400 border border-green-500/30';
      case 'in_transit':
        return 'bg-primary/20 text-primary border border-primary/30';
      case 'pending':
        return 'bg-yellow-900/30 text-yellow-400 border border-yellow-500/30';
      case 'cancelled':
        return 'bg-red-900/30 text-red-400 border border-red-500/30';
      default:
        return 'bg-background-lighter text-text-muted border border-primary/20';
    }
  };

  if (loading) {
    return <div className="text-center py-12 text-text">Loading shipments...</div>;
  }

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 mb-6 sm:mb-8">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-text">Shipments</h1>
          <p className="text-sm sm:text-base text-text-muted mt-1">
            {userRole.role === 'Super_Admin' && 'Viewing all shipments across all MSMEs'}
            {userRole.role === 'Admin' && 'Viewing shipments for your MSME'}
            {userRole.role === 'MSME_Seller' && 'Viewing shipments you created'}
            {userRole.role === 'MSME_Buyer' && 'Viewing shipments destined to you'}
          </p>
        </div>
        {userRole.canCreateShipments && (
          <Button onClick={() => setIsCreateModalOpen(true)}>
            <Package className="h-4 w-4 mr-2" />
            <span className="hidden sm:inline">New Shipment</span>
            <span className="sm:hidden">New</span>
          </Button>
        )}
      </div>

      <div className="grid gap-4 sm:gap-6">
        {filteredShipments.map((shipment) => (
          <Card key={shipment.id}>
            <CardContent className="p-4 sm:p-6">
              <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 sm:gap-3 mb-4">
                    <Package className="h-5 w-5 text-primary flex-shrink-0" />
                    <h3 className="text-base sm:text-lg font-semibold text-text truncate">
                      {shipment.tracking_number}
                    </h3>
                    <span className={`px-2 sm:px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(shipment.status)}`}>
                      {shipment.status.replace('_', ' ').toUpperCase()}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
                    <div className="flex items-start space-x-2">
                      <MapPin className="h-4 w-4 text-text-muted mt-1 flex-shrink-0" />
                      <div className="min-w-0">
                        <p className="text-xs sm:text-sm font-medium text-text">Origin</p>
                        <p className="text-xs sm:text-sm text-text-muted truncate">Warehouse #{shipment.origin_warehouse_id}</p>
                      </div>
                    </div>

                    <div className="flex items-start space-x-2">
                      <MapPin className="h-4 w-4 text-text-muted mt-1 flex-shrink-0" />
                      <div className="min-w-0">
                        <p className="text-xs sm:text-sm font-medium text-text">Destination</p>
                        <p className="text-xs sm:text-sm text-text-muted truncate">Warehouse #{shipment.destination_warehouse_id}</p>
                      </div>
                    </div>

                    <div className="flex items-start space-x-2">
                      <Clock className="h-4 w-4 text-text-muted mt-1 flex-shrink-0" />
                      <div className="min-w-0">
                        <p className="text-xs sm:text-sm font-medium text-text">Estimated Delivery</p>
                        <p className="text-xs sm:text-sm text-text-muted">
                          {new Date(shipment.estimated_delivery).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                  </div>

                  {shipment.current_location && (
                    <div className="mt-4 p-3 bg-primary/10 border border-primary/30 rounded-lg">
                      <p className="text-xs sm:text-sm text-text">
                        <span className="font-medium">Current Location:</span> {shipment.current_location}
                      </p>
                    </div>
                  )}
                </div>

                <div className="flex lg:flex-col gap-2">
                  {userRole.canEditShipments && (
                    <Button variant="outline" size="sm" onClick={() => openEditModal(shipment)} className="flex-1 lg:flex-none">
                      <Edit className="h-4 w-4" />
                    </Button>
                  )}
                  {userRole.canDeleteShipments && (
                    <Button variant="danger" size="sm" onClick={() => openDeleteModal(shipment)} className="flex-1 lg:flex-none">
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  )}
                  <Button variant="outline" size="sm" onClick={() => window.location.href = '/tracking'} className="flex-1 lg:flex-none">
                    <Map className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}

        {filteredShipments.length === 0 && (
          <Card>
            <CardContent className="p-8 sm:p-12 text-center">
              <Package className="h-12 w-12 sm:h-16 sm:w-16 text-text-muted mx-auto mb-4" />
              <h3 className="text-base sm:text-lg font-semibold text-text mb-2">No shipments yet</h3>
              <p className="text-sm sm:text-base text-text-muted mb-6">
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
