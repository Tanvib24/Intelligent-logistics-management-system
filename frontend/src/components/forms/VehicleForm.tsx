import { useState, FormEvent } from 'react';
import { Input } from '../ui/Input';
import { Select } from '../ui/Select';
import { Button } from '../ui/Button';
import { ValidationError, validateRequired, validatePositiveNumber, validateMinLength } from '../../utils/validation';

interface VehicleFormData {
  vehicleNumber: string;
  vehicleType: string;
  make: string;
  model: string;
  year: string;
  capacity: {
    weight: string;
    volume?: string;
  };
  registrationExpiry: string;
  insuranceExpiry: string;
  pucExpiry: string;
  fuelType: string;
}

interface VehicleFormProps {
  initialData?: any;
  onSubmit: (data: any) => Promise<void>;
  onCancel: () => void;
}

const vehicleTypeOptions = [
  { value: 'mini_truck', label: 'Mini Truck' },
  { value: 'light_truck', label: 'Light Truck' },
  { value: 'medium_truck', label: 'Medium Truck' },
  { value: 'heavy_truck', label: 'Heavy Truck' },
  { value: 'trailer', label: 'Trailer' },
];

const fuelTypeOptions = [
  { value: 'diesel', label: 'Diesel' },
  { value: 'petrol', label: 'Petrol' },
  { value: 'cng', label: 'CNG' },
  { value: 'electric', label: 'Electric' },
];

export const VehicleForm = ({ initialData, onSubmit, onCancel }: VehicleFormProps) => {
  const [formData, setFormData] = useState<VehicleFormData>({
    vehicleNumber: initialData?.vehicleNumber || '',
    vehicleType: initialData?.vehicleType || 'light_truck',
    make: initialData?.make || '',
    model: initialData?.model || '',
    year: initialData?.year?.toString() || new Date().getFullYear().toString(),
    capacity: {
      weight: initialData?.capacity?.weight?.toString() || '',
      volume: initialData?.capacity?.volume?.toString() || '',
    },
    registrationExpiry: initialData?.registrationExpiry || '',
    insuranceExpiry: initialData?.insuranceExpiry || '',
    pucExpiry: initialData?.pucExpiry || '',
    fuelType: initialData?.fuelType || 'diesel',
  });

  const [errors, setErrors] = useState<ValidationError>({});
  const [loading, setLoading] = useState(false);

  const validate = (): boolean => {
    const newErrors: ValidationError = {};

    // Vehicle number validation (format: XX-00-XX-0000)
    const regError = validateRequired(formData.vehicleNumber, 'Vehicle number');
    if (regError) {
      newErrors.vehicleNumber = regError;
    } else if (!/^[A-Z]{2}-\d{2}-[A-Z]{2}-\d{4}$/.test(formData.vehicleNumber)) {
      newErrors.vehicleNumber = 'Vehicle number must follow format: XX-00-XX-0000 (e.g., MH-12-AB-1234)';
    }

    if (!formData.make) newErrors.make = 'Make is required';
    if (!formData.model) newErrors.model = 'Model is required';
    if (!formData.year) newErrors.year = 'Year is required';
    
    const capacityError = validateRequired(formData.capacity.weight, 'Capacity (weight)');
    if (capacityError) {
      newErrors.capacity_weight = capacityError;
    } else {
      const posError = validatePositiveNumber(formData.capacity.weight, 'Capacity (weight)');
      if (posError) newErrors.capacity_weight = posError;
    }

    if (!formData.registrationExpiry) newErrors.registrationExpiry = 'Registration expiry is required';
    if (!formData.insuranceExpiry) newErrors.insuranceExpiry = 'Insurance expiry is required';
    if (!formData.pucExpiry) newErrors.pucExpiry = 'PUC expiry is required';

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    
    if (!validate()) return;

    setLoading(true);
    try {
      // Transform data to match API format
      const submitData = {
        vehicleNumber: formData.vehicleNumber.toUpperCase(),
        vehicleType: formData.vehicleType,
        make: formData.make,
        model: formData.model,
        year: parseInt(formData.year),
        capacity: {
          weight: parseFloat(formData.capacity.weight),
          volume: formData.capacity.volume ? parseFloat(formData.capacity.volume) : undefined,
        },
        registrationExpiry: formData.registrationExpiry,
        insuranceExpiry: formData.insuranceExpiry,
        pucExpiry: formData.pucExpiry,
        fuelType: formData.fuelType,
      };
      await onSubmit(submitData);
    } catch (error) {
      console.error('Form submission error:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (field: string, value: string) => {
    if (field.startsWith('capacity.')) {
      const capacityField = field.split('.')[1] as 'weight' | 'volume';
      setFormData(prev => ({
        ...prev,
        capacity: { ...prev.capacity, [capacityField]: value }
      }));
      if (errors[`capacity_${capacityField}`]) {
        setErrors(prev => ({ ...prev, [`capacity_${capacityField}`]: '' }));
      }
    } else {
      setFormData(prev => ({ ...prev, [field]: value }));
      if (errors[field]) {
        setErrors(prev => ({ ...prev, [field]: '' }));
      }
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <Input
        label="Vehicle Number (e.g., MH-12-AB-1234)"
        required
        value={formData.vehicleNumber}
        onChange={(e) => handleChange('vehicleNumber', e.target.value)}
        error={errors.vehicleNumber}
        disabled={loading}
        placeholder="MH-12-AB-1234"
      />

      <Select
        label="Vehicle Type"
        required
        value={formData.vehicleType}
        onChange={(e) => handleChange('vehicleType', e.target.value)}
        options={vehicleTypeOptions}
        error={errors.vehicleType}
        disabled={loading}
      />

      <div className="grid grid-cols-2 gap-4">
        <Input
          label="Make"
          required
          value={formData.make}
          onChange={(e) => handleChange('make', e.target.value)}
          error={errors.make}
          disabled={loading}
          placeholder="e.g., Tata, Ashok Leyland"
        />

        <Input
          label="Model"
          required
          value={formData.model}
          onChange={(e) => handleChange('model', e.target.value)}
          error={errors.model}
          disabled={loading}
          placeholder="e.g., LPT 1613"
        />
      </div>

      <Input
        label="Year"
        type="number"
        required
        value={formData.year}
        onChange={(e) => handleChange('year', e.target.value)}
        error={errors.year}
        disabled={loading}
        placeholder={new Date().getFullYear().toString()}
      />

      <div className="grid grid-cols-2 gap-4">
        <Input
          label="Capacity - Weight (kg)"
          type="number"
          required
          value={formData.capacity.weight}
          onChange={(e) => handleChange('capacity.weight', e.target.value)}
          error={errors.capacity_weight}
          disabled={loading}
          placeholder="e.g., 5000"
        />

        <Input
          label="Capacity - Volume (m³) (Optional)"
          type="number"
          value={formData.capacity.volume}
          onChange={(e) => handleChange('capacity.volume', e.target.value)}
          error={errors.capacity_volume}
          disabled={loading}
          placeholder="e.g., 20"
        />
      </div>

      <div className="grid grid-cols-3 gap-4">
        <Input
          label="Registration Expiry"
          type="date"
          required
          value={formData.registrationExpiry}
          onChange={(e) => handleChange('registrationExpiry', e.target.value)}
          error={errors.registrationExpiry}
          disabled={loading}
        />

        <Input
          label="Insurance Expiry"
          type="date"
          required
          value={formData.insuranceExpiry}
          onChange={(e) => handleChange('insuranceExpiry', e.target.value)}
          error={errors.insuranceExpiry}
          disabled={loading}
        />

        <Input
          label="PUC Expiry"
          type="date"
          required
          value={formData.pucExpiry}
          onChange={(e) => handleChange('pucExpiry', e.target.value)}
          error={errors.pucExpiry}
          disabled={loading}
        />
      </div>

      <Select
        label="Fuel Type"
        value={formData.fuelType}
        onChange={(e) => handleChange('fuelType', e.target.value)}
        options={fuelTypeOptions}
        error={errors.fuelType}
        disabled={loading}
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
