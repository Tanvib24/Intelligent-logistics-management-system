import { useState } from 'react';
import { Input } from '../ui/Input';
import { Button } from '../ui/Button';
import { ValidationError, validateRequired, validateMinLength } from '../../utils/validation';

interface WarehouseFormData {
  name: string;
  street: string;
  city: string;
  state: string;
  pincode: string;
  contactName: string;
  contactPhone: string;
  contactEmail: string;
  totalArea: string;
  storageType: string;
}

interface WarehouseFormProps {
  initialData?: any;
  onSubmit: (data: any) => Promise<void>;
  onCancel: () => void;
}

export const WarehouseForm = ({ initialData, onSubmit, onCancel }: WarehouseFormProps) => {
  const [formData, setFormData] = useState<WarehouseFormData>({
    name: initialData?.name || '',
    street: initialData?.address?.street || '',
    city: initialData?.address?.city || '',
    state: initialData?.address?.state || '',
    pincode: initialData?.address?.pincode || '',
    contactName: initialData?.contactPerson?.name || '',
    contactPhone: initialData?.contactPerson?.phone || '',
    contactEmail: initialData?.contactPerson?.email || '',
    totalArea: initialData?.capacity?.totalArea?.toString() || '',
    storageType: initialData?.capacity?.storageType || '',
  });

  const [errors, setErrors] = useState<ValidationError>({});
  const [loading, setLoading] = useState(false);

  const validate = (): boolean => {
    const newErrors: ValidationError = {};

    // Name validation
    const nameError = validateRequired(formData.name, 'Name');
    if (nameError) {
      newErrors.name = nameError;
    } else {
      const minError = validateMinLength(formData.name, 2, 'Name');
      if (minError) newErrors.name = minError;
    }

    // Address validation
    const streetError = validateRequired(formData.street, 'Street');
    if (streetError) newErrors.street = streetError;

    const cityError = validateRequired(formData.city, 'City');
    if (cityError) newErrors.city = cityError;

    const stateError = validateRequired(formData.state, 'State');
    if (stateError) newErrors.state = stateError;

    const pincodeError = validateRequired(formData.pincode, 'Pincode');
    if (pincodeError) {
      newErrors.pincode = pincodeError;
    } else if (!/^\d{6}$/.test(formData.pincode)) {
      newErrors.pincode = 'Pincode must be exactly 6 digits';
    }

    // Contact person validation
    const contactNameError = validateRequired(formData.contactName, 'Contact Name');
    if (contactNameError) newErrors.contactName = contactNameError;

    const contactPhoneError = validateRequired(formData.contactPhone, 'Contact Phone');
    if (contactPhoneError) {
      newErrors.contactPhone = contactPhoneError;
    } else if (!/^\d{10}$/.test(formData.contactPhone)) {
      newErrors.contactPhone = 'Phone must be exactly 10 digits';
    }

    // Email is optional but validate format if provided
    if (formData.contactEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.contactEmail)) {
      newErrors.contactEmail = 'Invalid email format';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validate()) return;

    setLoading(true);
    try {
      // Transform form data to match API structure
      const apiData: any = {
        name: formData.name,
        address: {
          street: formData.street,
          city: formData.city,
          state: formData.state,
          pincode: formData.pincode,
        },
        contactPerson: {
          name: formData.contactName,
          phone: formData.contactPhone,
        },
      };

      // Add optional email if provided
      if (formData.contactEmail) {
        apiData.contactPerson.email = formData.contactEmail;
      }

      // Add optional capacity if provided
      if (formData.totalArea || formData.storageType) {
        apiData.capacity = {};
        if (formData.totalArea) {
          apiData.capacity.totalArea = Number(formData.totalArea);
        }
        if (formData.storageType) {
          apiData.capacity.storageType = formData.storageType;
        }
      }

      await onSubmit(apiData);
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
        label="Warehouse Name"
        required
        value={formData.name}
        onChange={(e) => handleChange('name', e.target.value)}
        error={errors.name}
        disabled={loading}
        placeholder="e.g., Main Warehouse"
      />

      <div className="border-t pt-4 mt-4">
        <h3 className="text-sm font-semibold text-gray-700 mb-3">Address</h3>
        
        <Input
          label="Street"
          required
          value={formData.street}
          onChange={(e) => handleChange('street', e.target.value)}
          error={errors.street}
          disabled={loading}
          placeholder="e.g., 123 Main Street"
        />

        <div className="grid grid-cols-2 gap-3 mt-3">
          <Input
            label="City"
            required
            value={formData.city}
            onChange={(e) => handleChange('city', e.target.value)}
            error={errors.city}
            disabled={loading}
            placeholder="e.g., Mumbai"
          />

          <Input
            label="State"
            required
            value={formData.state}
            onChange={(e) => handleChange('state', e.target.value)}
            error={errors.state}
            disabled={loading}
            placeholder="e.g., Maharashtra"
          />
        </div>

        <Input
          label="Pincode"
          required
          value={formData.pincode}
          onChange={(e) => handleChange('pincode', e.target.value)}
          error={errors.pincode}
          disabled={loading}
          placeholder="e.g., 400001"
          maxLength={6}
        />
      </div>

      <div className="border-t pt-4 mt-4">
        <h3 className="text-sm font-semibold text-gray-700 mb-3">Contact Person</h3>
        
        <Input
          label="Name"
          required
          value={formData.contactName}
          onChange={(e) => handleChange('contactName', e.target.value)}
          error={errors.contactName}
          disabled={loading}
          placeholder="e.g., John Doe"
        />

        <Input
          label="Phone"
          required
          value={formData.contactPhone}
          onChange={(e) => handleChange('contactPhone', e.target.value)}
          error={errors.contactPhone}
          disabled={loading}
          placeholder="e.g., 9876543210"
          maxLength={10}
        />

        <Input
          label="Email (Optional)"
          type="email"
          value={formData.contactEmail}
          onChange={(e) => handleChange('contactEmail', e.target.value)}
          error={errors.contactEmail}
          disabled={loading}
          placeholder="e.g., contact@example.com"
        />
      </div>

      <div className="border-t pt-4 mt-4">
        <h3 className="text-sm font-semibold text-gray-700 mb-3">Capacity (Optional)</h3>
        
        <Input
          label="Total Area (sq ft)"
          type="number"
          value={formData.totalArea}
          onChange={(e) => handleChange('totalArea', e.target.value)}
          disabled={loading}
          placeholder="e.g., 10000"
        />

        <Input
          label="Storage Type"
          value={formData.storageType}
          onChange={(e) => handleChange('storageType', e.target.value)}
          disabled={loading}
          placeholder="e.g., Cold Storage, Dry Storage"
        />
      </div>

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
