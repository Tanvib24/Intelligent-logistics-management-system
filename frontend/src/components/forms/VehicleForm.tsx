import { useState, FormEvent } from 'react';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';
import { Button } from '../ui/Button';
import { ValidationError, validateRequired, validatePositiveNumber, validateMinLength } from '../../utils/validation';

interface VehicleFormData {
  registration_number: string;
  type: string;
  capacity: string;
  status: string;
  current_location: string;
}

interface VehicleFormProps {
  initialData?: any;
  onSubmit: (data: VehicleFormData) => Promise<void>;
  onCancel: () => void;
}

const statusOptions = [
  { value: 'available', label: 'Available' },
  { value: 'in_use', label: 'In Use' },
  { value: 'maintenance', label: 'Maintenance' },
];

export const VehicleForm = ({ initialData, onSubmit, onCancel }: VehicleFormProps) => {
  const [formData, setFormData] = useState<VehicleFormData>({
    registration_number: initialData?.registration_number || '',
    type: initialData?.type || '',
    capacity: initialData?.capacity?.toString() || '',
    status: initialData?.status || 'available',
    current_location: initialData?.current_location || '',
  });

  const [errors, setErrors] = useState<ValidationError>({});
  const [loading, setLoading] = useState(false);

  const validate = (): boolean => {
    const newErrors: ValidationError = {};

    const regError = validateRequired(formData.registration_number, 'Registration number');
    if (regError) {
      newErrors.registration_number = regError;
    } else {
      const minError = validateMinLength(formData.registration_number, 3, 'Registration number');
      if (minError) newErrors.registration_number = minError;
    }

    const typeError = validateRequired(formData.type, 'Vehicle type');
    if (typeError) {
      newErrors.type = typeError;
    } else {
      const minError = validateMinLength(formData.type, 2, 'Vehicle type');
      if (minError) newErrors.type = minError;
    }

    const capacityError = validateRequired(formData.capacity, 'Capacity');
    if (capacityError) {
      newErrors.capacity = capacityError;
    } else {
      const posError = validatePositiveNumber(formData.capacity, 'Capacity');
      if (posError) newErrors.capacity = posError;
    }

    const statusError = validateRequired(formData.status, 'Status');
    if (statusError) newErrors.status = statusError;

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

  const handleChange = (field: keyof VehicleFormData, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }));
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <Input
        label="Registration Number"
        required
        value={formData.registration_number}
        onChange={(e) => handleChange('registration_number', e.target.value)}
        error={errors.registration_number}
        disabled={loading}
        placeholder="e.g., ABC-1234"
      />

      <Input
        label="Vehicle Type"
        required
        value={formData.type}
        onChange={(e) => handleChange('type', e.target.value)}
        error={errors.type}
        disabled={loading}
        placeholder="e.g., Truck, Van, Motorcycle"
      />

      <Input
        label="Capacity (kg)"
        type="number"
        required
        value={formData.capacity}
        onChange={(e) => handleChange('capacity', e.target.value)}
        error={errors.capacity}
        disabled={loading}
        placeholder="e.g., 1000"
      />

      <Select
        label="Status"
        required
        value={formData.status}
        onChange={(e) => handleChange('status', e.target.value)}
        options={statusOptions}
        error={errors.status}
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
          {loading ? 'Saving...' : initialData ? 'Update Vehicle' : 'Create Vehicle'}
        </Button>
      </div>
    </form>
  );
};
