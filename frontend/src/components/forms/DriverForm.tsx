import { useState, FormEvent } from 'react';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';
import { Button } from '../ui/Button';
import { ValidationError, validateRequired, validateMinLength, validatePhone } from '../../utils/validation';

interface DriverFormData {
  name: string;
  license_number: string;
  phone: string;
  status: string;
}

interface DriverFormProps {
  initialData?: any;
  onSubmit: (data: DriverFormData) => Promise<void>;
  onCancel: () => void;
}

const statusOptions = [
  { value: 'available', label: 'Available' },
  { value: 'on_duty', label: 'On Duty' },
  { value: 'off_duty', label: 'Off Duty' },
];

export const DriverForm = ({ initialData, onSubmit, onCancel }: DriverFormProps) => {
  const [formData, setFormData] = useState<DriverFormData>({
    name: initialData?.name || '',
    license_number: initialData?.license_number || '',
    phone: initialData?.phone || '',
    status: initialData?.status || 'available',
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

    const licenseError = validateRequired(formData.license_number, 'License number');
    if (licenseError) {
      newErrors.license_number = licenseError;
    } else {
      const minError = validateMinLength(formData.license_number, 5, 'License number');
      if (minError) newErrors.license_number = minError;
    }

    const phoneError = validateRequired(formData.phone, 'Phone');
    if (phoneError) {
      newErrors.phone = phoneError;
    } else {
      const formatError = validatePhone(formData.phone, 'Phone');
      if (formatError) newErrors.phone = formatError;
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

  const handleChange = (field: keyof DriverFormData, value: string) => {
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
        placeholder="e.g., John Doe"
      />

      <Input
        label="License Number"
        required
        value={formData.license_number}
        onChange={(e) => handleChange('license_number', e.target.value)}
        error={errors.license_number}
        disabled={loading}
        placeholder="e.g., DL-1234567890"
      />

      <Input
        label="Phone"
        type="tel"
        required
        value={formData.phone}
        onChange={(e) => handleChange('phone', e.target.value)}
        error={errors.phone}
        disabled={loading}
        placeholder="10-digit phone number"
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

      <div className="flex justify-end gap-3 pt-4">
        <Button type="button" variant="outline" onClick={onCancel} disabled={loading}>
          Cancel
        </Button>
        <Button type="submit" disabled={loading}>
          {loading ? 'Saving...' : initialData ? 'Update Driver' : 'Create Driver'}
        </Button>
      </div>
    </form>
  );
};
