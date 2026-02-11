import { useState } from 'react';
import { Play, CheckCircle, AlertTriangle } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';

interface DriverActionsProps {
  status: 'pending' | 'in_progress' | 'delivered';
  paymentMode: 'cod' | 'online';
  onStartTrip: () => void;
  onCompleteDelivery: () => void;
  onReportIssue: () => void;
}

export const DriverActions = ({
  status,
  paymentMode,
  onStartTrip,
  onCompleteDelivery,
  onReportIssue,
}: DriverActionsProps) => {
  const [showDeliveryModal, setShowDeliveryModal] = useState(false);
  const [showIssueModal, setShowIssueModal] = useState(false);
  const [cashCollected, setCashCollected] = useState(false);
  const [selectedIssue, setSelectedIssue] = useState('');

  const handleCompleteClick = () => {
    if (paymentMode === 'cod') {
      setShowDeliveryModal(true);
    } else {
      onCompleteDelivery();
    }
  };

  const handleConfirmDelivery = () => {
    if (paymentMode === 'cod' && !cashCollected) {
      alert('Please confirm cash collection');
      return;
    }
    setShowDeliveryModal(false);
    onCompleteDelivery();
  };

  const handleReportIssue = () => {
    if (!selectedIssue) {
      alert('Please select an issue type');
      return;
    }
    setShowIssueModal(false);
    onReportIssue();
  };

  return (
    <>
      <div className="space-y-3 pb-6">
        {/* Start Trip Button */}
        {status === 'pending' && (
          <Button
            onClick={onStartTrip}
            className="w-full h-16 text-lg font-bold bg-primary hover:bg-primary-600"
            size="lg"
          >
            <Play className="h-6 w-6 mr-2" />
            Start Trip
          </Button>
        )}

        {/* Complete Delivery Button */}
        {status === 'in_progress' && (
          <Button
            onClick={handleCompleteClick}
            className="w-full h-16 text-lg font-bold bg-green-600 hover:bg-green-700 text-white"
            size="lg"
          >
            <CheckCircle className="h-6 w-6 mr-2" />
            Mark as Delivered
          </Button>
        )}

        {/* Report Issue Button */}
        {status !== 'delivered' && (
          <Button
            onClick={() => setShowIssueModal(true)}
            variant="outline"
            className="w-full h-14 text-base font-semibold border-2"
            size="lg"
          >
            <AlertTriangle className="h-5 w-5 mr-2" />
            Report Issue
          </Button>
        )}
      </div>

      {/* Delivery Confirmation Modal */}
      <Modal
        isOpen={showDeliveryModal}
        onClose={() => setShowDeliveryModal(false)}
        title="Confirm Delivery"
      >
        <div className="space-y-4">
          {paymentMode === 'cod' && (
            <div className="bg-yellow-100 border-2 border-yellow-500 rounded-lg p-4">
              <p className="font-bold text-[#2B1E14] mb-3">Cash Collection Required</p>
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={cashCollected}
                  onChange={(e) => setCashCollected(e.target.checked)}
                  className="h-6 w-6 rounded border-[#FF9F1C]"
                />
                <span className="text-[#2B1E14] font-semibold">
                  I have collected cash from the customer
                </span>
              </label>
            </div>
          )}

          {paymentMode === 'online' && (
            <div className="bg-[#FFD9A8] border-2 border-[#FF9F1C] rounded-lg p-4">
              <p className="text-[#2B1E14] font-semibold">
                Payment already completed online. No cash collection needed.
              </p>
            </div>
          )}

          <div className="flex gap-3">
            <Button
              variant="outline"
              onClick={() => setShowDeliveryModal(false)}
              className="flex-1"
            >
              Cancel
            </Button>
            <Button
              onClick={handleConfirmDelivery}
              className="flex-1 bg-green-600 hover:bg-green-700 text-white"
            >
              Confirm Delivery
            </Button>
          </div>
        </div>
      </Modal>

      {/* Report Issue Modal */}
      <Modal
        isOpen={showIssueModal}
        onClose={() => setShowIssueModal(false)}
        title="Report Issue"
      >
        <div className="space-y-4">
          <p className="text-[#5D4A3A]">Select the issue you're facing:</p>
          
          <div className="space-y-2">
            {[
              { value: 'traffic', label: '🚗 Heavy Traffic' },
              { value: 'vehicle', label: '🔧 Vehicle Problem' },
              { value: 'customer', label: '👤 Customer Unavailable' },
              { value: 'address', label: '📍 Wrong Address' },
              { value: 'other', label: '❓ Other Issue' },
            ].map((issue) => (
              <button
                key={issue.value}
                onClick={() => setSelectedIssue(issue.value)}
                className={`w-full p-4 rounded-lg border-2 text-left font-semibold transition-colors ${
                  selectedIssue === issue.value
                    ? 'border-[#FF9F1C] bg-[#FFD9A8] text-[#2B1E14]'
                    : 'border-[#FFD9A8] bg-[#FFF3E6] text-[#2B1E14] hover:border-[#FF9F1C]'
                }`}
              >
                {issue.label}
              </button>
            ))}
          </div>

          <div className="flex gap-3 pt-4">
            <Button
              variant="outline"
              onClick={() => setShowIssueModal(false)}
              className="flex-1"
            >
              Cancel
            </Button>
            <Button
              onClick={handleReportIssue}
              className="flex-1 bg-yellow-600 hover:bg-yellow-700 text-white"
            >
              Submit Issue
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
};
