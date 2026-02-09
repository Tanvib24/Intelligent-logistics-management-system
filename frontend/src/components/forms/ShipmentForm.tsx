import { useState, useEffect, FormEvent } from 'react';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';
import { Button } from '../ui/Button';
import { ValidationError, validateRequired, validateDate, validateDateAfter } from '../../utils/validation';
import api from '../../services/api';

interface ShipmentFormData {
  tracking_number: string;
  origin_warehouse_id: string;
  destination_warehouse_id: string;
  vehicle_id: string;
  driver_id: string;
  scheduled_pickup: string;
  estimated_delivery: string;
  current_location: string;
}

interface ShipmentFormProps {
  initialData?: any;
  onSubmit: (data: ShipmentFormData) => Promise<void>;
  onCancel: () => void;
}

export const ShipmentForm = ({ initialData, onSubmit, onCancel }: ShipmentFormProps) => {
  const [formData, setFormData] = useState<ShipmentFormData>({
    tracking_number: initialData?.tracking_number || '',
    origin_warehouse_id: initialData?.origin_warehouse_id || '',
    destination_warehouse_id: initialData?.destination_warehouse_id || '',
    vehicle_id: initialData?.vehicle_id || '',
    driver_id: initialData?.driver_id || '',
    scheduled_pickup: initialData?.scheduled_pickup || '',
    estimated_delivery: initialData?.estimated_delivery || '',
    current_location: initialData?.current_location || '',
  });

  const [errors, setErrors] = useState<ValidationError>({});
  const [loading, setLoading] = useState(false);
  const [warehouses, setWarehouses] = useState<any[]>([]);
  const [vehicles, setVehicles] = useState<any[]>([]);
  const [drivers, setDrivers] = useState<any[]>([]);

  useEffect(() => {
    fetchOptions();
  }, []);

  const fetchOptions = async () => {
    try {
      const [warehousesRes, vehiclesRes, driversRes] = await Promise.all([
        api.get('/warehouses'),
        api.get('/vehicles'),
        api.get('/drivers'),
      ]);

      const warehousesData = warehousesRes.data.data || warehousesRes.data;
      const vehiclesData = vehiclesRes.data.data || vehiclesRes.data;
      const driversData = driversRes.data.data || driversRes.data;

      setWarehouses(Array.isArray(warehousesData) ? warehousesData : []);
      setVehicles(Array.isArray(vehiclesData) ? vehiclesData : []);
      setDrivers(Array.isArray(driversData) ? driversData : []);
    } catch (error) {
      console.error('Failed to fetch options:', error);
      setWarehouses([]);
      setVehicles([]);
      setDrivers([]);
    }
  };

  const validate = (): boolean => {
    const newErrors: ValidationError = {};

    const trackingError = validateRequired(formData.tracking_number, 'Tracking number');
    if (trackingError) newErrors.tracking_number = trackingError;

    const originError = validateRequired(formData.origin_warehouse_id, 'Origin warehouse');
    if (originError) newErrors.origin_warehouse_id = originError;

    const destError = validateRequired(formData.destination_warehouse_id, 'Destination warehouse');
    if (destError) newErrors.destination_warehouse_id = destError;

    if (formData.origin_warehouse_id === formData.destination_warehouse_id) {
      newErrors.destination_warehouse_id = 'Destination must be different from origin';
    }

    const vehicleError = validateRequired(formData.vehicle_id, 'Vehicle');
    if (vehicleError) newErrors.vehicle_id = vehicleError;

    const driverError = validateRequired(formData.driver_id, 'Driver');
    if (driverError) newErrors.driver_id = driverError;

    const pickupError = validateRequired(formData.scheduled_pickup, 'Scheduled pickup');
    if (pickupError) {
      newErrors.scheduled_pickup = pickupError;
    } else {
      const dateError = validateDate(formData.scheduled_pickup, 'Scheduled pickup');
      if (dateError) newErrors.scheduled_pickup = dateError;
    }

    const deliveryError = validateRequired(formData.estimated_delivery, 'Estimated delivery');
    if (deliveryError) {
      newErrors.estimated_delivery = deliveryError;
    } else {
      const dateError = validateDate(formData.estimated_delivery, 'Estimated delivery');
      if (dateError) {
        newErrors.estimated_delivery = dateError;
      } else if (formData.scheduled_pickup) {
        const afterError = validateDateAfter(
          formData.estimated_delivery,
          formData.scheduled_pickup,
          'Estimated delivery',
          'scheduled pickup'
        );
        if (afterError) newErrors.estimated_delivery = afterError;
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    
    if (!validate()) return;

    setLoading(true);
    try {
      await onSubmit(formData);
    } catch (error) {
      console.error('Form submission error:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (field: keyof ShipmentFormData, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }));
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <Input
        label="Tracking Number"
        required
        value={formData.tracking_number}
        onChange={(e) => handleChange('tracking_number', e.target.value)}
        error={errors.tracking_number}
        disabled={loading}
      />

      <Select
        label="Origin Warehouse"
        required
        value={formData.origin_warehouse_id}
        onChange={(e) => handleChange('origin_warehouse_id', e.target.value)}
        options={warehouses.map(w => ({ value: w.id, label: w.name }))}
        error={errors.origin_warehouse_id}
        disabled={loading}
      />

      <Select
        label="Destination Warehouse"
        required
        value={formData.destination_warehouse_id}
        onChange={(e) => handleChange('destination_warehouse_id', e.target.value)}
        options={warehouses.map(w => ({ value: w.id, label: w.name }))}
        error={errors.destination_warehouse_id}
        disabled={loading}
      />

      <Select
        label="Vehicle"
        required
        value={formData.vehicle_id}
        onChange={(e) => handleChange('vehicle_id', e.target.value)}
        options={vehicles.map(v => ({ value: v.id, label: `${v.registration_number} (${v.type})` }))}
        error={errors.vehicle_id}
        disabled={loading}
      />

      <Select
        label="Driver"
        required
        value={formData.driver_id}
        onChange={(e) => handleChange('driver_id', e.target.value)}
        options={drivers.map(d => ({ value: d.id, label: d.name }))}
        error={errors.driver_id}
        disabled={loading}
      />

      <Input
        label="Scheduled Pickup"
        type="datetime-local"
        required
        value={formData.scheduled_pickup}
        onChange={(e) => handleChange('scheduled_pickup', e.target.value)}
        error={errors.scheduled_pickup}
        disabled={loading}
      />

      <Input
        label="Estimated Delivery"
        type="datetime-local"
        required
        value={formData.estimated_delivery}
        onChange={(e) => handleChange('estimated_delivery', e.target.value)}
        error={errors.estimated_delivery}
        disabled={loading}
      />

      <Input
        label="Current Location"
        value={formData.current_location}
        onChange={(e) => handleChange('current_location', e.target.value)}
        error={errors.current_location}
        disabled={loading}
        placeholder="Optional"
      />

      <div className="flex justify-end gap-3 pt-4">
        <Button type="button" variant="outline" onClick={onCancel} disabled={loading}>
          Cancel
        </Button>
        <Button type="submit" disabled={loading}>
          {loading ? 'Saving...' : initialData ? 'Update Shipment' : 'Create Shipment'}
        </Button>
      </div>
    </form>
  );
};
