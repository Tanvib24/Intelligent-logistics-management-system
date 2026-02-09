import { useState, FormEvent } from 'react';
import { Input } from '../ui/Input';
import { Button } from '../ui/Button';
import { ValidationError, validateRequired, validateMinLength, validatePositiveNumber, validateNonNegativeNumber, validateMax } from '../../utils/validation';

interface WarehouseFormData {
  name: string;
  location: string;
  capacity: string;
  current_stock: string;
}

interface WarehouseFormProps {
  initialData?: any;
  onSubmit: (data: WarehouseFormData) => Promise<void>;
  onCancel: () => void;
}

export const WarehouseForm = ({ initialData, onSubmit, onCancel }: WarehouseFormProps) => {
  const [formData, setFormData] = useState<WarehouseFormData>({
    name: initialData?.name || '',
    location: initialData?.location || '',
    capacity: initialData?.capacity?.toString() || '',
    current_stock: initialData?.current_stock?.toString() || '',
  });

  const [errors, setErrors] = useState<ValidationError>({});
  const [loading, setLoading] = useState(false);

  const validate = (): boolean => {
    const newErrors: ValidationError = {};

    const nameError = validateRequired(formData.name, 'Name');
    if (nameError) {
      newErrors.name = nameError;
    } else {
      const minError = validateMinLength(formData.name, 2, 'Name');
      if (minError) newErrors.name = minError;
    }

    const locationError = validateRequired(formData.location, 'Location');
    if (locationError) {
      newErrors.location = locationError;
    } else {
      const minError = validateMinLength(formData.location, 3, 'Location');
      if (minError) newErrors.location = minError;
    }

    const capacityError = validateRequired(formData.capacity, 'Capacity');
    if (capacityError) {
      newErrors.capacity = capacityError;
    } else {
      const posError = validatePositiveNumber(formData.capacity, 'Capacity');
      if (posError) newErrors.capacity = posError;
    }

    const stockError = validateRequired(formData.current_stock, 'Current stock');
    if (stockError) {
      newErrors.current_stock = stockError;
    } else {
      const nonNegError = validateNonNegativeNumber(formData.current_stock, 'Current stock');
      if (nonNegError) {
        newErrors.current_stock = nonNegError;
      } else if (formData.capacity) {
        const maxError = validateMax(Number(formData.current_stock), Number(formData.capacity), 'Current stock');
        if (maxError) newErrors.current_stock = maxError;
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

  const handleChange = (field: keyof WarehouseFormData, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }));
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <Input
        label="Name"
        required
        value={formData.name}
        onChange={(e) => handleChange('name', e.target.value)}
        error={errors.name}
        disabled={loading}
        placeholder="e.g., Main Warehouse"
      />

      <Input
        label="Location"
        required
        value={formData.location}
        onChange={(e) => handleChange('location', e.target.value)}
        error={errors.location}
        disabled={loading}
        placeholder="e.g., 123 Main St, City"
      />

      <Input
        label="Capacity (units)"
        type="number"
        required
        value={formData.capacity}
        onChange={(e) => handleChange('capacity', e.target.value)}
        error={errors.capacity}
        disabled={loading}
        placeholder="e.g., 10000"
      />

      <Input
        label="Current Stock (units)"
        type="number"
        required
        value={formData.current_stock}
        onChange={(e) => handleChange('current_stock', e.target.value)}
        error={errors.current_stock}
        disabled={loading}
        placeholder="e.g., 5000"
      />

      <div className="flex justify-end gap-3 pt-4">
        <Button type="button" variant="outline" onClick={onCancel} disabled={loading}>
          Cancel
        </Button>
        <Button type="submit" disabled={loading}>
          {loading ? 'Saving...' : initialData ? 'Update Warehouse' : 'Create Warehouse'}
        </Button>
      </div>
    </form>
  );
};
