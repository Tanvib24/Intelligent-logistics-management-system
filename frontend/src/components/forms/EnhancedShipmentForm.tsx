/**
 * Enhanced Shipment Form with Map-Based Location Selection
 * 
 * Supports:
 * - Manual address input
 * - Map-based location pinning
 * - Role-based access control
 * - Backend API integration
 */

import { useState, useEffect, FormEvent } from 'react';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';
import { Button } from '../ui/Button';
import { LocationPicker, LocationData } from '../map/LocationPicker';
import { ValidationError, validateRequired } from '../../utils/validation';
import { useUserRole } from '../../hooks/useUserRole';
import api from '../../services/api';

interface DeliveryAddress {
  street: string;
  city: string;
  state: string;
  pincode: string;
  latitude?: number;
  longitude?: number;
}

interface ShipmentItem {
  productName: string;
  quantity: number;
  unit: string;
}

interface EnhancedShipmentFormData {
  msmeId: string;
  warehouseId: string;
  buyerMsmeId: string;
  deliveryAddress: DeliveryAddress;
  items: ShipmentItem[];
  priority: 'low' | 'normal' | 'high' | 'urgent';
  notes: string;
}

interface EnhancedShipmentFormProps {
  initialData?: any;
  onSubmit: (data: EnhancedShipmentFormData) => Promise<void>;
  onCancel: () => void;
}

export const EnhancedShipmentForm = ({
  initialData,
  onSubmit,
  onCancel,
}: EnhancedShipmentFormProps) => {
  const userRole = useUserRole();

  const [formData, setFormData] = useState<EnhancedShipmentFormData>({
    msmeId: initialData?.msmeId || userRole.msmeId || '',
    warehouseId: initialData?.warehouseId || '',
    buyerMsmeId: initialData?.buyerMsmeId || '',
    deliveryAddress: initialData?.deliveryAddress || {
      street: '',
      city: '',
      state: '',
      pincode: '',
      latitude: undefined,
      longitude: undefined,
    },
    items: initialData?.items || [{ productName: '', quantity: 1, unit: 'kg' }],
    priority: initialData?.priority || 'normal',
    notes: initialData?.notes || '',
  });

  const [errors, setErrors] = useState<ValidationError>({});
  const [loading, setLoading] = useState(false);
  const [warehouses, setWarehouses] = useState<any[]>([]);
  const [msmes, setMsmes] = useState<any[]>([]);

  useEffect(() => {
    fetchOptions();
  }, []);

  const fetchOptions = async () => {
    try {
      // Fetch warehouses
      const warehousesRes = await api.get('/warehouses');
      const warehousesData = warehousesRes.data.data || warehousesRes.data;
      
      // Handle both array and object with warehouses property
      let warehousesList = [];
      if (Array.isArray(warehousesData)) {
        warehousesList = warehousesData;
      } else if (warehousesData && Array.isArray(warehousesData.warehouses)) {
        warehousesList = warehousesData.warehouses;
      }
      
      console.log('Fetched warehouses:', warehousesList);
      setWarehouses(warehousesList);

      // Fetch MSMEs from database - we'll create a simple endpoint or use a workaround
      // For now, fetch from a test query to get real MSME IDs
      try {
        // Try to get MSMEs from shipments data (they have buyer_msme_id)
        const shipmentsRes = await api.get('/shipments?limit=100');
        const shipmentsData = shipmentsRes.data.data || shipmentsRes.data;
        const shipments = shipmentsData.shipments || [];
        
        // Extract unique buyer MSMEs
        const uniqueMsmes = new Map();
        shipments.forEach((shipment: any) => {
          if (shipment.buyerMsmeId) {
            uniqueMsmes.set(shipment.buyerMsmeId, {
              id: shipment.buyerMsmeId,
              name: `MSME ${shipment.buyerMsmeId.substring(0, 8)}`
            });
          }
        });
        
        const msmesList = Array.from(uniqueMsmes.values());
        console.log('Fetched MSMEs from shipments:', msmesList);
        
        if (msmesList.length > 0) {
          setMsmes(msmesList);
        } else {
          // Fallback: use some known MSME IDs from the database
          setMsmes([
            { id: 'b10f0da1-01a9-46c5-9905-6d8fd2ef6fd5', name: 'Agarwal PLC' },
            { id: '2f5a1deb-5dc9-46a4-ae69-ad6abd2ce8ae', name: 'Sahota PLC' },
            { id: '04716de3-4a59-430e-95e2-1fe33bd33528', name: 'Ravel, Chadha and Dhawan' },
            { id: 'e97fb681-c8e8-41b8-b2da-7f0015be3292', name: 'Wable LLC' },
          ]);
        }
      } catch (msmeError) {
        console.error('Failed to fetch MSMEs, using fallback:', msmeError);
        // Use known MSME IDs as fallback
        setMsmes([
          { id: 'b10f0da1-01a9-46c5-9905-6d8fd2ef6fd5', name: 'Agarwal PLC' },
          { id: '2f5a1deb-5dc9-46a4-ae69-ad6abd2ce8ae', name: 'Sahota PLC' },
          { id: '04716de3-4a59-430e-95e2-1fe33bd33528', name: 'Ravel, Chadha and Dhawan' },
          { id: 'e97fb681-c8e8-41b8-b2da-7f0015be3292', name: 'Wable LLC' },
        ]);
      }
    } catch (error) {
      console.error('Failed to fetch options:', error);
      setWarehouses([]);
      setMsmes([]);
    }
  };

  const handleLocationSelect = (location: LocationData) => {
    // Parse address to extract components
    const addressParts = location.address.split(',').map(p => p.trim());
    
    setFormData(prev => ({
      ...prev,
      deliveryAddress: {
        street: addressParts[0] || location.address,
        city: addressParts[1] || '',
        state: addressParts[2] || '',
        pincode: prev.deliveryAddress.pincode, // Keep existing pincode
        latitude: location.latitude,
        longitude: location.longitude,
      },
    }));

    // Clear address errors
    setErrors(prev => ({
      ...prev,
      'deliveryAddress.street': '',
      'deliveryAddress.city': '',
      'deliveryAddress.state': '',
    }));
  };

  const validate = (): boolean => {
    const newErrors: ValidationError = {};

    // Validate warehouse
    const warehouseError = validateRequired(formData.warehouseId, 'Warehouse');
    if (warehouseError) newErrors.warehouseId = warehouseError;

    // Validate buyer MSME
    const buyerError = validateRequired(formData.buyerMsmeId, 'Buyer MSME');
    if (buyerError) newErrors.buyerMsmeId = buyerError;

    // Validate delivery address
    const streetError = validateRequired(formData.deliveryAddress.street, 'Street address');
    if (streetError) newErrors['deliveryAddress.street'] = streetError;

    const cityError = validateRequired(formData.deliveryAddress.city, 'City');
    if (cityError) newErrors['deliveryAddress.city'] = cityError;

    const stateError = validateRequired(formData.deliveryAddress.state, 'State');
    if (stateError) newErrors['deliveryAddress.state'] = stateError;

    const pincodeError = validateRequired(formData.deliveryAddress.pincode, 'Pincode');
    if (pincodeError) {
      newErrors['deliveryAddress.pincode'] = pincodeError;
    } else if (!/^\d{6}$/.test(formData.deliveryAddress.pincode)) {
      newErrors['deliveryAddress.pincode'] = 'Pincode must be 6 digits';
    }

    // Validate items
    if (formData.items.length === 0) {
      newErrors.items = 'At least one item is required';
    } else {
      formData.items.forEach((item, index) => {
        if (!item.productName.trim()) {
          newErrors[`items.${index}.productName`] = 'Product name is required';
        }
        if (item.quantity <= 0) {
          newErrors[`items.${index}.quantity`] = 'Quantity must be positive';
        }
        if (!item.unit.trim()) {
          newErrors[`items.${index}.unit`] = 'Unit is required';
        }
      });
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    if (!validate()) return;

    setLoading(true);
    try {
      console.log('Submitting form data:', JSON.stringify(formData, null, 2));
      await onSubmit(formData);
    } catch (error: any) {
      console.error('Form submission error:', error);
      console.error('Error response:', JSON.stringify(error.response?.data, null, 2));
      
      // Extract detailed error message
      let errorMsg = 'Failed to create shipment';
      
      if (error.response?.data) {
        const data = error.response.data;
        
        // Handle validation errors
        if (data.error?.details) {
          errorMsg = `Validation Error:\n${data.error.details.map((d: any) => `- ${d.message}`).join('\n')}`;
        } else if (data.error?.message) {
          errorMsg = data.error.message;
        } else if (data.message) {
          errorMsg = data.message;
        } else if (typeof data === 'string') {
          errorMsg = data;
        }
      }
      
      alert(`Error: ${errorMsg}`);
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (field: string, value: any) => {
    setFormData(prev => {
      const keys = field.split('.');
      if (keys.length === 1) {
        return { ...prev, [field]: value };
      } else if (keys.length === 2) {
        return {
          ...prev,
          [keys[0]]: {
            ...(prev as any)[keys[0]],
            [keys[1]]: value,
          },
        };
      }
      return prev;
    });

    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }));
    }
  };

  const addItem = () => {
    setFormData(prev => ({
      ...prev,
      items: [...prev.items, { productName: '', quantity: 1, unit: 'kg' }],
    }));
  };

  const removeItem = (index: number) => {
    setFormData(prev => ({
      ...prev,
      items: prev.items.filter((_, i) => i !== index),
    }));
  };

  const updateItem = (index: number, field: keyof ShipmentItem, value: any) => {
    setFormData(prev => ({
      ...prev,
      items: prev.items.map((item, i) =>
        i === index ? { ...item, [field]: value } : item
      ),
    }));

    // Clear error for this item field
    const errorKey = `items.${index}.${field}`;
    if (errors[errorKey]) {
      setErrors(prev => ({ ...prev, [errorKey]: '' }));
    }
  };

  // Check if user can create shipments
  if (!userRole.canCreateShipments) {
    return (
      <div className="p-6 text-center">
        <p className="text-red-600 font-medium">
          You do not have permission to create shipments.
        </p>
        <p className="text-gray-600 mt-2">
          Only Admin and MSME Seller roles can create shipments.
        </p>
        <Button onClick={onCancel} className="mt-4">
          Close
        </Button>
      </div>
    );
  }

  // Check if user has msmeId (required for creating shipments)
  if (!userRole.msmeId) {
    return (
      <div className="p-6 text-center">
        <p className="text-red-600 font-medium">
          Cannot create shipment: No MSME association found.
        </p>
        <p className="text-gray-600 mt-2">
          Your account is not associated with an MSME. Please contact your administrator to link your account to an MSME.
        </p>
        <p className="text-sm text-gray-500 mt-3">
          Current role: {userRole.role}
        </p>
        <Button onClick={onCancel} className="mt-4">
          Close
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6 max-h-[80vh] overflow-y-auto px-1">
      {/* Warehouse Selection */}
      <Select
        label="Origin Warehouse"
        required
        value={formData.warehouseId}
        onChange={(e) => handleChange('warehouseId', e.target.value)}
        options={warehouses.map(w => ({ 
          value: w.warehouse_id || w.id, 
          label: w.name || w.warehouse_name || 'Unnamed Warehouse' 
        }))}
        error={errors.warehouseId}
        disabled={loading}
      />

      {/* Buyer MSME Selection */}
      <Select
        label="Buyer MSME"
        required
        value={formData.buyerMsmeId}
        onChange={(e) => handleChange('buyerMsmeId', e.target.value)}
        options={msmes.map(m => ({ value: m.id, label: m.name }))}
        error={errors.buyerMsmeId}
        disabled={loading}
      />

      {/* Delivery Address with Map */}
      <div className="border border-gray-200 rounded-lg p-4 bg-gray-50">
        <h3 className="text-lg font-semibold mb-4">Delivery Address</h3>

        <LocationPicker
          initialLocation={
            formData.deliveryAddress.latitude && formData.deliveryAddress.longitude
              ? {
                  address: `${formData.deliveryAddress.street}, ${formData.deliveryAddress.city}`,
                  latitude: formData.deliveryAddress.latitude,
                  longitude: formData.deliveryAddress.longitude,
                }
              : undefined
          }
          onLocationSelect={handleLocationSelect}
          label="Select Delivery Location"
          placeholder="Enter delivery address or click on map"
          className="mb-4"
        />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input
            label="Street Address"
            required
            value={formData.deliveryAddress.street}
            onChange={(e) => handleChange('deliveryAddress.street', e.target.value)}
            error={errors['deliveryAddress.street']}
            disabled={loading}
          />

          <Input
            label="City"
            required
            value={formData.deliveryAddress.city}
            onChange={(e) => handleChange('deliveryAddress.city', e.target.value)}
            error={errors['deliveryAddress.city']}
            disabled={loading}
          />

          <Input
            label="State"
            required
            value={formData.deliveryAddress.state}
            onChange={(e) => handleChange('deliveryAddress.state', e.target.value)}
            error={errors['deliveryAddress.state']}
            disabled={loading}
          />

          <Input
            label="Pincode"
            required
            value={formData.deliveryAddress.pincode}
            onChange={(e) => handleChange('deliveryAddress.pincode', e.target.value)}
            error={errors['deliveryAddress.pincode']}
            disabled={loading}
            placeholder="6-digit pincode"
          />
        </div>
      </div>

      {/* Items */}
      <div className="border border-gray-200 rounded-lg p-4 bg-gray-50">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-semibold">Items</h3>
          <Button type="button" variant="outline" size="sm" onClick={addItem} disabled={loading}>
            + Add Item
          </Button>
        </div>

        {errors.items && (
          <p className="text-red-600 text-sm mb-3">{errors.items}</p>
        )}

        <div className="space-y-3">
          {formData.items.map((item, index) => (
            <div key={index} className="grid grid-cols-12 gap-2 items-start">
              <div className="col-span-5">
                <Input
                  label={index === 0 ? 'Product Name' : ''}
                  required
                  value={item.productName}
                  onChange={(e) => updateItem(index, 'productName', e.target.value)}
                  error={errors[`items.${index}.productName`]}
                  disabled={loading}
                  placeholder="e.g., Rice Bags"
                />
              </div>

              <div className="col-span-3">
                <Input
                  label={index === 0 ? 'Quantity' : ''}
                  type="number"
                  required
                  value={item.quantity}
                  onChange={(e) => updateItem(index, 'quantity', parseFloat(e.target.value))}
                  error={errors[`items.${index}.quantity`]}
                  disabled={loading}
                  min="0.01"
                  step="0.01"
                />
              </div>

              <div className="col-span-3">
                <Select
                  label={index === 0 ? 'Unit' : ''}
                  required
                  value={item.unit}
                  onChange={(e) => updateItem(index, 'unit', e.target.value)}
                  options={[
                    { value: 'kg', label: 'Kilograms' },
                    { value: 'pieces', label: 'Pieces' },
                    { value: 'liters', label: 'Liters' },
                    { value: 'boxes', label: 'Boxes' },
                    { value: 'tons', label: 'Tons' },
                  ]}
                  error={errors[`items.${index}.unit`]}
                  disabled={loading}
                />
              </div>

              <div className="col-span-1 flex items-end">
                {formData.items.length > 1 && (
                  <Button
                    type="button"
                    variant="danger"
                    size="sm"
                    onClick={() => removeItem(index)}
                    disabled={loading}
                    className="w-full"
                  >
                    ×
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Priority */}
      <Select
        label="Priority"
        required
        value={formData.priority}
        onChange={(e) => handleChange('priority', e.target.value)}
        options={[
          { value: 'low', label: 'Low' },
          { value: 'normal', label: 'Normal' },
          { value: 'high', label: 'High' },
          { value: 'urgent', label: 'Urgent' },
        ]}
        error={errors.priority}
        disabled={loading}
      />

      {/* Notes */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Notes (Optional)
        </label>
        <textarea
          value={formData.notes}
          onChange={(e) => handleChange('notes', e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          rows={3}
          maxLength={500}
          placeholder="Any special instructions or notes..."
          disabled={loading}
        />
        <p className="text-xs text-gray-500 mt-1">
          {formData.notes.length}/500 characters
        </p>
      </div>

      {/* Form Actions */}
      <div className="flex justify-end gap-3 pt-4 border-t">
        <Button type="button" variant="outline" onClick={onCancel} disabled={loading}>
          Cancel
        </Button>
        <Button type="submit" disabled={loading}>
          {loading ? 'Creating...' : initialData ? 'Update Shipment' : 'Create Shipment'}
        </Button>
      </div>
    </form>
  );
};
